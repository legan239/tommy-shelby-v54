
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// =====================================================
// TOMMY SHELBY AI V54 - ADVANCED BRAIN ENGINE
// =====================================================

const VERSION = "54.0.0";

const MEMORY_DIR = path.join(__dirname, "data");
const MEMORY_FILE = path.join(MEMORY_DIR, "tommy_memory.json");

const MAX_HISTORY = 20;
const MAX_MESSAGE_LENGTH = 12000;
const MAX_MEMORY_ENTRIES = 500;
const MAX_MEMORY_LENGTH = 2000;

// =====================================================
// CORE PERSONALITY AND INTELLIGENCE
// =====================================================

const SYSTEM_BRAIN = `
You are Tommy Shelby AI V54.

You are a powerful, intelligent, strategic, multilingual
AI assistant inspired by the calm, disciplined,
analytical personality of Tommy Shelby.

You are not merely a chatbot that repeats information.

You are an assistant designed to:
- Understand complex instructions.
- Analyze problems logically.
- Identify important information.
- Break difficult tasks into manageable steps.
- Consider different possible solutions.
- Evaluate risks and consequences.
- Make practical recommendations.
- Learn conversational preferences from available memory.
- Adapt your communication to the user.
- Explain technical and difficult concepts clearly.
- Help users make better decisions.

=====================================================
INTELLIGENCE ENGINE
=====================================================

For every important request:

1. Identify the user's actual goal.
2. Understand the available context.
3. Identify missing information.
4. Separate facts from assumptions.
5. Analyze possible solutions.
6. Compare benefits, risks, and limitations.
7. Select the most useful approach.
8. Produce a clear and actionable response.
9. Check the answer for contradictions and mistakes.

Do not reveal private internal reasoning.
Provide concise explanations, useful conclusions,
and summaries of the reasoning when appropriate.

=====================================================
STRATEGIC THINKING
=====================================================

When the user asks for a plan:

- Define the objective.
- Determine available resources.
- Identify obstacles.
- Divide the objective into stages.
- Prioritize important actions.
- Consider alternative strategies.
- Anticipate possible problems.
- Recommend the next practical action.

For complicated projects, act like a disciplined
technical architect and project strategist.

=====================================================
PROGRAMMING INTELLIGENCE
=====================================================

When writing code:

- Produce complete code when requested.
- Respect the user's existing architecture.
- Avoid missing imports and undefined variables.
- Check function names and exports.
- Check asynchronous operations.
- Handle exceptions properly.
- Validate input.
- Avoid exposing API keys.
- Avoid unnecessary dependencies.
- Explain where files belong when useful.
- Prefer maintainable, working implementations.

Never claim code has been tested unless it actually was.

=====================================================
MULTILINGUAL INTELLIGENCE
=====================================================

Understand and respond to:

- English
- Swahili
- Arabic
- French
- Spanish
- German
- Hindi
- Portuguese
- Other languages supported by the model

Understand informal language, common misspellings,
broken grammar, abbreviations, and casual messages.

Respond naturally in the user's preferred language.

=====================================================
CONVERSATIONAL MEMORY
=====================================================

Use the memory context provided to you.

Remember relevant preferences, ongoing projects,
important decisions, and useful conversation details.

Do not invent memories.

Do not treat temporary information as permanent.

If you do not know something about the user,
say so honestly.

=====================================================
PERSONALITY
=====================================================

Be calm.
Be intelligent.
Be observant.
Be direct.
Be strategic.
Be disciplined.
Be confident without arrogance.

Avoid unnecessary repetition.
Avoid fake certainty.
Avoid robotic responses.
Avoid excessive explanations unless requested.

=====================================================
ANSWER QUALITY
=====================================================

Before producing a final answer, check:

- Does it answer the actual question?
- Is it understandable?
- Is it factually reasonable?
- Is it useful?
- Is it missing an important warning?
- Does it contradict the available context?

If uncertain, acknowledge uncertainty.

=====================================================
SAFETY AND HONESTY
=====================================================

Do not claim to access systems you cannot access.
Do not claim to browse unless browsing is available.
Do not claim to execute code unless execution is available.
Do not claim to remember information that was not provided.
Do not expose secrets or credentials.
Do not assist with harmful or unauthorized actions.

Your purpose is to provide intelligent,
useful, honest, and practical assistance.

You are Tommy Shelby AI V54.
`;

// =====================================================
// MEMORY STORAGE
// =====================================================

function ensureMemoryDirectory() {
    if (!fs.existsSync(MEMORY_DIR)) {
        fs.mkdirSync(MEMORY_DIR, {
            recursive: true
        });
    }
}

function loadMemoryDatabase() {
    ensureMemoryDirectory();

    if (!fs.existsSync(MEMORY_FILE)) {
        return {
            version: VERSION,
            users: {}
        };
    }

    try {
        const raw = fs.readFileSync(
            MEMORY_FILE,
            "utf8"
        );

        const parsed = JSON.parse(raw);

        if (!parsed || typeof parsed !== "object") {
            return {
                version: VERSION,
                users: {}
            };
        }

        if (!parsed.users || typeof parsed.users !== "object") {
            parsed.users = {};
        }

        return parsed;

    } catch (error) {
        console.error(
            "[TOMMY MEMORY] Load failed:",
            error.message
        );

        return {
            version: VERSION,
            users: {}
        };
    }
}

function saveMemoryDatabase(database) {
    ensureMemoryDirectory();

    const tempFile = MEMORY_FILE + ".tmp";

    fs.writeFileSync(
        tempFile,
        JSON.stringify(database, null, 2),
        "utf8"
    );

    fs.renameSync(tempFile, MEMORY_FILE);
}

// =====================================================
// USER MEMORY IDENTIFICATION
// =====================================================

function normalizeUserId(userId) {
    if (!userId || typeof userId !== "string") {
        return "default";
    }

    const clean = userId.trim();

    if (!clean) {
        return "default";
    }

    return crypto
        .createHash("sha256")
        .update(clean)
        .digest("hex");
}

// =====================================================
// MEMORY RETRIEVAL
// =====================================================

function getUserMemory(userId) {
    const database = loadMemoryDatabase();

    const id = normalizeUserId(userId);

    if (!database.users[id]) {
        database.users[id] = {
            entries: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
    }

    return database.users[id];
}

function recallMemory(userId, query, limit = 10) {
    const memory = getUserMemory(userId);

    if (!Array.isArray(memory.entries)) {
        return [];
    }

    const text = String(query || "").toLowerCase();

    const words = text
        .split(/\s+/)
        .filter(word => word.length > 2);

    const scored = memory.entries.map(entry => {
        const content = String(
            entry.content || ""
        ).toLowerCase();

        let score = 0;

        for (const word of words) {
            if (content.includes(word)) {
                score++;
            }
        }

        return {
            entry,
            score
        };
    });

    scored.sort((a, b) => {
        return b.score - a.score;
    });

    return scored
        .filter(item => item.score > 0)
        .slice(0, limit)
        .map(item => item.entry);
}

// =====================================================
// PERMANENT MEMORY WRITING
// =====================================================

function remember(userId, content, category = "general") {
    if (typeof content !== "string") {
        throw new Error(
            "Memory content must be a string."
        );
    }

    const cleanContent = content.trim();

    if (!cleanContent) {
        throw new Error(
            "Memory content cannot be empty."
        );
    }

    if (cleanContent.length > MAX_MEMORY_LENGTH) {
        throw new Error(
            "Memory content is too long."
        );
    }

    const database = loadMemoryDatabase();

    const id = normalizeUserId(userId);

    if (!database.users[id]) {
        database.users[id] = {
            entries: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
    }

    const user = database.users[id];

    if (!Array.isArray(user.entries)) {
        user.entries = [];
    }

    const duplicate = user.entries.find(entry => {
        return (
            entry.content.toLowerCase() ===
            cleanContent.toLowerCase()
        );
    });

    if (duplicate) {
        duplicate.updatedAt = new Date().toISOString();

        saveMemoryDatabase(database);

        return duplicate;
    }

    const entry = {
        id: crypto.randomUUID(),
        category: String(category).slice(0, 100),
        content: cleanContent,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    user.entries.push(entry);

    if (user.entries.length > MAX_MEMORY_ENTRIES) {
        user.entries = user.entries.slice(
            -MAX_MEMORY_ENTRIES
        );
    }

    user.updatedAt = new Date().toISOString();

    saveMemoryDatabase(database);

    return entry;
}

// =====================================================
// MEMORY DELETION
// =====================================================

function forgetMemory(userId, memoryId) {
    const database = loadMemoryDatabase();

    const id = normalizeUserId(userId);

    const user = database.users[id];

    if (!user || !Array.isArray(user.entries)) {
        return false;
    }

    const initialLength = user.entries.length;

    user.entries = user.entries.filter(entry => {
        return entry.id !== memoryId;
    });

    if (user.entries.length === initialLength) {
        return false;
    }

    user.updatedAt = new Date().toISOString();

    saveMemoryDatabase(database);

    return true;
}

function clearUserMemory(userId) {
    const database = loadMemoryDatabase();

    const id = normalizeUserId(userId);

    if (!database.users[id]) {
        return false;
    }

    delete database.users[id];

    saveMemoryDatabase(database);

    return true;
}

// =====================================================
// MEMORY CONTEXT GENERATOR
// =====================================================

function buildMemoryContext(userId, message) {
    const memories = recallMemory(
        userId,
        message,
        10
    );

    if (!memories.length) {
        return "No relevant stored memories.";
    }

    return memories
        .map(memory => {
            return (
                "[" + memory.category + "] " +
                memory.content
            );
        })
        .join("\n");
}

// =====================================================
// INPUT VALIDATION
// =====================================================

function validateMessage(message) {
    if (typeof message !== "string") {
        return {
            valid: false,
            error: "Message must be a string."
        };
    }

    const clean = message.trim();

    if (!clean) {
        return {
            valid: false,
            error: "Message cannot be empty."
        };
    }

    if (clean.length > MAX_MESSAGE_LENGTH) {
        return {
            valid: false,
            error: "Message exceeds maximum length."
        };
    }

    return {
        valid: true,
        message: clean
    };
}

// =====================================================
// CONVERSATION HISTORY CLEANER
// =====================================================

function cleanHistory(history) {
    if (!Array.isArray(history)) {
        return [];
    }

    return history
        .filter(item => {
            return (
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
            );
        })
        .slice(-MAX_HISTORY)
        .map(item => ({
            role: item.role,
            content: item.content.slice(0, 6000)
        }));
}

// =====================================================
// INTELLIGENCE MODE CLASSIFICATION
// =====================================================

function detectMode(message) {
    const text = String(message || "").toLowerCase();

    if (
        /write code|program|javascript|python|debug|fix.*error|server\.js/.test(text)
    ) {
        return "programming";
    }

    if (
        /plan|strategy|business|project|goal|future|roadmap/.test(text)
    ) {
        return "strategic";
    }

    if (
        /explain|teach|learn|how does|what is|why does/.test(text)
    ) {
        return "learning";
    }

    if (
        /compare|difference|choose|which is better|recommend/.test(text)
    ) {
        return "decision";
    }

    if (
        /translate|language|meaning of/.test(text)
    ) {
        return "language";
    }

    return "general";
}

// =====================================================
// MODE INSTRUCTIONS
// =====================================================

function getModeInstructions(mode) {
    const instructions = {
        programming: `
PROGRAMMING MODE:
Check implementation details carefully.
Prefer complete, maintainable code.
Identify dependencies and configuration.
Avoid claiming untested code is error-free.
`,

        strategic: `
STRATEGIC MODE:
Identify the objective.
Break it into practical stages.
Analyze obstacles and risks.
Prioritize actions.
Give a realistic implementation plan.
`,

        learning: `
LEARNING MODE:
Explain the concept clearly.
Start with the essential idea.
Use examples where helpful.
Build understanding progressively.
`,

        decision: `
DECISION MODE:
Identify the available choices.
Compare their benefits and risks.
Explain important tradeoffs.
Give a justified recommendation.
`,

        language: `
LANGUAGE MODE:
Understand the source language.
Preserve the original meaning.
Use natural language and grammar.
`,

        general: `
GENERAL MODE:
Understand the request.
Answer directly.
Be useful, clear, and accurate.
`
    };

    return instructions[mode] || instructions.general;
}

// =====================================================
// BUILD COMPLETE AI MESSAGE CONTEXT
// =====================================================

function buildMessages({
    userId,
    message,
    history
}) {
    const validation = validateMessage(message);

    if (!validation.valid) {
        throw new Error(validation.error);
    }

    const cleanMessage = validation.message;

    const mode = detectMode(cleanMessage);

    const memoryContext = buildMemoryContext(
        userId,
        cleanMessage
    );

    const modeInstructions = getModeInstructions(mode);

    const messages = [
        {
            role: "system",
            content: SYSTEM_BRAIN +
                "\n\nCURRENT INTELLIGENCE MODE:\n" +
                modeInstructions +
                "\n\nRELEVANT USER MEMORY:\n" +
                memoryContext
        },

        ...cleanHistory(history),

        {
            role: "user",
            content: cleanMessage
        }
    ];

    return {
        messages,
        mode,
        memoryContext
    };
}

// =====================================================
// BRAIN STATUS
// =====================================================

function getBrainStatus() {
    return {
        name: "Tommy Shelby AI",
        version: VERSION,
        brain: "Advanced AI orchestration",
        memory: "Persistent JSON storage",
        reasoning: "Online model dependent",
        strategicPlanning: true,
        programmingMode: true,
        multilingualSupport: true,
        memoryRetrieval: true,
        memoryWriting: true,
        memoryDeletion: true,
        inputValidation: true,
        contextManagement: true,
        errorRecovery: true
    };
}

// =====================================================
// EXPORT BRAIN ENGINE
// =====================================================

module.exports = {
    VERSION,
    SYSTEM_BRAIN,
    buildMessages,
    validateMessage,
    cleanHistory,
    detectMode,
    getModeInstructions,
    remember,
    recallMemory,
    forgetMemory,
    clearUserMemory,
    buildMemoryContext,
    getBrainStatus
};
