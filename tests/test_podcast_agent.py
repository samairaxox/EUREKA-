"""Podcast script validation and repair (Phase 0). Offline: the LLM calls are replaced with queues."""
import importlib.util
import json
import logging
from pathlib import Path
from types import SimpleNamespace

import pytest
from langchain_core.runnables import RunnableLambda

# tests/conftest.py stubs the application agent module; load the production file directly.
_spec = importlib.util.spec_from_file_location("eureka_podcast_agent_under_test", Path(__file__).parents[1] / "agents.py")
agents = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(agents)

A, B = "HOST_A", "HOST_B"


def L(speaker, text):
    return {"speaker": speaker, "text": text}


def ch(title, *lines, **extra):
    return {"title": title, "concepts": ["c"], "source_references": [], "dialogue": list(lines), **extra}


def script(*chapters, **extra):
    return {"title": "Episode", "description": "d", "estimated_duration_minutes": 3,
            "chapters": list(chapters), "takeaways": ["t"], **extra}


def result(payload, finish_reason="stop", tokens=900):
    content = payload if isinstance(payload, str) else json.dumps(payload)
    return SimpleNamespace(content=content, response_metadata={
        "finish_reason": finish_reason, "token_usage": {"completion_tokens": tokens}})


@pytest.fixture
def run(monkeypatch):
    """run(script_result, repair_result=None) -> (episode, calls) with the model replaced."""
    def _run(script_result, repair_result=None):
        calls = []

        def fake_invoke(chain, payload):
            if "text" in payload:
                calls.append("concepts")
                return SimpleNamespace(content="notes", response_metadata={})
            if "unfinished" in payload:
                calls.append("repair")
                if isinstance(repair_result, Exception):
                    raise repair_result
                return repair_result
            calls.append("script")
            return script_result

        monkeypatch.setattr(agents, "_invoke_summary", fake_invoke)
        monkeypatch.setattr(agents, "split_plain_text", lambda *a, **k: ["chunk"])
        monkeypatch.setattr(agents, "llm", SimpleNamespace(bind=lambda **k: RunnableLambda(lambda x: x)))
        return agents.podcast_agent("some study text " * 10), calls
    return _run


GOOD = script(
    ch("One", L(A, "Intro."), L(B, "Why?"), L(A, "Because.")),
    ch("Two", L(A, "Next topic."), L(B, "Okay.")),   # restarts with HOST_A: must be accepted
)


def test_clean_script_makes_no_repair_call_and_reports_nothing_skipped(run):
    episode, calls = run(result(GOOD))
    assert calls == ["concepts", "script"]
    assert [d["chapter"] for d in episode["dialogue"]] == ["One", "One", "One", "Two", "Two"]
    assert episode["skipped"] == {"chapters": [], "lines": 0, "truncated": False, "recovered_chapters": []}


def test_dialogue_shape_is_what_create_podcast_expects(run):
    episode, _ = run(result(GOOD))
    assert all(set(line) == {"speaker", "text", "chapter"} for line in episode["dialogue"])
    # The same list is zipped with the audio durations in main._create_podcast.
    durations = [1.0] * len(episode["dialogue"])
    elapsed = 0.0
    for line, duration in zip(episode["dialogue"], durations):
        line["start_seconds"], elapsed = elapsed, elapsed + duration
        line["end_seconds"] = elapsed
    assert episode["dialogue"][-1]["end_seconds"] == len(episode["dialogue"])


def test_truncated_output_drops_the_cut_off_chapter_and_regenerates_it(run, caplog):
    cut = script(ch("One", L(A, "Intro."), L(B, "Why?")), ch("Two", L(A, "Half a sent")))
    repair = result({"chapters": [
        ch("Two", L(A, "Full second chapter."), L(B, "Great.")),
        ch("Three", L(A, "A new topic."), L(B, "Nice."))]})
    with caplog.at_level(logging.INFO):
        episode, calls = run(result(cut, finish_reason="length", tokens=5000), repair)
    assert calls == ["concepts", "script", "repair"]
    assert [d["chapter"] for d in episode["dialogue"]] == ["One", "One", "Two", "Two", "Three", "Three"]
    assert "Half a sent" not in json.dumps(episode["dialogue"])
    assert episode["skipped"]["truncated"] is True
    assert episode["skipped"]["chapters"] == []
    assert episode["skipped"]["recovered_chapters"] == ["Two", "Three"]
    assert "finish_reason=length completion_tokens=5000" in caplog.text


def test_chapter_without_dialogue_is_rewritten_in_place(run):
    broken = script(ch("One", L(A, "a"), L(B, "b")),
                    {"title": "Two", "concepts": ["x"]},                # truncated chapter, no dialogue key
                    ch("Three", L(A, "c"), L(B, "d")))
    repair = result({"chapters": [ch("Two", L(A, "Second chapter."), L(B, "Right."))]})
    episode, calls = run(result(broken), repair)
    assert calls[-1] == "repair"
    assert [d["chapter"] for d in episode["dialogue"]] == ["One", "One", "Two", "Two", "Three", "Three"]
    assert episode["skipped"]["chapters"] == []


@pytest.mark.parametrize("failure", [ValueError("malformed"), RuntimeError("rate limit")])
def test_failed_repair_keeps_valid_chapters_and_reports_the_skip(run, failure):
    broken = script(ch("One", L(A, "a"), L(B, "b"), L(A, "c"), L(B, "d")), {"title": "Two"})
    episode, _ = run(result(broken), failure)
    assert [d["chapter"] for d in episode["dialogue"]] == ["One"] * 4
    assert episode["skipped"]["chapters"] == [{"index": 1, "title": "Two", "reason": "missing_dialogue"}]
    assert [c["title"] for c in episode["chapters"]] == ["One"]


def test_unspeakable_lines_are_skipped_and_counted(run):
    s = script(ch("One", L(A, "Hello."), L(B, "..."), L(A, "More."), L(B, " - "), L(B, "Q?")),
               ch("Two", L(A, "अगला विषय"), L(B, "—"), L(B, "ठीक है")))
    episode, _ = run(result(s))
    assert [d["text"] for d in episode["dialogue"]] == ["Hello. More.", "Q?", "अगला विषय", "ठीक है"]
    assert episode["skipped"]["lines"] == 3


def test_invalid_line_objects_are_counted_not_fatal(run):
    s = script(ch("One", L(A, "a"), "oops", {"speaker": "HOST_C", "text": "x"}, L(B, "b"), L(A, "c"), L(B, "d")))
    episode, _ = run(result(s))
    assert len(episode["dialogue"]) == 4 and episode["skipped"]["lines"] == 2


@pytest.mark.parametrize("value,expected", [(5, 5), ("5", 5), ("5 minutes", 5), ("4-5", 4), ("about", 1), (None, 1), (0, 1)])
def test_duration_estimate_never_fails_the_episode(run, value, expected):
    episode, _ = run(result({**GOOD, "estimated_duration_minutes": value}))
    assert episode["estimated_duration_minutes"] == expected


def test_failure_logs_the_exact_reason_and_keeps_the_user_message(run, caplog):
    tiny = script(ch("One", L(A, "a"), L(B, "b")))
    with caplog.at_level(logging.WARNING), pytest.raises(ValueError, match="valid conversation"):
        run(result(tiny))
    assert "reason=too_few_lines" in caplog.text and "lines=2" in caplog.text


def test_incomplete_script_logs_reason(run, caplog):
    with caplog.at_level(logging.WARNING), pytest.raises(ValueError, match="incomplete"):
        run(result({"title": "T", "chapters": []}))
    assert "reason=incomplete_script" in caplog.text


def test_truncated_without_any_finished_chapter_and_failed_repair_still_errors_clearly(run):
    only = script(ch("One", L(A, "cut")))
    with pytest.raises(ValueError, match="valid conversation"):
        run(result(only, finish_reason="length"), ValueError("bad"))