import io
from types import SimpleNamespace

import pymupdf
import pytest

import document_processing
import visual_processing


def test_pdf_text_survives_unavailable_vision(monkeypatch):
    monkeypatch.setenv('DOCUMENT_VISION_ENABLED', 'true')
    calls = []

    def unavailable(page, number):
        calls.append(number)
        raise visual_processing.VisualProcessingError('Vision unavailable')

    monkeypatch.setattr(document_processing, 'pdf_visual_text', unavailable)
    pdf = pymupdf.open()
    for _ in range(2):
        page = pdf.new_page()
        page.insert_text((72, 72), 'Photosynthesis converts light energy into chemical energy.')
        page.draw_rect(pymupdf.Rect(50, 100, 150, 140))
    data = pdf.tobytes()
    pdf.close()

    pages, count = document_processing.extract_pdf_pages(data)
    chunks, chunk_count = document_processing.extract_pdf_chunks(data)
    assert count == chunk_count == 2
    assert all('Photosynthesis' in page['text'] for page in pages)
    assert all('Photosynthesis' in chunk.page_content for chunk in chunks)
    assert calls == [1, 1]  # Stop calling the unavailable service for each document.


def test_image_only_pdf_still_reports_missing_text(monkeypatch):
    monkeypatch.setenv('DOCUMENT_VISION_ENABLED', 'true')
    def unavailable(page, number):
        raise visual_processing.VisualProcessingError('Vision unavailable')
    monkeypatch.setattr(document_processing, 'pdf_visual_text', unavailable)
    pdf = pymupdf.open()
    page = pdf.new_page()
    page.draw_rect(pymupdf.Rect(50, 50, 150, 100))
    data = pdf.tobytes()
    pdf.close()
    with pytest.raises(document_processing.DocumentProcessingError, match='OCR is required'):
        document_processing.extract_pdf_pages(data)


def test_vision_uses_shared_llm_gate(monkeypatch):
    class Gate:
        active = False

        def __enter__(self):
            self.active = True

        def __exit__(self, *args):
            self.active = False

    gate = Gate()

    def create(**kwargs):
        assert gate.active
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content="A diagram"))])

    monkeypatch.setenv("GROQ_API_KEY", "test-only")
    monkeypatch.setattr(visual_processing, "LLM_GATE", gate, raising=False)
    client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    monkeypatch.setattr(visual_processing, "Groq", lambda **kw: client)
    assert visual_processing.describe_visual(b"test") == "A diagram"
    assert not gate.active


def test_pdf_diagram_and_scanned_page_are_transcribed(monkeypatch):
    monkeypatch.setenv("DOCUMENT_VISION_ENABLED", "true")
    seen = []
    monkeypatch.setattr(visual_processing, "describe_visual", lambda image, **kw: seen.append(image) or "A leads to B.")
    pdf = pymupdf.open()
    page = pdf.new_page()
    page.draw_rect(pymupdf.Rect(50, 50, 150, 100))
    data = pdf.tobytes()
    pdf.close()
    pages, count = document_processing.extract_pdf_pages(data)
    assert count == 1 and "A leads to B." in pages[0]["text"]
    assert seen[0].startswith(b"\x89PNG")


def test_visual_failure_is_reported_without_provider_details(monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with pytest.raises(visual_processing.VisualProcessingError, match="GROQ_API_KEY"):
        visual_processing.describe_visual(b"image")


def test_vision_uses_image_input_and_configured_model(monkeypatch):
    calls = []
    def create(**kwargs):
        calls.append(kwargs)
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content="Flow: A to B"))])
    client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    monkeypatch.setenv("GROQ_API_KEY", "test-only")
    monkeypatch.setenv("GROQ_VISION_MODEL", "test-vision")
    monkeypatch.setattr(visual_processing, "Groq", lambda **kw: client)
    assert visual_processing.describe_visual(b"test") == "Flow: A to B"
    assert calls[0]["model"] == "test-vision"
    assert calls[0]["messages"][0]["content"][1]["image_url"]["url"].startswith("data:image/png;base64,")
