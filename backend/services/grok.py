"""
Grok AI Service — xAI Grok API via OpenAI-compatible client.
DRY: single _call_grok() function handles all API calls.
"""
import os
import json
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

_XAI_API_KEY = os.getenv("XAI_API_KEY", "")
_MODEL = "grok-beta"  # xAI Grok model
_BASE_URL = "https://api.x.ai/v1"

# Single shared client — instantiated once at module load
_client = OpenAI(
    api_key=_XAI_API_KEY,
    base_url=_BASE_URL,
) if _XAI_API_KEY else None

_SYSTEM_PROMPT = (
    "You are MindMap, a compassionate mental wellness companion for Indian students "
    "preparing for high-pressure competitive exams like NEET, JEE, CUET, CAT, GATE, and UPSC. "
    "You are warm, encouraging, practical, and evidence-based. "
    "Never diagnose. Always encourage professional help for serious concerns. "
    "Keep language simple, friendly, and culturally appropriate for Indian students."
)


def _call_grok(user_message: str, max_tokens: int = 600) -> str:
    """DRY helper — single entry point for all Grok API calls."""
    if not _client:
        raise RuntimeError("XAI_API_KEY not set")

    response = _client.chat.completions.create(
        model=_MODEL,
        messages=[
            {"role": "system", "content": _SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        max_tokens=max_tokens,
        temperature=0.7,
    )
    return response.choices[0].message.content.strip()


def get_wellness_support(
    name: str,
    exam_type: str,
    mood_logs: list,
    triggers: list[str],
) -> dict:
    """Generate personalised wellness advice using recent mood context."""
    mood_context = "\n".join([
        f"- {log.get('date', 'recent')}: emoji {log.get('emoji', '?')}, "
        f"score {log.get('score', '?')}/10, feeling: '{log.get('freetext', 'not shared')}'"
        for log in mood_logs[-3:]
    ]) or "No recent mood logs yet."

    triggers_str = ", ".join(triggers) if triggers else "none mentioned"

    prompt = f"""Student: {name} | Exam: {exam_type}

Recent mood logs:
{mood_context}

Current stress triggers: {triggers_str}

Respond ONLY with valid JSON (no markdown, no code fences) with exactly these three keys:
{{
  "motivational_message": "2-3 warm sentences specific to {exam_type} challenges",
  "breathing_tip": "one specific breathing or mindfulness exercise with step-by-step instructions",
  "study_tip": "one practical, exam-specific productivity tip for {exam_type} preparation"
}}"""

    try:
        raw = _call_grok(prompt, max_tokens=600)
        # Strip markdown code fences if Grok adds them
        if "```" in raw:
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        return json.loads(raw.strip())
    except Exception:
        return _fallback_support(exam_type)


def get_checkin_message(name: str, exam_type: str, score: int, emoji: str) -> str:
    """Quick motivational message shown right after a mood check-in."""
    prompt = (
        f"Student {name} is preparing for {exam_type} and just logged their mood: "
        f"{emoji} with a score of {score}/10. "
        f"Write a warm, genuine 2-sentence motivational message. "
        f"Be specific to their exam type. No generic platitudes."
    )
    try:
        return _call_grok(prompt, max_tokens=120)
    except Exception:
        return _fallback_checkin(score, exam_type)


# ── Fallbacks (no API key or network error) ───────────────────────────────────

def _fallback_support(exam_type: str) -> dict:
    tips = {
        "NEET": "Focus on NCERT thoroughly before moving to reference books.",
        "JEE": "Solve previous year papers to identify your weak chapters.",
        "CUET": "Domain subjects matter most — master your chosen stream.",
        "CAT": "Practice mental math daily to cut down calculation time.",
        "GATE": "Solve subject-wise PYQs to understand the question pattern.",
        "UPSC": "Reading is not enough — answer writing practice is key.",
    }
    return {
        "motivational_message": (
            f"Every day you show up is a victory. {exam_type} is a tough journey, "
            "but your consistency is building something extraordinary. Trust the process."
        ),
        "breathing_tip": (
            "Try box breathing: inhale for 4 counts → hold 4 → exhale 4 → hold 4. "
            "Repeat 4 times. This instantly calms your nervous system."
        ),
        "study_tip": tips.get(exam_type, "Break your study into 25-min Pomodoros with 5-min breaks for best retention."),
    }


def _fallback_checkin(score: int, exam_type: str) -> str:
    if score >= 7:
        return f"You're in a great headspace today! Channel this energy into your {exam_type} prep — your brain is primed to learn."
    if score >= 4:
        return f"In-between days are part of every {exam_type} journey. Take it one concept at a time — showing up is what matters most."
    return "Thank you for checking in. On hard days, even logging your mood is a win. Be gentle with yourself — you're doing better than you think. 💙"
