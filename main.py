from fastapi import Depends, FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, ProgrammingError
import logging
import hashlib
import io
import os
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from starlette.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session
from agents import podcast_agent, summarizer_agent, planner_agent
from eureka_graph import app_graph
import uuid

from config import settings
from migrations import upgrade_to_head
from database import Base, engine, get_db
from deps import get_current_user
from models import User
from rate_limit import enforce
from auth_routes import router as auth_router
from progress_routes import local_today, record_activity, router as progress_router
from workspace_routes import router as workspace_router
from streak_logic import compute_streaks  # noqa: F401  (re-exported for tooling)
from document_processing import DocumentProcessingError, extract_pdf_text
from podcast_errors import PodcastScriptError

# ── In-memory RAG store: session_id → {owner_id, vectorstore} ──
# Sessions are bound to the user who uploaded the PDF. They are lost on restart.
_rag_store: dict = {}
_rag_dedup: dict = {}
_podcast_audio_owners: dict[str, tuple[int, float]] = {}

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
app = FastAPI(title="EUREKA API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With", "X-Local-Date"],
)

app.include_router(auth_router)
app.include_router(progress_router)
app.include_router(workspace_router)


@app.on_event("startup")
def _prepare_database() -> None:
    """Bring the schema up to date before serving. Failure stops startup instead of serving bad data."""
    if settings.database_url.startswith("sqlite"):
        Base.metadata.create_all(bind=engine)
        return
    if settings.auto_migrate:
        upgrade_to_head()


@app.exception_handler(ProgrammingError)
async def _database_schema_error(request, exc: ProgrammingError):
    # A missing table means the migrations have not been applied. Say so, and say how to fix it.
    message = str(getattr(exc, "orig", exc))
    if "does not exist" in message:
        logger.error("Database schema is behind the code: %s", message.splitlines()[0])
        return JSONResponse(
            status_code=503,
            content={"detail": "The database is missing tables for this version of EUREKA. "
                               "Run 'alembic upgrade head', or start the API with AUTO_MIGRATE=true."},
        )
    logger.exception("Database error on %s", request.url.path)
    return JSONResponse(status_code=500, content={"detail": "A database error occurred. Please try again."})


@app.exception_handler(OperationalError)
async def _database_connection_error(request, exc: OperationalError):
    # Handle connection failures inside the CORS middleware so browsers receive
    # the response and can show a useful message. Never expose connection strings.
    logger.error("Database connection failed on %s", request.url.path)
    return JSONResponse(status_code=503, content={
        "detail": "The EUREKA database is unavailable. Check the PostgreSQL connection settings and try again."
    })


@app.get("/health")
def health():
    """Reports whether the database answers and whether its migrations match this code."""
    from migrations import current_revision, head_revision
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        database = "ok"
    except Exception:
        database = "unreachable"
    current = current_revision() if database == "ok" else None
    head = head_revision()
    return {
        "database": database,
        "schema_revision": current,
        "expected_revision": head,
        "schema_up_to_date": database == "ok" and current == head,
    }

# ── Request models ──────────────────────────────
class SummaryRequest(BaseModel):
    text: str

class PlanRequest(BaseModel):
    topic: str
    exam_date: str
    start_date: str = ""

class QuizRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=2000)
    num_questions: int = Field(default=5, ge=1, le=20)

    @field_validator("topic")
    @classmethod
    def _nonblank_topic(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Enter a topic before generating questions.")
        return value

class FlashcardRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=2000)
    num_cards: int = Field(default=10, ge=1, le=30)

    @field_validator("topic")
    @classmethod
    def _nonblank_topic(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Enter a topic before generating flashcards.")
        return value

class PodcastRequest(BaseModel):
    text: str = Field(min_length=40, max_length=180000)
    format: str = "Deep Dive"
    duration: str = "Short"
    language: str = "English"
    instructions: str = Field(default="", max_length=1200)

class RagPodcastRequest(BaseModel):
    session_ids: list[str] = Field(min_length=1, max_length=8)
    text: str = Field(default="", max_length=180000)
    format: str = "Deep Dive"
    duration: str = "Short"
    language: str = "English"
    instructions: str = Field(default="", max_length=1200)


def _extract_podcast_document(filename: str, content: bytes) -> str:
    extension = os.path.splitext(filename.lower())[1]
    try:
        if extension in {".png", ".jpg", ".jpeg", ".webp"}:
            from visual_processing import describe_visual
            from PIL import Image
            with Image.open(io.BytesIO(content)) as image:
                if image.width * image.height > 20_000_000:
                    raise ValueError("This image exceeds the supported pixel limit.")
                image.load()
                output = io.BytesIO()
                normalized = image.convert("RGB")
                normalized.thumbnail((1600, 1600))
                normalized.save(output, format="PNG")
            return describe_visual(output.getvalue())
        if extension == ".txt":
            return content.decode("utf-8-sig").strip()
        if extension == ".pdf":
            text, _ = extract_pdf_text(content)
            return text
        if extension in {".docx", ".pptx"}:
            archive = zipfile.ZipFile(io.BytesIO(content))
            infos = archive.infolist()
            if len(infos) > 2000 or sum(info.file_size for info in infos) > 200 * 1024 * 1024:
                raise ValueError("This office document expands beyond the supported size limit.")
            archive.close()
            if extension == ".docx":
                from docx import Document as WordDocument
                document = WordDocument(io.BytesIO(content))
                blocks = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
                for table in document.tables:
                    blocks.extend(" | ".join(cell.text.strip() for cell in row.cells) for row in table.rows)
                for index, rel in enumerate(document.part.rels.values(), 1):
                    if "image" in rel.reltype and not rel.is_external:
                        from visual_processing import describe_visual
                        image = rel.target_part
                        blocks.append(f"[Document image {index}] " + describe_visual(image.blob, mime=image.content_type))
                return "\n".join(blocks).strip()
            from pptx import Presentation
            presentation = Presentation(io.BytesIO(content))
            slides = []
            for index, slide in enumerate(presentation.slides, 1):
                parts = []
                labels = {shape.shape_id: shape.text.strip() for shape in slide.shapes
                          if getattr(shape, "has_text_frame", False) and shape.text.strip()}
                for shape in slide.shapes:
                    if getattr(shape, "has_text_frame", False) and shape.text.strip():
                        parts.append(shape.text.strip())
                    if getattr(shape, "has_table", False):
                        parts.extend(" | ".join(cell.text.strip() for cell in row.cells) for row in shape.table.rows)
                    if shape.shape_type == 13:
                        from visual_processing import describe_visual
                        parts.append("[Slide image] " + describe_visual(shape.image.blob, mime=shape.image.content_type))
                    # PowerPoint flowcharts often use native connectors instead of images.
                    if shape._element.tag.endswith("}cxnSp"):
                        from pptx.oxml.ns import qn
                        start = shape._element.find(".//" + qn("a:stCxn"))
                        end = shape._element.find(".//" + qn("a:endCxn"))
                        if start is not None and end is not None:
                            source = labels.get(int(start.get("id", "0")))
                            destination = labels.get(int(end.get("id", "0")))
                            if source and destination:
                                parts.append(f"[Connected shapes] {source} — {destination}")
                if parts:
                    slides.append(f"[Slide {index}]\n" + "\n".join(parts))
            return "\n\n".join(slides).strip()
    except (UnicodeDecodeError, zipfile.BadZipFile, ValueError):
        raise
    except Exception as exc:
        raise ValueError(f"Could not extract readable text from {filename}.") from exc
    raise ValueError("Upload PDF, PPTX, DOCX, TXT, PNG, JPEG, or WebP files.")

# ── PDF extraction helper remains page-aware in document_processing.py ──

def _ai_guard(request: Request) -> None:
    enforce(request, "ai", settings.rate_limit_ai_per_minute)

# ── Endpoints ───────────────────────────────────
@app.get("/")
def root():
    return {"status": "Study Assistant API is running"}

@app.post("/extract-pdf")
async def extract_pdf(request: Request, file: UploadFile = File(...), user: User = Depends(get_current_user)):
    _ai_guard(request)
    try:
        max_bytes = int(os.getenv("MAX_PDF_BYTES", str(30 * 1024 * 1024)))
        contents = await file.read(max_bytes + 1)
        if len(contents) > max_bytes:
            return {"error": f"PDF must be no larger than {max_bytes // (1024 * 1024)} MB."}
        text, page_count = await run_in_threadpool(extract_pdf_text, contents)
        return {"text": text, "pages": page_count}
    except DocumentProcessingError as exc:
        return {"error": str(exc)}
    except Exception as exc:
        logger.error("PDF text extraction failed error_type=%s", type(exc).__name__)
        return {"error": "The PDF could not be processed. Check that it is a valid, unlocked PDF."}

@app.post("/summarize")
def summarize(req: SummaryRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db),
              ):
    _ai_guard(request)
    try:
        result = summarizer_agent(req.text)
        record_activity(db, user, "summary", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        if isinstance(result, dict):
            return result
        return {"summary": result, "key_points": []}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Summary generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The summary could not be generated. Please try again shortly.")

@app.post("/plan")
def plan(req: PlanRequest, request: Request, response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    request_id = uuid.uuid4().hex
    response.headers["X-Request-ID"] = request_id
    logger.info("AI request started agent=planner request_id=%s", request_id)
    try:
        _ai_guard(request)
        result = planner_agent(req.topic, req.exam_date, req.start_date, request_id=request_id)
        record_activity(db, user, "plan", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"schedule": result}
    except HTTPException as exc:
        logger.warning("AI request failed agent=planner request_id=%s status=%d error_type=HTTPException",
                       request_id, exc.status_code)
        raise
    except ValueError as exc:
        db.rollback()
        logger.error("AI request failed agent=planner request_id=%s status=502 error_type=%s",
                     request_id, type(exc).__name__)
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        provider_status = getattr(exc, "status_code", None) or getattr(getattr(exc, "response", None), "status_code", None)
        logger.error("AI request failed agent=planner request_id=%s status=502 error_type=%s provider_status=%s",
                     request_id, type(exc).__name__, provider_status)
        raise HTTPException(status_code=502, detail="The schedule could not be generated. Please try again shortly.")

@app.post("/quiz")
def quiz(req: QuizRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _ai_guard(request)
    try:
        result = app_graph.invoke({
            "user_input": "quiz",
            "topic": req.topic,
            "num_questions": req.num_questions,
            "agent_type": "",
            "result": None
        })
        record_activity(db, user, "quiz_generated", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"questions": result["result"]}
    except Exception as exc:
        db.rollback()
        logger.error("Quiz generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The quiz could not be generated. Please try again shortly.") from exc

@app.post("/flashcards")
def flashcards(req: FlashcardRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _ai_guard(request)
    try:
        result = app_graph.invoke({
            "user_input": "flashcards",
            "topic": req.topic,
            "num_cards": req.num_cards,
            "agent_type": "",
            "result": None
        })
        record_activity(db, user, "flashcards", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"cards": result["result"]}
    except Exception as exc:
        db.rollback()
        logger.error("Flashcard generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="Flashcards could not be generated. Please try again shortly.") from exc

# ── RAG request models ───────────────────────────
class RagQuizRequest(BaseModel):
    session_id: str
    num_questions: int = Field(default=5, ge=1, le=20)

class RagSummarizeRequest(BaseModel):
    session_id: str

class RagFlashcardsRequest(BaseModel):
    session_id: str
    num_cards: int = Field(default=10, ge=1, le=30)

class RagPlanRequest(BaseModel):
    session_id: str
    exam_date: str
    start_date: str = ""

class RagAskRequest(BaseModel):
    session_id: str
    question: str = Field(min_length=1, max_length=2000)


def _create_podcast(text: str, request: Request, user: User, db: Session, *,
                    format: str, duration: str, language: str, instructions: str,
                    check_rate_limit: bool = True):
    if check_rate_limit:
        _ai_guard(request)
    if format not in {"Deep Dive", "Quick Revision", "Exam Preparation", "Beginner Friendly"}:
        raise HTTPException(status_code=422, detail="Choose a supported podcast format.")
    if duration not in {"Short", "Standard", "Detailed"}:
        raise HTTPException(status_code=422, detail="Choose a supported podcast duration.")
    if language not in {"English", "Hindi", "Hinglish"}:
        raise HTTPException(status_code=422, detail="Choose a supported podcast language.")
    try:
        from podcast_audio import generate_podcast_audio
        episode = podcast_agent(text, format=format, duration=duration, language=language, instructions=instructions)
        try:
            audio_id, line_durations = generate_podcast_audio(episode["dialogue"], language)
        except RuntimeError:
            # Keep the generated script available when the separate speech service fails.
            logger.warning("Podcast speech synthesis unavailable")
            record_activity(db, user, "podcast", local_today(request.headers.get("X-Local-Date")))
            db.commit()
            return {**episode, "audio_id": None, "audio_url": None, "duration_seconds": 0,
                    "audio_warning": "Audio service unavailable. The transcript is ready; use browser speech or try generating audio later.",
                    "format": format, "duration": duration, "language": language}
        elapsed = 0.0
        for line, line_duration in zip(episode["dialogue"], line_durations):
            line["start_seconds"] = round(elapsed, 3)
            elapsed += line_duration
            line["end_seconds"] = round(elapsed, 3)
        episode["duration_seconds"] = round(elapsed, 3)
        _podcast_audio_owners[audio_id] = (user.id, time.time())
        record_activity(db, user, "podcast", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {**episode, "audio_url": f"/podcast/audio/{audio_id}", "audio_id": audio_id,
                "format": format, "duration": duration, "language": language}
    except HTTPException:
        raise
    except PodcastScriptError as exc:
        raise HTTPException(status_code=502, detail="The AI returned an incomplete podcast script. Please try again.") from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail="The podcast provider is temporarily unavailable. Please retry.") from exc
    except ValueError as exc:
        if str(exc).startswith("Groq is temporarily rate-limited"):
            raise HTTPException(status_code=429, detail=str(exc)) from exc
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        logger.error("Podcast generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The podcast could not be generated. Please try again shortly.")


@app.post("/podcast")
def create_podcast(req: PodcastRequest, request: Request, user: User = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    """Generate a grounded two-host script and neural audio from pasted study notes."""
    return _create_podcast(req.text, request, user, db, format=req.format, duration=req.duration,
                           language=req.language, instructions=req.instructions)


@app.post("/podcast/extract")
async def extract_podcast_documents(request: Request, files: list[UploadFile] = File(...),
                                    user: User = Depends(get_current_user)):
    """Extract text from supported source documents without retaining uploaded files."""
    _ai_guard(request)
    if not files or len(files) > 8:
        raise HTTPException(status_code=422, detail="Choose between 1 and 8 source files.")
    max_file_bytes = int(os.getenv("MAX_PDF_BYTES", str(30 * 1024 * 1024)))
    total_bytes = 0
    documents = []
    try:
        for upload in files:
            filename = (upload.filename or "").strip()
            content = await upload.read(max_file_bytes + 1)
            if len(content) > max_file_bytes:
                raise HTTPException(status_code=413, detail=f"Each file must be no larger than {max_file_bytes // (1024 * 1024)} MB.")
            total_bytes += len(content)
            if total_bytes > max_file_bytes * 2:
                raise HTTPException(status_code=413, detail="The selected files exceed the combined upload limit.")
            extracted = await run_in_threadpool(_extract_podcast_document, filename, content)
            if extracted:
                documents.append({"filename": filename, "text": extracted})
        if not documents:
            raise HTTPException(status_code=422, detail="No readable study text was found in the selected files.")
        return {"documents": documents}
    except HTTPException:
        raise
    except DocumentProcessingError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Podcast document extraction failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=422, detail="One or more files could not be read. Check the file format and try again.")


@app.post("/rag/podcast")
def create_rag_podcast(req: RagPodcastRequest, request: Request, user: User = Depends(get_current_user),
                       db: Session = Depends(get_db)):
    """Generate one podcast from one or more PDF sessions owned by the current user."""
    _ai_guard(request)
    try:
        from rag_engine import _documents
        source_text = []
        for session_id in req.session_ids:
            vectorstore = _owned_vectorstore(session_id, user)
            documents = _documents(vectorstore)
            source_text.extend(f"[Page {doc.metadata.get('page', '?')}]\n{doc.page_content}" for doc in documents)
        if not source_text:
            raise HTTPException(status_code=422, detail="The PDF has no readable study content.")
        if req.text.strip():
            source_text.append(req.text.strip())
        return _create_podcast("\n\n".join(source_text), request, user, db, format=req.format,
                               duration=req.duration, language=req.language, instructions=req.instructions,
                               check_rate_limit=False)
    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        logger.error("PDF podcast context retrieval failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The PDF content could not be prepared for a podcast.")


@app.get("/podcast/audio/{audio_id}")
def get_podcast_audio(audio_id: str, user: User = Depends(get_current_user)):
    entry = _podcast_audio_owners.get(audio_id)
    if not entry or entry[0] != user.id:
        raise HTTPException(status_code=404, detail="This podcast audio has expired. Generate the episode again.")
    if time.time() - entry[1] > 24 * 60 * 60:
        _podcast_audio_owners.pop(audio_id, None)
        raise HTTPException(status_code=404, detail="This podcast audio has expired. Generate the episode again.")
    from podcast_audio import audio_path
    path = audio_path(audio_id)
    if path is None:
        _podcast_audio_owners.pop(audio_id, None)
        raise HTTPException(status_code=404, detail="This podcast audio is no longer available.")
    return FileResponse(path, media_type="audio/mpeg", filename="eureka-podcast.mp3")

# ── RAG helpers ──────────────────────────────────
def _owned_vectorstore(session_id: str, user: User):
    _purge_expired_rag_sessions()
    entry = _rag_store.get(session_id)
    # Same message for "missing" and "owned by someone else" so session IDs cannot be probed.
    if not entry or entry["owner_id"] != user.id:
        raise HTTPException(status_code=404, detail="session_id not found. Upload a PDF first via /rag/upload.")
    return entry["vectorstore"]


def _purge_expired_rag_sessions(now: float | None = None) -> None:
    """Release abandoned FAISS indexes on subsequent PDF activity; sessions are process-local."""
    current = now if now is not None else time.time()
    ttl = max(60, int(os.getenv("RAG_SESSION_TTL_SECONDS", "3600")))
    for session_id, entry in list(_rag_store.items()):
        if current - entry.get("created_at", current) > ttl:
            _rag_store.pop(session_id, None)
            _rag_dedup.pop((str(entry.get("owner_id")), entry.get("content_hash")), None)

# ── RAG endpoints ────────────────────────────────
@app.post("/rag/upload")
async def rag_upload(request: Request, file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """Stream an upload to a temporary file, build a FAISS index, and return its owned session."""
    _ai_guard(request)
    temporary_path = None
    try:
        from rag_engine import MAX_PDF_BYTES, build_vectorstore, _documents

        _purge_expired_rag_sessions()

        if file.filename and not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=415, detail="Only PDF files are supported.")
        digest = hashlib.sha256()
        size = 0
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as staged:
            temporary_path = staged.name
            while True:
                part = await file.read(1024 * 1024)
                if not part:
                    break
                size += len(part)
                if size > MAX_PDF_BYTES:
                    raise HTTPException(status_code=413, detail=f"PDF must be no larger than {MAX_PDF_BYTES // (1024 * 1024)} MB.")
                digest.update(part)
                staged.write(part)
        if size < 1:
            raise HTTPException(status_code=400, detail="The uploaded PDF is empty.")
        dedup_key = (str(user.id), digest.hexdigest())
        existing_id = _rag_dedup.get(dedup_key)
        if existing_id and existing_id in _rag_store:
            return {"session_id": existing_id, "filename": file.filename, "status": "ready"}
        session_id = str(uuid.uuid4())
        vectorstore = await run_in_threadpool(build_vectorstore,
            temporary_path, document_id=session_id, filename=file.filename or "document.pdf",
            owner_id=user.id, uploaded_at=datetime.now(timezone.utc).isoformat(),
        )
        document_chunks = _documents(vectorstore)
        page_count = max((int(doc.metadata.get("total_pages", 0)) for doc in document_chunks), default=0)
        now = time.time()
        max_sessions = max(1, int(os.getenv("RAG_MAX_SESSIONS", "8")))
        while len(_rag_store) >= max_sessions:
            oldest_id = min(_rag_store, key=lambda key: _rag_store[key].get("created_at", 0))
            old = _rag_store.pop(oldest_id)
            _rag_dedup.pop((str(old.get("owner_id")), old.get("content_hash")), None)
        _rag_store[session_id] = {
            "owner_id": user.id, "vectorstore": vectorstore, "document_id": session_id,
            "filename": file.filename or "document.pdf", "content_hash": digest.hexdigest(),
            "created_at": now, "page_count": page_count, "chunk_count": len(document_chunks),
        }
        _rag_dedup[dedup_key] = session_id
        return {"session_id": session_id, "filename": file.filename, "status": "ready", "pages": page_count, "chunks": len(document_chunks)}
    except HTTPException:
        raise
    except DocumentProcessingError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("PDF indexing failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=503, detail="The PDF could not be indexed. Check the embedding setup and try again.")
    finally:
        if temporary_path:
            try:
                os.unlink(temporary_path)
            except OSError:
                logger.warning("Could not remove a temporary PDF upload file")

@app.post("/rag/quiz")
def rag_quiz(req: RagQuizRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Generate an MCQ quiz from a previously uploaded PDF."""
    _ai_guard(request)
    vectorstore = _owned_vectorstore(req.session_id, user)
    try:
        from rag_engine import generate_quiz
        result = generate_quiz(vectorstore, req.num_questions)
        record_activity(db, user, "rag_quiz", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"session_id": req.session_id, "num_questions": req.num_questions, "quiz": result}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("RAG quiz generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The PDF quiz could not be generated. Please try again shortly.")

@app.post("/rag/summarize")
def rag_summarize(req: RagSummarizeRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Generate a structured summary from a previously uploaded PDF."""
    _ai_guard(request)
    vectorstore = _owned_vectorstore(req.session_id, user)
    try:
        from rag_engine import summarize_document
        result = summarize_document(vectorstore)
        record_activity(db, user, "rag_summary", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"session_id": req.session_id, "summary": result}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("RAG summary generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The PDF summary could not be generated. Please try again shortly.")

@app.post("/rag/flashcards")
def rag_flashcards(req: RagFlashcardsRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Generate flashcards from a previously uploaded PDF."""
    _ai_guard(request)
    vectorstore = _owned_vectorstore(req.session_id, user)
    try:
        from rag_engine import generate_flashcards
        result = generate_flashcards(vectorstore, req.num_cards)
        record_activity(db, user, "rag_flashcards", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"session_id": req.session_id, "num_cards": req.num_cards, "flashcards": result}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("RAG flashcard generation failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="PDF flashcards could not be generated. Please try again shortly.")

@app.post("/rag/plan")
def rag_plan(req: RagPlanRequest, request: Request, response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Generate a date-wise plan from every page-aware chunk in the owned FAISS index."""
    _ai_guard(request)
    vectorstore = _owned_vectorstore(req.session_id, user)
    request_id = uuid.uuid4().hex
    response.headers["X-Request-ID"] = request_id
    start_date = req.start_date or local_today(request.headers.get("X-Local-Date")).isoformat()
    logger.info("AI request started agent=rag_planner request_id=%s session_id=%s", request_id, req.session_id)
    try:
        from rag_engine import generate_document_plan
        schedule = generate_document_plan(vectorstore, start_date, req.exam_date, request_id=request_id)
        result = "\n\n".join(
            f"{row['day']} · {row['date']} · {row['task']} ({row['duration']})"
            for row in schedule
        )
        record_activity(db, user, "rag_plan", local_today(request.headers.get("X-Local-Date")))
        db.commit()
        return {"session_id": req.session_id, "start_date": start_date, "exam_date": req.exam_date,
                "study_plan": result, "schedule": schedule}
    except RuntimeError as exc:
        db.rollback()
        logger.error("AI request failed agent=rag_planner request_id=%s status=503 error_type=%s",
                     request_id, type(exc).__name__)
        raise HTTPException(status_code=503, detail=str(exc), headers={"X-Request-ID": request_id}) from exc
    except ValueError as exc:
        db.rollback()
        logger.error("AI request failed agent=rag_planner request_id=%s status=422 error_type=%s",
                     request_id, type(exc).__name__)
        raise HTTPException(status_code=422, detail=str(exc), headers={"X-Request-ID": request_id}) from exc
    except Exception as exc:
        db.rollback()
        logger.error("AI request failed agent=rag_planner request_id=%s status=502 error_type=%s",
                     request_id, type(exc).__name__)
        raise HTTPException(status_code=502, detail="The PDF study plan could not be generated. Please try again shortly.",
                            headers={"X-Request-ID": request_id})

@app.post("/rag/ask")
def rag_ask(req: RagAskRequest, request: Request, user: User = Depends(get_current_user)):
    """Answer a question using only relevant, budgeted chunks from this user's PDF session."""
    _ai_guard(request)
    question = req.question.strip()
    if not question or len(question) > 2000:
        raise HTTPException(status_code=422, detail="Question must contain 1–2,000 characters.")
    vectorstore = _owned_vectorstore(req.session_id, user)
    try:
        from rag_engine import rag_query
        return {"session_id": req.session_id, "answer": rag_query(vectorstore, question)}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("RAG question answering failed error_type=%s", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The PDF could not answer this question right now. Please try again shortly.")
