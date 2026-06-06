"""
Gemini AI service — DRY: single prompt-builder function reused for chat & tips.
"""
import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

_API_KEY = os.getenv("GEMINI_API_KEY", "")

if _API_KEY:
    genai.configure(api_key=_API_KEY)

_MODEL_NAME = "gemini-1.5-flash"

MOOD_LABELS = {1: "awful", 2: "bad", 3: "okay", 4: "good", 5: "great"}

_SYSTEM_CONTEXT = (
    "You are MindMap, a compassionate mental wellness companion for students "
    "preparing for high-pressure exams like NEET, JEE, CUET, GATE, and UPSC. "
    "You are warm, encouraging, evidence-based, and concise. "
    "Never diagnose or replace professional help — always suggest seeking a counsellor "
    "for serious concerns. Keep responses under 120 words unless the student asks for more."
)


def _build_prompt(user_message: str, mood_score: int | None = None) -> str:
    """Build a context-aware prompt. Reused by both chat and tips endpoints."""
    mood_context = (
        f"The student's current mood is: {MOOD_LABELS.get(mood_score, 'unknown')} ({mood_score}/5). "
        if mood_score
        else ""
    )
    return f"{mood_context}{user_message}"


def get_ai_response(user_message: str, mood_score: int | None = None) -> str:
    """Send a message to Gemini and return the reply text."""
    if not _API_KEY:
        return _fallback_response(mood_score)

    try:
        model = genai.GenerativeModel(
            model_name=_MODEL_NAME,
            system_instruction=_SYSTEM_CONTEXT,
        )
        prompt = _build_prompt(user_message, mood_score)
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as exc:
        return f"I'm having a moment — try again shortly. ({exc})"


def get_wellness_tips(mood_score: int) -> list[str]:
    """Generate 3 personalised wellness tips for the given mood score."""
    if not _API_KEY:
        return _rule_based_tips(mood_score)

    try:
        model = genai.GenerativeModel(
            model_name=_MODEL_NAME,
            system_instruction=_SYSTEM_CONTEXT,
        )
        prompt = _build_prompt(
            f"Give me exactly 3 short, actionable wellness tips as a numbered list. "
            f"Each tip should be one sentence. No extra commentary.",
            mood_score,
        )
        response = model.generate_content(prompt)
        lines = [
            line.strip().lstrip("0123456789.-) ")
            for line in response.text.strip().splitlines()
            if line.strip()
        ]
        return lines[:3] if lines else _rule_based_tips(mood_score)
    except Exception:
        return _rule_based_tips(mood_score)


# ── Fallbacks (no API key / network error) ───────────────────────────────────

def _fallback_response(mood_score: int | None) -> str:
    tips = _rule_based_tips(mood_score or 3)
    return f"Hey! Here's a quick tip: {tips[0]} Remember, you're doing great. 💙"


def _rule_based_tips(mood_score: int) -> list[str]:
    tips_map = {
        1: [
            "Take 5 slow deep breaths right now — inhale 4s, hold 4s, exhale 6s.",
            "Step away from your desk for 10 minutes and drink a glass of water.",
            "Write down one small thing you're grateful for today.",
        ],
        2: [
            "Try the 5-4-3-2-1 grounding technique to anchor yourself in the present.",
            "Break your study session into 25-minute Pomodoros with 5-min breaks.",
            "Reach out to a friend or family member for a quick chat.",
        ],
        3: [
            "A 15-minute walk can boost focus and mood significantly.",
            "Review your study goals and celebrate one thing you already achieved.",
            "Listen to calm instrumental music while studying to reduce anxiety.",
        ],
        4: [
            "Keep the momentum — try a new memory technique like mind-mapping today.",
            "Share your progress with a study buddy to stay motivated.",
            "Reward yourself with a short enjoyable activity after your session.",
        ],
        5: [
            "Channel your great energy into tackling your hardest topic today.",
            "Help a classmate — teaching reinforces your own understanding.",
            "Plan tomorrow's schedule tonight so you wake up ready to go.",
        ],
    }
    return tips_map.get(mood_score, tips_map[3])
