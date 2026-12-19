import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace

from langchain_core.runnables import RunnableLambda


def test_chapter_speakers_match_normalized_playback(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    spec = importlib.util.spec_from_file_location("podcast_agents_chapters", Path(__file__).parents[1] / "agents.py")
    agents = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(agents)
    script = {"title": "Cells", "chapters": [{"title": "Introduction", "dialogue": [
        {"speaker": "HOST_A", "text": f"Concept {i}"} for i in range(4)
    ]}]}

    class Model:
        def bind(self, **kwargs):
            return RunnableLambda(lambda _: SimpleNamespace(content=json.dumps(script)))

    monkeypatch.setattr(agents, "llm", Model())
    monkeypatch.setattr(agents, "_invoke_summary", lambda chain, payload: chain.invoke(payload))
    episode = agents.podcast_agent("Cells contain organelles and use energy.")
    assert [line["speaker"] for line in episode["chapters"][0]["dialogue"]] == [
        line["speaker"] for line in episode["dialogue"]
    ] == ["HOST_A", "HOST_B"] * 2


def test_podcast_accepts_flat_dialogue_and_normalizes_metadata(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)  # exercise the Groq fallback path
    spec = importlib.util.spec_from_file_location("podcast_agents_under_test", Path(__file__).parents[1] / "agents.py")
    agents = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(agents)
    script = {"title": "Cells", "estimated_duration_minutes": "several",
              "dialogue": [{"speaker": "HOST_A", "text": f"Concept {i}"} for i in range(4)]}
    monkeypatch.setattr(agents, "llm", RunnableLambda(lambda _: None))
    # A bound runnable is required by the podcast chain.
    class Model:
        def bind(self, **kwargs):
            return RunnableLambda(lambda _: SimpleNamespace(content=json.dumps(script)))
    monkeypatch.setattr(agents, "llm", Model())
    monkeypatch.setattr(agents, "_invoke_summary", lambda chain, payload: chain.invoke(payload))
    episode = agents.podcast_agent("Cells contain organelles and use energy.")
    assert episode["estimated_duration_minutes"] == 1
    assert [line["speaker"] for line in episode["dialogue"]] == ["HOST_A", "HOST_B"] * 2
