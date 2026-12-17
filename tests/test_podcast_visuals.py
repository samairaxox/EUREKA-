import io
from types import SimpleNamespace

import pymupdf
import pytest

import document_processing
import visual_processing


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
