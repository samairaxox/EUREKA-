import importlib.util
import json
from pathlib import Path

import pytest
import requests


def _load_agents():
    spec = importlib.util.spec_from_file_location("podcast_agents_gemini", Path(__file__).parents[1] / "agents.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class _Resp:
    def __init__(self, status=200, text="", headers=None):
        self.status_code = status
        self.headers = headers or {}
        self._text = text

    def json(self):
        return {"candidates": [{"content": {"parts": [{"text": self._text}]}}]}


class _ForbiddenGroq:
    def bind(self, **kwargs):
        raise AssertionError("Groq must not be used for the podcast when Gemini is configured")


def _script():
    return json.dumps({"title": "Cells", "estimated_duration_minutes": 4,
                       "dialogue": [{"speaker": "HOST_A", "text": f"Concept {i}"} for i in range(4)]})


def test_podcast_uses_gemini_and_not_groq(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    agents = _load_agents()
    monkeypatch.setattr(agents, "llm", _ForbiddenGroq())
    seen = []

    def fake_post(url, json=None, headers=None, timeout=None):
        seen.append((url, headers, json))
        is_script = json["generationConfig"].get("responseMimeType") == "application/json"
        return _Resp(text=_script() if is_script else "concept notes")

    monkeypatch.setattr(requests, "post", fake_post)
    episode = agents.podcast_agent("Cells contain organelles and use energy.")
    assert len(episode["dialogue"]) == 4
    assert [line["speaker"] for line in episode["dialogue"]] == ["HOST_A", "HOST_B"] * 2
    assert all("generativelanguage.googleapis.com" in url for url, _, _ in seen)
    assert all(headers["x-goog-api-key"] == "test-key" for _, headers, _ in seen)
    assert len(seen) == 2  # one concept call, one script call


def test_gemini_rate_limit_is_reported_as_gemini(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setenv("GROQ_RETRY_COUNT", "0")
    agents = _load_agents()
    monkeypatch.setattr(agents, "llm", _ForbiddenGroq())
    monkeypatch.setattr(requests, "post", lambda *a, **k: _Resp(status=429))
    with pytest.raises(ValueError, match="Gemini is temporarily rate-limited"):
        agents.podcast_agent("Cells contain organelles and use energy.")


def test_gemini_transient_error_is_retried(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setenv("GROQ_RETRY_COUNT", "1")
    agents = _load_agents()
    monkeypatch.setattr(agents, "llm", _ForbiddenGroq())
    monkeypatch.setattr(agents.time, "sleep", lambda _: None)
    calls = {"n": 0}

    def flaky(url, json=None, headers=None, timeout=None):
        calls["n"] += 1
        if calls["n"] == 1:
            return _Resp(status=503)
        is_script = json["generationConfig"].get("responseMimeType") == "application/json"
        return _Resp(text=_script() if is_script else "notes")

    monkeypatch.setattr(requests, "post", flaky)
    assert len(agents.podcast_agent("Cells contain organelles and use energy.")["dialogue"]) == 4


def test_without_key_podcast_falls_back_to_groq(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    agents = _load_agents()
    from gemini_llm import gemini_available
    assert gemini_available() is False
