import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace

from langchain_core.runnables import RunnableLambda


def test_podcast_accepts_flat_dialogue_and_normalizes_metadata(monkeypatch):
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
