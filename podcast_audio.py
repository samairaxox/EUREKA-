"""Replaceable podcast text-to-speech provider with short-lived audio assembly."""
from __future__ import annotations

import asyncio
import os
import tempfile
import time
import uuid
from pathlib import Path
import re


def _voice_pair(language: str) -> tuple[str, str]:
    language_key = language.lower()
    if language_key == "hindi":
        defaults = ("hi-IN-SwaraNeural", "hi-IN-MadhurNeural")
    elif language_key == "hinglish":
        defaults = ("en-IN-NeerjaNeural", "en-IN-PrabhatNeural")
    else:
        defaults = ("en-US-AriaNeural", "en-US-GuyNeural")
    return os.getenv("PODCAST_HOST_A_VOICE") or defaults[0], os.getenv("PODCAST_HOST_B_VOICE") or defaults[1]


async def _render_edge(lines: list[dict], target: Path, language: str) -> list[float]:
    try:
        import edge_tts
    except ImportError as exc:
        raise RuntimeError("Podcast audio is not installed. Install the backend requirements and restart the API.") from exc

    voices = _voice_pair(language)
    # Individual short segments keep each synthesis request manageable and preserve
    # the exact host alternation when the MP3 stream is assembled.
    with tempfile.TemporaryDirectory(prefix="eureka-podcast-") as tmp:
        pieces = []
        durations = []
        gate = asyncio.Semaphore(3)

        async def render_line(index, line):
            voice = voices[0] if line["speaker"] == "HOST_A" else voices[1]
            piece = Path(tmp) / f"{index:04d}.mp3"
            async with gate:
                for attempt in range(3):
                    try:
                        await asyncio.wait_for(edge_tts.Communicate(line["text"], voice).save(str(piece)), timeout=45)
                        break
                    except Exception:
                        if attempt == 2:
                            raise
                        await asyncio.sleep(1 + attempt)
            try:
                from mutagen.mp3 import MP3
                return piece, float(MP3(piece).info.length)
            except Exception as exc:
                raise RuntimeError("Podcast audio timing could not be calculated.") from exc
        tasks = [asyncio.create_task(render_line(index, line)) for index, line in enumerate(lines)]
        try:
            results = await asyncio.gather(*tasks)
        except Exception as exc:
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            raise RuntimeError("Speech synthesis failed. Check access to Microsoft Edge Speech and retry.") from exc
        for result in results:
            if isinstance(result, BaseException):
                raise RuntimeError("Speech synthesis failed. Check access to Microsoft Edge Speech and retry.") from result
            piece, duration = result
            pieces.append(piece)
            durations.append(duration)
        with target.open("wb") as output:
            for piece in pieces:
                data = piece.read_bytes()
                # Strip per-segment ID3 headers/footers before joining MP3 frame
                # streams so embedded metadata does not interrupt seeking.
                if data.startswith(b"ID3") and len(data) >= 10:
                    tag_size = sum((data[6 + index] & 0x7f) << (7 * (3 - index)) for index in range(4))
                    data = data[10 + tag_size:]
                if len(data) >= 128 and data[-128:-125] == b"TAG":
                    data = data[:-128]
                output.write(data)
    return durations


def generate_podcast_audio(lines: list[dict], language: str) -> tuple[str, list[float]]:
    """Generate a short-lived merged MP3 and return its opaque filename."""
    root = Path(os.getenv("PODCAST_AUDIO_DIR") or Path(tempfile.gettempdir()) / "eureka-podcast-audio")
    root.mkdir(parents=True, exist_ok=True)
    for old_file in root.glob("eureka-*.mp3"):
        try:
            if old_file.stat().st_mtime < time.time() - 24 * 60 * 60:
                old_file.unlink(missing_ok=True)
        except OSError:
            pass
    episode_id = f"eureka-{uuid.uuid4().hex}.mp3"
    target = root / episode_id
    try:
        timeout = max(30, min(600, int(os.getenv("PODCAST_AUDIO_TIMEOUT_SECONDS", "120"))))
        durations = asyncio.run(asyncio.wait_for(_render_edge(lines, target, language), timeout=timeout))
    except RuntimeError:
        target.unlink(missing_ok=True)
        raise
    except Exception as exc:
        target.unlink(missing_ok=True)
        raise RuntimeError("Podcast audio could not be prepared. Please retry the episode.") from exc
    return episode_id, durations


def audio_path(episode_id: str) -> Path | None:
    """Resolve only generated UUID MP3 names inside the configured audio directory."""
    if not re.fullmatch(r"eureka-[a-f0-9]{32}\.mp3", episode_id):
        return None
    root = Path(os.getenv("PODCAST_AUDIO_DIR") or Path(tempfile.gettempdir()) / "eureka-podcast-audio")
    path = root / episode_id
    return path if path.is_file() else None
