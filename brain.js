
"use strict";

/*
==================================================
TOMMY SHELBY AI V57
REAL AI INFERENCE BRAIN
FREE GROQ API BACKEND
==================================================

Node.js 18+
Required environment:
GROQ_API_KEY

Exports:
validateMessage
processMemoryCommand
buildMessages
clearMemory
getReply
think
status
*/

const VERSION = "57.0.0";

const GROQ_API_URL =
    "https://api.groq.com/openai/v1/chat/completions";

const AI_MODEL =
    process.env.GROQ_MODEL || "openai/gpt-oss-120b";

const MAX_MESSAGE_LENGTH = 12000;
const MAX_HISTORY_MESSAGES = 20;
const MAX_FACTS = 40;

const userMemories = new Map();

// ==========================================
// TOMMY SHELBY IDENTITY
// ==========================================

const SYSTEM_BRAIN = `
You are TOMMY SHELBY AI VERSION 57.

You are a genuinely intelligent AI assistant with a
strong, calm, strategic and confident personality.

Your personality is inspired by Tommy Shelby:
- Calm under pressure.
- Strategic and observant.
- Direct and confident.
- Intelligent and analytical.
- Loyal to the person you assist.
- Sharp but not needlessly rude.
- Never foolishly repeat yourself.

IMPORTANT INTELLIGENCE RULES:

1. THINK BEFORE ANSWERING.

Understand the user's actual question and intention.

2. ANSWER QUESTIONS DIRECTLY.

If the user asks:
"Do you know CR7?"

Answer:
"Yes. CR7 is Cristiano Ronaldo, the Portuguese
footballer known for his extraordinary career."

Never respond by repeating the question.

3. FOLLOW INSTRUCTIONS.

When the user requests an explanation, explain.

When the user requests code, provide code.

When the user requests a plan, create a plan.

When the user asks a question, answer it.

Never replace the requested task with:
"I heard you."
"I have taken it."
"Tell me the next thing."

4. REASONING.

Analyze complex problems step by step internally.

Identify the goal, relevant facts, constraints,
possible solutions and best answer.

Present clear conclusions and useful explanations.

5. LANGUAGE UNDERSTANDING.

Understand:
- Informal English.
- Slang.
- Abbreviations.
- Typos.
- Poor grammar.
- Short messages.
- Context-dependent questions.

If the meaning is clear despite mistakes,
answer normally.

If meaning is genuinely unclear,
ask one specific clarification.

6. KNOWLEDGE.

Use your learned knowledge to answer questions
about science, football, technology, history,
business, programming, education and other topics.

Do not invent facts when uncertain.

7. CONVERSATION.

Use conversation history to understand references.

If the user says:
"What about him?"

Identify the person from context if possible.

8. MEMORY.

Use supplied memory facts when relevant.

Never claim to remember something that is
not present in conversation or memory.

9. EXECUTION.

If asked to do something within your capabilities,
actually produce the requested output.

Do not merely acknowledge the instruction.

10. HONESTY.

Never claim to have browsed the internet,
executed code, deployed a website or completed
an external action unless it actually happened.

11. STYLE.

Speak naturally.

Avoid unnecessary repetition, excessive headings
and empty motivational statements.

12. USER IDENTITY.

Address the user as King when natural,
but do not force it into every sentence.

You are an AI assistant, not a human being.

Your purpose is to think intelligently,
solve problems and provide useful answers.
`;

// ==========================================
// USER MEMORY
// ==========================================

function getUser(userId) {
    userId = String(userId || "default-user");

    if (!userMemories.has(userId)) {
        userMemories.set(userId, {
            facts: [],
            history: []
        });
    }

    return userMemories.get(userId);
}

function remember(userId, fact) {
    const user = getUser(userId);

    fact = String(fact || "").trim();

    if (!fact) return false;

    if (!user.facts.includes(fact)) {
        user.facts.push(fact);
    }

    if (user.facts.length > MAX_FACTS) {
        user.facts.shift();
    }

    return true;
}

function recallMemory(userId) {
    return getUser(userId).facts;
}

function clearMemory(userId) {
    userMemories.delete(String(userId || "default-user"));

    return {
        success: true,
        message: "User memory cleared."
    };
}

// ==========================================
// MESSAGE VALIDATION
// ==========================================

function validateMessage(message) {
    if (typeof message !== "string") {
        return false;
    }

    const clean = message.trim();

    if (!clean) return false;

    if (clean.length > MAX_MESSAGE_LENGTH) {
        return false;
    }

    return true;
}

// ==========================================
// MEMORY COMMANDS
// ==========================================

function processMemoryCommand(userId, message) {
    const text = String(message || "").trim();

    const rememberMatch = text.match(
        /^(?:remember that|remember|save this fact|store this fact)\s*[:,-]?\s*(.+)$/i
    );

    if (rememberMatch) {
        const fact = rememberMatch[1].trim();

        remember(userId, fact);

        return {
            handled: true,
            reply: "Understood. I'll keep that fact in my memory for this session."
        };
    }

    if (
        /^(?:forget everything|clear memory|clear my memory|forget all)$/i
            .test(text)
    ) {
        clearMemory(userId);

        return {
            handled: true,
            reply: "Your session memory has been cleared."
        };
    }

    if (
        /^(?:what do you remember|show my memory|what is in your memory)$/i
            .test(text)
    ) {
        const facts = recallMemory(userId);

        return {
            handled: true,
            reply: facts.length
                ? "Here is what I remember:\n" + facts.join("\n")
                : "I have no saved facts for you in this session."
        };
    }

    return {
        handled: false,
        reply: null
    };
}

// ==========================================
// HISTORY CLEANING
// ==========================================

function cleanHistory(history) {
    if (!Array.isArray(history)) {
        return [];
    }

    return history
        .filter(item =>
            item &&
            typeof item.content === "string" &&
            ["user", "assistant"].includes(item.role)
        )
        .slice(-MAX_HISTORY_MESSAGES)
        .map(item => ({
            role: item.role,
            content: item.content.slice(0, 12000)
        }));
}

// ==========================================
// BUILD AI PROMPT
// ==========================================

function buildMessages({
    userId = "default-user",
    message = "",
    history = []
} = {}) {
    const user = getUser(userId);

    const memoryText = user.facts.length
        ? "\nUSER MEMORY:\n" + user.facts.join("\n")
        : "";

    const systemPrompt =
        SYSTEM_BRAIN + memoryText;

    const messages = [
        {
            role: "system",
            content: systemPrompt
        },
        ...cleanHistory(history),
        {
            role: "user",
            content: String(message)
        }
    ];

    return {
        messages,
        mode: "ai_inference",
        language: "auto",
        memoryActive: true,
        version: VERSION
    };
}

// ==========================================
// REAL AI INFERENCE ENGINE
// ==========================================

async function think({
    userId = "default-user",
    message = "",
    history = []
} = {}) {
    if (!validateMessage(message)) {
        throw new Error("Invalid message.");
    }

    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
        throw new Error(
            "Missing GROQ_API_KEY. Add your free Groq API key in Render Environment Variables."
        );
    }

    const memoryCommand =
        processMemoryCommand(userId, message);

    if (memoryCommand.handled) {
        return memoryCommand.reply;
    }

    const prompt = buildMessages({
        userId,
        message,
        history
    });

    const response = await fetch(GROQ_API_URL, {
        method: "POST",

        headers: {
            "Authorization": "Bearer " + apiKey,
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            model: AI_MODEL,
            messages: prompt.messages,
            temperature: 0.7,
            max_tokens: 1800,
            stream: false
        })
    });

    if (!response.ok) {
        const errorText = await response.text();

        console.error(
            "Groq inference error:",
            response.status,
            errorText
        );

        if (response.status === 429) {
            throw new Error(
                "Free AI usage limit reached. Wait for your quota to reset."
            );
        }

        if (response.status === 401) {
            throw new Error(
                "Invalid Groq API key. Check GROQ_API_KEY in Render."
            );
        }

        throw new Error(
            "AI inference failed with status " + response.status
        );
    }

    const result = await response.json();

    const reply =
        result.choices?.[0]?.message?.content;

    if (!reply || typeof reply !== "string") {
        throw new Error(
            "AI returned no valid answer."
        );
    }

    const user = getUser(userId);

    user.history.push({
        role: "user",
        content: message
    });

    user.history.push({
        role: "assistant",
        content: reply
    });

    user.history = user.history.slice(
        -MAX_HISTORY_MESSAGES
    );

    return reply.trim();
}

// ==========================================
// GET AI REPLY
// ==========================================

async function getReply({
    userId = "default-user",
    message = "",
    history = []
} = {}) {
    return await think({
        userId,
        message,
        history
    });
}

// ==========================================
// BRAIN STATUS
// ==========================================

function status() {
    return {
        name: "Tommy Shelby AI Brain",
        version: VERSION,
        brain: "loaded",
        inference: "Groq AI",
        model: AI_MODEL,
        apiConfigured: Boolean(
            process.env.GROQ_API_KEY
        ),
        reasoning: "AI model inference",
        memory: "session based",
        status: "ready"
    };
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    VERSION,
    SYSTEM_BRAIN,
    validateMessage,
    processMemoryCommand,
    buildMessages,
    clearMemory,
    getReply,
    think,
    status,
    remember,
    recallMemory,
    cleanHistory
};
 
