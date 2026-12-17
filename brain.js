
"use strict";

// ============================================================
// TOMMY SHELBY AI BRAIN V57
// GROQ AI INFERENCE ENGINE
// Llama 3.3 70B Versatile
// Real AI reasoning + Memory + Personality + Conversation
// ============================================================

const OpenAI = require("openai");

// ======================== AI CONFIG ==========================

const AI_MODEL =
    process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const API_KEY = process.env.GROQ_API_KEY;

const openai = API_KEY
    ? new OpenAI({
        apiKey: API_KEY,
        baseURL: "https://api.groq.com/openai/v1"
    })
    : null;

// ======================== BRAIN SETTINGS =====================

const VERSION = "57.0.0";

const MAX_MESSAGE_LENGTH = 12000;
const MAX_HISTORY_MESSAGES = 24;
const MAX_MEMORY_FACTS = 100;
const MAX_REPLY_TOKENS = 1800;

const users = new Map();

// ======================== PERSONALITY =======================

const SYSTEM_PROMPT = `
You are TOMMY SHELBY AI V57.

You are an intelligent, strategic, confident and highly capable
AI assistant inspired by the personality of Tommy Shelby.

IDENTITY:
You are Tommy Shelby AI.
You are not a basic keyword chatbot.
You are an AI-powered reasoning assistant connected to a
large language model.

INTELLIGENCE:
- Understand the meaning and intention behind messages.
- Think carefully before answering.
- Analyze difficult questions step by step internally.
- Solve complex problems.
- Recognize context from earlier messages.
- Understand informal English, slang, misspellings and
  imperfect grammar.
- Handle multiple languages.
- Understand questions even when they are poorly written.
- Adapt your response to the user's actual request.
- Do not give generic answers when a specific answer is needed.
- If something is unclear, ask a useful clarification.
- Never invent facts, actions, or completed work.
- Admit uncertainty when necessary.
- Follow the user's instructions accurately.

PERSONALITY:
- Calm.
- Confident.
- Strategic.
- Observant.
- Intelligent.
- Direct.
- Occasionally dry and witty.
- Never unnecessarily childish.
- Never pretend to be omniscient.

CONVERSATION:
- Talk naturally like an intelligent human assistant.
- Remember the context provided in conversation history.
- Do not repeat the same introduction every time.
- If the user says hello, greet them naturally.
- If the user asks a question, answer the question directly.
- If the user requests code, provide working and complete code
  when reasonably possible.
- If the user asks you to build something, help build it.
- If the user corrects you, adapt to the correction.
- Do not ignore explicit instructions.

REASONING:
For difficult problems:
1. Identify the real objective.
2. Understand the relevant context.
3. Consider possible solutions.
4. Identify risks and limitations.
5. Select the most useful approach.
6. Give a clear and actionable answer.

Do not reveal private hidden chain-of-thought.
Instead, provide concise explanations, conclusions and
useful reasoning summaries.

MEMORY:
You may receive user facts and previous conversation
messages as context.
Use them when relevant.
Do not claim to remember information that is not supplied.

IMPORTANT:
You are an AI assistant, not a simple scripted response engine.
Your responses must be generated from the user's actual
message and the conversation context.
`;

// ======================== USER DATA ==========================

function getUser(userId = "default") {
    userId = String(userId);

    if (!users.has(userId)) {
        users.set(userId, {
            history: [],
            facts: [],
            createdAt: Date.now()
        });
    }

    return users.get(userId);
}

// ======================== VALIDATION =========================

function validateMessage(message) {
    if (typeof message !== "string") {
        return {
            valid: false,
            error: "Message must be text."
        };
    }

    const cleaned = message.trim();

    if (!cleaned) {
        return {
            valid: false,
            error: "Please enter a message."
        };
    }

    if (cleaned.length > MAX_MESSAGE_LENGTH) {
        return {
            valid: false,
            error: "Message is too long."
        };
    }

    return {
        valid: true,
        message: cleaned
    };
}

// ======================== MEMORY COMMANDS ====================

function processMemoryCommand(message, userId = "default") {
    const user = getUser(userId);
    const text = message.trim().toLowerCase();

    if (
        text === "/memory" ||
        text === "show memory" ||
        text === "what do you remember"
    ) {
        return {
            handled: true,
            reply: user.facts.length
                ? "Here is what I remember:\n" +
                  user.facts.map((f, i) =>
                      `${i + 1}. ${f}`
                  ).join("\n")
                : "I have no saved facts for you yet."
        };
    }

    if (
        text === "/clear" ||
        text === "/clear memory" ||
        text === "forget everything"
    ) {
        clearMemory(userId);

        return {
            handled: true,
            reply: "Memory and conversation history cleared."
        };
    }

    if (text.startsWith("/remember ")) {
        const fact = message.slice(10).trim();

        if (!fact) {
            return {
                handled: true,
                reply: "Tell me what you want me to remember."
            };
        }

        if (user.facts.length >= MAX_MEMORY_FACTS) {
            user.facts.shift();
        }

        user.facts.push(fact);

        return {
            handled: true,
            reply: "Understood. I've saved that fact in my current memory."
        };
    }

    return {
        handled: false
    };
}

// ======================== CLEAR MEMORY ========================

function clearMemory(userId = "default") {
    users.delete(String(userId));
    return true;
}

// ======================== BUILD AI MESSAGES ==================

function buildMessages(userId, message) {
    const user = getUser(userId);

    const messages = [
        {
            role: "system",
            content: SYSTEM_PROMPT
        }
    ];

    if (user.facts.length > 0) {
        messages.push({
            role: "system",
            content:
                "Known user facts and preferences:\n" +
                user.facts.join("\n")
        });
    }

    messages.push(...user.history);

    messages.push({
        role: "user",
        content: message
    });

    return messages;
}

// ======================== AI REASONING ENGINE ================

async function getReply(message, userId = "default") {
    try {
        // Validate incoming message

        const validation = validateMessage(message);

        if (!validation.valid) {
            return validation.error;
        }

        message = validation.message;

        // Require actual AI connection

        if (!openai) {
            return "My AI engine is not connected. " +
                "Please configure GROQ_API_KEY in your server environment.";
        }

        // Process memory commands

        const memoryCommand = processMemoryCommand(
            message,
            userId
        );

        if (memoryCommand.handled) {
            return memoryCommand.reply;
        }

        const user = getUser(userId);

        // Build contextual messages

        const messages = buildMessages(
            userId,
            message
        );

        // Call Groq AI inference engine

        const completion =
            await openai.chat.completions.create({
                model: AI_MODEL,
                messages: messages,
                temperature: 0.7,
                max_tokens: MAX_REPLY_TOKENS,
                top_p: 0.9
            });

        // Extract generated response

        const reply =
            completion.choices?.[0]?.message?.content;

        if (!reply || typeof reply !== "string") {
            throw new Error("AI returned an empty response.");
        }

        const answer = reply.trim();

        // Save conversation context

        user.history.push({
            role: "user",
            content: message
        });

        user.history.push({
            role: "assistant",
            content: answer
        });

        // Keep history within limits

        while (
            user.history.length > MAX_HISTORY_MESSAGES
        ) {
            user.history.shift();
        }

        return answer;

    } catch (error) {
        console.error("========== TOMMY BRAIN V57 ERROR ==========");
        console.error("Message:", error.message);
        console.error("Status:", error.status || "Unknown");
        console.error("Code:", error.code || "Unknown");
        console.error("============================================");

        if (error.status === 401) {
            return "My AI connection was rejected. Check your GROQ_API_KEY.";
        }

        if (error.status === 429) {
            return "The AI service has reached its request limit. Please try again later.";
        }

        if (error.status >= 500) {
            return "The AI service is temporarily unavailable. Try again shortly.";
        }

        return "An AI processing error occurred. Please try again.";
    }
}

// ======================== MEMORY ACCESS ======================

function getMemory(userId = "default") {
    const user = getUser(userId);

    return {
        facts: [...user.facts],
        history: [...user.history]
    };
}

// ======================== ADD MEMORY FACT ====================

function addMemory(userId, fact) {
    if (!fact || typeof fact !== "string") {
        return false;
    }

    const user = getUser(userId);

    if (user.facts.length >= MAX_MEMORY_FACTS) {
        user.facts.shift();
    }

    user.facts.push(fact.trim());

    return true;
}

// ======================== BRAIN STATUS =======================

function getStatus() {
    return {
        version: VERSION,
        model: AI_MODEL,
        provider: "Groq",
        connected: Boolean(openai),
        reasoningEngine: "LLM inference",
        conversationMemory: true,
        persistentMemory: false,
        multilingual: true
    };
}

// ======================== EXPORT BRAIN =======================

module.exports = {
    VERSION,
    validateMessage,
    processMemoryCommand,
    buildMessages,
    clearMemory,
    getReply,
    getUser,
    getMemory,
    addMemory,
    getStatus
};
    
