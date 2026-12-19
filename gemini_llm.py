"""Minimal Gemini adapter used only by the podcast pipeline.

It talks to the Gemini REST API with ``requests`` (already a dependency), so no new
package is needed. The returned object is a LangChain Runnable, so it can be used in
``prompt | model`` chains exactly like the Groq model, and it returns an AIMessage.
"""
from __future__ import annotations

import os

import requests
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda

GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class GeminiAPIError(RuntimeError):
    """Gemini request failure. Carries status_code/response so the shared retry logic can react."""

    provider = "Gemini"

    def __init__(self, message: str, status_code: int | None = None, response=None):
        super().__init__(message)
        self.status_code = status_code
        self.response = response


def gemini_available() -> bool:
    return bool((os.getenv("GEMINI_API_KEY") or "").strip())


def _prompt_text(value) -> str:
    if hasattr(value, "to_string"):
        return value.to_string()
    if isinstance(value, str):
        return value
    return str(value)


def build_gemini_model(*, max_output_tokens: int, temperature: float = 0.7, json_output: bool = False):
    """Return a Runnable that accepts a prompt and returns an AIMessage."""
    api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    model = (os.getenv("GEMINI_MODEL") or "gemini-2.5-flash").strip()
    timeout = float(os.getenv("GEMINI_TIMEOUT_SECONDS", "90"))
    thinking_budget = os.getenv("GEMINI_THINKING_BUDGET", "").strip()

    def call(prompt_value) -> AIMessage:
        generation = {"temperature": temperature, "maxOutputTokens": max_output_tokens}
        if json_output:
            generation["responseMimeType"] = "application/json"
        if thinking_budget.lstrip("-").isdigit():
            generation["thinkingConfig"] = {"thinkingBudget": int(thinking_budget)}
        body = {"contents": [{"role": "user", "parts": [{"text": _prompt_text(prompt_value)}]}],
                "generationConfig": generation}
        try:
            response = requests.post(
                GEMINI_ENDPOINT.format(model=model), json=body, timeout=timeout,
                headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
            )
        except requests.Timeout as exc:
            raise TimeoutError("Gemini request timed out") from exc
        except requests.ConnectionError as exc:
            raise ConnectionError("Gemini could not be reached") from exc
        if response.status_code != 200:
            raise GeminiAPIError(f"Gemini returned HTTP {response.status_code}",
                                 status_code=response.status_code, response=response)
        data = response.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise GeminiAPIError("Gemini returned no candidates (the request may have been blocked).")
        parts = (candidates[0].get("content") or {}).get("parts") or []
        text = "".join(part.get("text", "") for part in parts if isinstance(part, dict)).strip()
        if not text:
            raise GeminiAPIError("Gemini returned an empty response.")
        return AIMessage(content=text)

    return RunnableLambda(call)
