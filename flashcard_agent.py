"""Flashcard generation with strict schema validation."""
import json
import logging
import os
import re

from dotenv import load_dotenv
from langchain_core.prompts import PromptTemplate
from langchain_groq import ChatGroq

from llm_runtime import LLM_GATE

load_dotenv()
logger = logging.getLogger(__name__)
llm = ChatGroq(
    model=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"),
    temperature=0.7,
    groq_api_key=os.getenv("GROQ_API_KEY"),
    timeout=float(os.getenv("GROQ_TIMEOUT_SECONDS", "60")),
    max_retries=0,
)


def safe_parse(content: str) -> list:
    """Parse an AI JSON array without logging private source text or output."""
    if not isinstance(content, str) or not content.strip():
        raise ValueError("The flashcard agent returned an empty response. Please try again.")
    clean = content.strip()
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", clean, flags=re.IGNORECASE | re.DOTALL)
    if fenced:
        clean = fenced.group(1).strip()
    try:
        parsed = json.loads(clean)
    except json.JSONDecodeError:
        try:
            from json_repair import repair_json
            parsed = json.loads(repair_json(clean))
        except Exception as repair_error:
            logger.warning("AI output parsing failed agent=flashcards reason=malformed_json")
            raise ValueError("The flashcard agent returned malformed data. Please try again.") from repair_error
    if not isinstance(parsed, list):
        raise ValueError("The flashcard agent returned an unexpected response format. Please try again.")
    return parsed


def _validate_cards(parsed: list, expected_count: int) -> list:
    if len(parsed) != expected_count:
        raise ValueError("The flashcard agent returned the wrong number of cards. Please try again.")
    validated = []
    seen_fronts = set()
    for index, item in enumerate(parsed, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"The flashcard agent returned an invalid card at position {index}. Please try again.")
        front, back = item.get("front"), item.get("back")
        if not isinstance(front, str) or not front.strip() or not isinstance(back, str) or not back.strip():
            raise ValueError(f"Flashcard {index} is missing its term or definition. Please try again.")
        front, back = front.strip(), back.strip()
        key = re.sub(r"\W+", " ", front.casefold()).strip()
        if key in seen_fronts:
            raise ValueError("The flashcard agent returned duplicate terms. Please try again.")
        seen_fronts.add(key)
        validated.append({**item, "front": front, "back": back})
    return validated


def flashcard_agent(topic: str, num_cards: int = 10) -> list:
    if not isinstance(topic, str) or not topic.strip() or len(topic.strip()) > 2000:
        raise ValueError("Enter a topic between 1 and 2,000 characters.")
    if type(num_cards) is not int or not 1 <= num_cards <= 30:
        raise ValueError("Card count must be between 1 and 30.")

    prompt = PromptTemplate.from_template(
        "Generate exactly {num_cards} flashcards about: {topic}\n\n"
        "Return ONLY a JSON array with exactly {num_cards} objects.\n"
        "Each object must have exactly these keys:\n"
        "  front: a term, concept, or focused question (keep it concise)\n"
        "  back: the accurate definition or answer in 1-2 sentences\n\n"
        "Rules:\n"
        "- No extra text before or after the JSON\n"
        "- No markdown formatting\n"
        "- Avoid duplicate concepts\n"
        "- Just raw JSON array, nothing else"
    )
    chain = prompt | llm
    with LLM_GATE:
        result = chain.invoke({"topic": topic.strip(), "num_cards": num_cards})
    return _validate_cards(safe_parse(result.content), num_cards)
