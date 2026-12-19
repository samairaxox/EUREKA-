"""Question generation with strict output validation and privacy-safe errors."""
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
        raise ValueError("The quiz agent returned an empty response. Please try again.")
    clean = content.strip()
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", clean, flags=re.IGNORECASE | re.DOTALL)
    if fenced:
        clean = fenced.group(1).strip()
    try:
        parsed = json.loads(clean)
    except json.JSONDecodeError as original_error:
        try:
            from json_repair import repair_json
            parsed = json.loads(repair_json(clean))
        except Exception as repair_error:
            logger.warning("AI output parsing failed agent=quiz reason=malformed_json")
            raise ValueError("The quiz agent returned malformed data. Please try again.") from repair_error
    if not isinstance(parsed, list):
        raise ValueError("The quiz agent returned an unexpected response format. Please try again.")
    return parsed


def _validate_questions(parsed: list, expected_count: int) -> list:
    if len(parsed) != expected_count:
        raise ValueError("The quiz agent returned the wrong number of questions. Please try again.")
    validated = []
    seen_questions = set()
    for index, item in enumerate(parsed, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"The quiz agent returned an invalid question at position {index}. Please try again.")
        question = item.get("question")
        options = item.get("options")
        answer = item.get("answer")
        explanation = item.get("explanation")
        if not all(isinstance(value, str) and value.strip() for value in (question, answer, explanation)):
            raise ValueError(f"The quiz agent returned incomplete question {index}. Please try again.")
        if not isinstance(options, list) or len(options) != 4 or any(not isinstance(option, str) or not option.strip() for option in options):
            raise ValueError(f"Question {index} did not have four valid answer options. Please try again.")
        options = [option.strip() for option in options]
        if len({option.casefold() for option in options}) != 4:
            raise ValueError(f"Question {index} contained duplicate answer options. Please try again.")
        question = question.strip()
        question_key = re.sub(r"\W+", " ", question.casefold()).strip()
        if question_key in seen_questions:
            raise ValueError("The quiz agent returned duplicate questions. Please try again.")
        seen_questions.add(question_key)
        answer = answer.strip()
        if answer not in options:
            raise ValueError(f"Question {index} had no matching correct answer. Please try again.")
        validated.append({**item, "question": question, "options": options, "answer": answer,
                          "explanation": explanation.strip()})
    return validated


def quiz_agent(topic: str, num_questions: int = 5) -> list:
    if not isinstance(topic, str) or not topic.strip() or len(topic.strip()) > 10000:
        raise ValueError("Enter a topic between 1 and 10,000 characters.")
    if type(num_questions) is not int or not 1 <= num_questions <= 20:
        raise ValueError("Question count must be between 1 and 20.")

    prompt = PromptTemplate.from_template(
        "Generate exactly {num_questions} multiple choice questions about: {topic}\n\n"
        "Return ONLY a JSON array with exactly {num_questions} objects.\n"
        "Each object must have exactly these keys:\n"
        "  question: the question string\n"
        "  options: array of exactly 4 distinct answer strings\n"
        "  answer: the correct answer string (must match one option exactly)\n"
        "  explanation: a concise explanation of why the answer is correct\n\n"
        "Rules:\n"
        "- No extra text before or after the JSON\n"
        "- No markdown formatting\n"
        "- Just raw JSON array, nothing else\n"
        "{previous}"
    )
    chain = prompt | llm

    def generate(count, previous):
        previous_text = ""
        if previous:
            previous_text = "Avoid repeating these questions:\n" + "\n".join(item["question"] for item in previous)
        with LLM_GATE:
            result = chain.invoke({"topic": topic.strip(), "num_questions": count, "previous": previous_text})
        try:
            questions = _validate_questions(safe_parse(result.content), count)
            _validate_questions(previous + questions, len(previous) + count)
            return questions
        except ValueError as exc:
            logger.warning("Quiz output rejected count=%d reason=%s", count, exc)
            if count <= 5:
                raise
        first_count = count // 2
        first = generate(first_count, previous)
        return first + generate(count - first_count, previous + first)

    return generate(num_questions, [])
