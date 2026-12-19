"""Deterministic contract checks for quiz and flashcard model responses."""
import json

import pytest
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda

import quiz_agent
import flashcard_agent


def _json_llm(monkeypatch, module, result):
    monkeypatch.setattr(module, "llm", RunnableLambda(lambda _payload: AIMessage(content=json.dumps(result))))


def _quiz_item(question="Which layer routes IP packets?", options=None, answer="Network", explanation="IP routing occurs at the network layer."):
    return {"question": question, "options": options or ["Physical", "Data link", "Network", "Transport"],
            "answer": answer, "explanation": explanation}


def test_quiz_agent_returns_the_requested_count_with_valid_answers(monkeypatch):
    items = [_quiz_item("Which layer routes packets?"), _quiz_item("Which protocol resolves domain names?",
        ["DNS", "DHCP", "SSH", "FTP"], "DNS", "DNS translates domain names to IP addresses.")]
    _json_llm(monkeypatch, quiz_agent, items)
    assert quiz_agent.quiz_agent("Computer networks", 2) == items


def test_large_quiz_recovers_from_incomplete_model_output(monkeypatch):
    import re

    counts = []

    def generate(prompt):
        count = int(re.search(r"Generate exactly (\d+)", str(prompt)).group(1))
        counts.append(count)
        if count == 20:
            return AIMessage(content="[]")
        offset = sum(counts[1:-1])
        items = [_quiz_item(f"Question {offset + i}?") for i in range(count)]
        return AIMessage(content=json.dumps(items))

    monkeypatch.setattr(quiz_agent, "llm", RunnableLambda(generate))
    result = quiz_agent.quiz_agent("Photosynthesis", 20)
    assert counts == [20, 10, 10]
    assert len(result) == 20


@pytest.mark.parametrize("result, message", [
    ([], "wrong number"),
    ([_quiz_item(options=["A", "A", "C", "D"])], "duplicate answer options"),
    ([_quiz_item(answer="Not an option")], "no matching correct answer"),
    ([_quiz_item(explanation="")], "incomplete question"),
    ([_quiz_item(), _quiz_item()], "duplicate questions"),
])
def test_quiz_agent_rejects_invalid_model_output(monkeypatch, result, message):
    _json_llm(monkeypatch, quiz_agent, result)
    with pytest.raises(ValueError, match=message):
        quiz_agent.quiz_agent("Computer networks", max(1, len(result)))


def test_quiz_agent_validates_user_limits_before_calling_model(monkeypatch):
    _json_llm(monkeypatch, quiz_agent, [])
    for topic, count in [("  ", 5), ("x" * 10001, 5), ("Networks", 0), ("Networks", 21), ("Networks", True)]:
        with pytest.raises(ValueError):
            quiz_agent.quiz_agent(topic, count)


def test_quiz_accepts_extended_topic_limit(monkeypatch):
    items = [_quiz_item()]
    _json_llm(monkeypatch, quiz_agent, items)
    assert quiz_agent.quiz_agent("x" * 10000, 1) == items


def test_quiz_parse_error_does_not_log_source_or_model_content(caplog):
    private_marker = "PRIVATE_STUDY_NOTE_74A1"
    with pytest.raises(ValueError, match="malformed data"):
        quiz_agent.safe_parse(private_marker)
    assert private_marker not in caplog.text


def test_flashcard_agent_returns_the_requested_count(monkeypatch):
    cards = [{"front": "Process", "back": "A program currently being executed."},
             {"front": "Thread", "back": "The smallest unit of CPU scheduling within a process."}]
    _json_llm(monkeypatch, flashcard_agent, cards)
    assert flashcard_agent.flashcard_agent("Operating systems", 2) == cards


@pytest.mark.parametrize("cards, message", [
    ([], "wrong number"),
    ([{"front": "Process", "back": "   "}], "missing its term or definition"),
    ([{"front": "Process", "back": "Program execution."}, {"front": "Process!", "back": "Another definition."}], "duplicate terms"),
])
def test_flashcard_agent_rejects_invalid_model_output(monkeypatch, cards, message):
    _json_llm(monkeypatch, flashcard_agent, cards)
    with pytest.raises(ValueError, match=message):
        flashcard_agent.flashcard_agent("Operating systems", max(1, len(cards)))


def test_flashcard_agent_validates_user_limits_before_calling_model(monkeypatch):
    _json_llm(monkeypatch, flashcard_agent, [])
    for topic, count in [("  ", 10), ("x" * 2001, 10), ("Biology", 0), ("Biology", 31), ("Biology", True)]:
        with pytest.raises(ValueError):
            flashcard_agent.flashcard_agent(topic, count)
