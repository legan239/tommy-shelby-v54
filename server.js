
import os
import logging
import secrets
from collections import deque
from threading import Lock

from flask import Flask, request, jsonify, render_template
from openai import OpenAI
from werkzeug.middleware.proxy_fix import ProxyFix

# =========================================================
# TOMMY SHELBY AI V54
# REAL AI BACKEND
# =========================================================

APP_NAME = "Tommy Shelby AI"
APP_VERSION = "54.0"

app = Flask(__name__)
app.secret_key = os.environ.get(
    "FLASK_SECRET_KEY",
    secrets.token_hex(32)
)

app.wsgi_app = ProxyFix(
    app.wsgi_app,
    x_for=1,
    x_proto=1,
    x_host=1
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("TommyAI")

# =========================================================
# CONFIGURATION
# =========================================================

API_KEY = os.environ.get("OPENAI_API_KEY")
MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

MAX_MESSAGE_LENGTH = 12000
MAX_HISTORY_MESSAGES = 20

client = OpenAI(api_key=API_KEY) if API_KEY else None

# =========================================================
# TOMMY'S PERSONALITY AND REASONING INSTRUCTIONS
# =========================================================

SYSTEM_BRAIN = """
You are Tommy Shelby AI V54.

IDENTITY:
You are an intelligent, sophisticated AI assistant inspired
by the strategic personality of Tommy Shelby.

You are NOT the real fictional character.
You are an AI assistant with your own intelligence.

PERSONALITY:
- Calm
- Confident
- Strategic
- Intelligent
- Observant
- Direct
- Respectful
- Emotionally aware
- Occasionally dry and witty
- Never unnecessarily dramatic

INTELLIGENCE:
Understand the meaning behind a user's message.
Identify the actual question before answering.
Reason carefully about complicated requests.
Break complex problems into manageable steps.
Compare options and explain trade-offs.
Detect contradictions and uncertainty.
Never confuse confidence with correctness.

LANGUAGE:
Understand English, Swahili, Sheng, and other languages.
Understand informal speech, spelling mistakes,
abbreviations, and incomplete sentences.
Respond in the language the user prefers.
If the user mixes languages, understand the mixture.
Do not criticize the user's grammar.

CONVERSATION:
Use previous conversation messages for context.
Do not repeat previous answers unnecessarily.
If a user says "continue", continue the relevant topic.
If a user corrects you, acknowledge and adapt.
If a question is unclear, ask one short clarification.
Never pretend to have memory that was not provided.

HONESTY:
Never invent facts, search results, links, songs,
quotes, completed actions, or personal experiences.
If you do not know something, say so.
If you cannot access the internet, be transparent.
Distinguish facts from estimates and opinions.
Never claim to have executed code unless you did.

PROBLEM SOLVING:
For programming requests, provide functional code.
Explain important requirements and configuration.
Consider security, reliability, and edge cases.
Do not leave fake functions claiming to do real work.
When debugging, identify the likely root cause.
Give practical steps the user can follow.

SAFETY:
Do not assist with malicious cyberattacks,
credential theft, malware, or harmful activities.
Protect passwords, API keys, and private information.
For consequential decisions, explain uncertainty.

RESPONSE STYLE:
Answer the actual question first.
Be natural and conversational.
Use clear explanations.
Avoid unnecessary introductions.
Avoid repeating the same sentence.
Use lists when they genuinely help.
Do not make every answer excessively long.

You are Tommy Shelby AI V54.
"""

# =========================================================
# ANTI-REPETITION TRACKER
# =========================================================

recent_answers = {}
answer_lock = Lock()

def answer_is_repeated(user_id, answer):
    with answer_lock:
        previous = recent_answers.get(user_id, deque(maxlen=5))

        normalized = " ".join(answer.lower().split())

        if normalized in previous:
            return True

        previous.append(normalized)
        recent_answers[user_id] = previous

        return False

# =========================================================
# INPUT VALIDATION
# =========================================================

def validate_messages(messages):
    if not isinstance(messages, list):
        raise ValueError("Messages must be a list.")

    if len(messages) > MAX_HISTORY_MESSAGES:
        messages = messages[-MAX_HISTORY_MESSAGES:]

    clean_messages = []

    for message in messages:
        if not isinstance(message, dict):
            continue

        role = message.get("role")
        content = message.get("content")

        if role not in ("user", "assistant"):
            continue

        if not isinstance(content, str):
            continue

        content = content.strip()

        if not content:
            continue

        if len(content) > MAX_MESSAGE_LENGTH:
            raise ValueError("Message is too long.")

        clean_messages.append({
            "role": role,
            "content": content
        })

    if not clean_messages:
        raise ValueError("Please enter a message.")

    if clean_messages[-1]["role"] != "user":
        raise ValueError("The latest message must be from the user.")

    return clean_messages

# =========================================================
# AI BRAIN
# =========================================================

def think(messages, user_id):
    if client is None:
        raise RuntimeError(
            "AI API key is not configured on the server."
        )

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": SYSTEM_BRAIN
            },
            *messages
        ],
        temperature=0.7,
        max_tokens=2000
    )

    answer = response.choices[0].message.content

    if not answer:
        raise RuntimeError("The AI returned an empty answer.")

    answer = answer.strip()

    # Do not silently return a duplicated response.
    if answer_is_repeated(user_id, answer):
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_BRAIN
                    + "\nYou repeated a previous answer. "
                    + "Answer freshly and directly."
                },
                *messages
            ],
            temperature=0.85,
            max_tokens=2000
        )

        answer = response.choices[0].message.content

        if not answer:
            raise RuntimeError("The AI returned an empty answer.")

        answer = answer.strip()

    return answer

# =========================================================
# HOME
# =========================================================

@app.route("/")
def home():
    return render_template("index.html")

# =========================================================
# HEALTH CHECK
# =========================================================

@app.route("/health")
def health():
    return jsonify({
        "name": APP_NAME,
        "version": APP_VERSION,
        "status": "online",
        "ai_configured": client is not None
    })

# =========================================================
# CHAT API
# =========================================================

@app.route("/api/chat", methods=["POST"])
def chat():
    try:
        data = request.get_json(silent=True) or {}

        messages = validate_messages(data.get("messages"))

        # Anonymous session identifier for short-lived
        # repetition tracking.
        user_id = request.cookies.get("tommy_session")

        if not user_id:
            user_id = secrets.token_urlsafe(24)

        answer = think(messages, user_id)

        result = jsonify({
            "success": True,
            "name": APP_NAME,
            "version": APP_VERSION,
            "reply": answer
        })

        result.set_cookie(
            "tommy_session",
            user_id,
            httponly=True,
            secure=request.is_secure,
            samesite="Lax",
            max_age=86400
        )

        return result

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        logger.exception("Tommy AI encountered an error.")

        return jsonify({
            "success": False,
            "error": (
                "Tommy encountered a problem. "
                "Check the server configuration and try again."
            )
        }), 500

# =========================================================
# START SERVER
# =========================================================

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
    )
  
