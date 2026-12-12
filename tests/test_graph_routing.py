import importlib.util
import sys
import types
from pathlib import Path
from unittest.mock import patch

import pytest


def _load_graph_module():
    """Load the real graph even when API tests install an eureka_graph stub in conftest."""
    quiz_stub = types.ModuleType("quiz_agent")
    quiz_stub.quiz_agent = lambda *_args, **_kwargs: []
    flashcard_stub = types.ModuleType("flashcard_agent")
    flashcard_stub.flashcard_agent = lambda *_args, **_kwargs: []
    source = Path(__file__).resolve().parents[1] / "eureka_graph.py"
    spec = importlib.util.spec_from_file_location("eureka_graph_routing_under_test", source)
    module = importlib.util.module_from_spec(spec)
    with patch.dict(sys.modules, {"quiz_agent": quiz_stub, "flashcard_agent": flashcard_stub}):
        spec.loader.exec_module(module)
    return module


route_agent = _load_graph_module().route_agent


def test_router_selects_only_the_requested_study_mode():
    state = {"user_input": "quiz", "agent_type": ""}
    assert route_agent(state)["agent_type"] == "quiz"
    assert route_agent({**state, "user_input": "flashcards"})["agent_type"] == "flashcard"


@pytest.mark.parametrize("value", ["", "summary", "flashy", None, 12])
def test_router_rejects_unknown_or_malformed_mode(value):
    with pytest.raises(ValueError, match="Choose either quiz or flashcards"):
        route_agent({"user_input": value, "agent_type": ""})
