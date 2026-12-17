
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "data");
const MEMORY_FILE = path.join(DATA_DIR, "tommy_memory.json");

const MAX_MEMORIES_PER_USER = 1000;
const MAX_MEMORY_LENGTH = 2000;

// Ensure memory directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize memory database
if (!fs.existsSync(MEMORY_FILE)) {
    fs.writeFileSync(
        MEMORY_FILE,
        JSON.stringify({ users: {} }, null, 2),
        "utf8"
    );
}

// Generate a safe, consistent user key
function getUserKey(userId = "default") {
    return crypto
        .createHash("sha256")
        .update(String(userId))
        .digest("hex");
}

// Read memory database safely
function loadDatabase() {
    try {
        const raw = fs.readFileSync(MEMORY_FILE, "utf8");
        const database = JSON.parse(raw);

        if (!database || typeof database !== "object") {
            return { users: {} };
        }

        if (!database.users || typeof database.users !== "object") {
            database.users = {};
        }

        return database;
    } catch (error) {
        console.error("Tommy Memory Read Error:", error.message);
        return { users: {} };
    }
}

// Save database
function saveDatabase(database) {
    const temporaryFile = MEMORY_FILE + ".tmp";

    try {
        fs.writeFileSync(
            temporaryFile,
            JSON.stringify(database, null, 2),
            "utf8"
        );

        fs.renameSync(temporaryFile, MEMORY_FILE);
        return true;
    } catch (error) {
        console.error("Tommy Memory Save Error:", error.message);

        try {
            if (fs.existsSync(temporaryFile)) {
                fs.unlinkSync(temporaryFile);
            }
        } catch (_) {}

        return false;
    }
}

// Ensure user memory exists
function getUserMemory(database, userId) {
    const key = getUserKey(userId);

    if (!database.users[key]) {
        database.users[key] = {
            memories: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
    }

    return database.users[key];
}

// SAVE MEMORY
function remember(userId, content, category = "general") {
    if (!content || typeof content !== "string") {
        return {
            success: false,
            message: "Memory must be a text string."
        };
    }

    content = content.trim();

    if (!content || content.length > MAX_MEMORY_LENGTH) {
        return {
            success: false,
            message: "Memory is empty or too long."
        };
    }

    category = String(category || "general")
        .trim()
        .slice(0, 50);

    const database = loadDatabase();
    const user = getUserMemory(database, userId);

    const normalizedContent = content.toLowerCase();

    // Avoid storing duplicate memories
    const existing = user.memories.find(
        memory =>
            memory.content.toLowerCase() === normalizedContent
    );

    if (existing) {
        existing.updatedAt = new Date().toISOString();
        existing.category = category;

        user.updatedAt = new Date().toISOString();

        return {
            success: saveDatabase(database),
            message: "Existing memory updated.",
            memory: existing
        };
    }

    if (user.memories.length >= MAX_MEMORIES_PER_USER) {
        user.memories.shift();
    }

    const memory = {
        id: crypto.randomUUID(),
        content,
        category,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    user.memories.push(memory);
    user.updatedAt = new Date().toISOString();

    const saved = saveDatabase(database);

    return {
        success: saved,
        message: saved
            ? "Memory saved successfully."
            : "Memory could not be saved.",
        memory
    };
}

// GET ALL MEMORIES
function getAll(userId = "default") {
    const database = loadDatabase();
    const key = getUserKey(userId);

    if (!database.users[key]) {
        return [];
    }

    return database.users[key].memories || [];
}

// SEARCH MEMORY
function search(userId, query, limit = 10) {
    if (!query || typeof query !== "string") {
        return [];
    }

    const memories = getAll(userId);
    const keywords = query
        .toLowerCase()
        .split(/\s+/)
        .filter(word => word.length > 2);

    if (keywords.length === 0) {
        return [];
    }

    const results = memories
        .map(memory => {
            const text = (
                memory.content + " " + memory.category
            ).toLowerCase();

            let score = 0;

            for (const keyword of keywords) {
                if (text.includes(keyword)) {
                    score++;
                }
            }

            return { memory, score };
        })
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, Math.max(1, Math.min(limit, 50)));

    return results.map(result => result.memory);
}

// RECALL MEMORY
function recall(userId, query, limit = 10) {
    return search(userId, query, limit);
}

// DELETE ONE MEMORY
function forget(userId, memoryId) {
    if (!memoryId) {
        return {
            success: false,
            message: "Memory ID is required."
        };
    }

    const database = loadDatabase();
    const key = getUserKey(userId);

    if (!database.users[key]) {
        return {
            success: false,
            message: "No memories found."
        };
    }

    const user = database.users[key];
    const originalCount = user.memories.length;

    user.memories = user.memories.filter(
        memory => memory.id !== memoryId
    );

    if (user.memories.length === originalCount) {
        return {
            success: false,
            message: "Memory not found."
        };
    }

    user.updatedAt = new Date().toISOString();

    return {
        success: saveDatabase(database),
        message: "Memory deleted."
    };
}

// CLEAR ALL MEMORIES FOR ONE USER
function clear(userId = "default") {
    const database = loadDatabase();
    const key = getUserKey(userId);

    database.users[key] = {
        memories: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    return {
        success: saveDatabase(database),
        message: "User memories cleared."
    };
}

// MEMORY STATUS
function status(userId = "default") {
    const database = loadDatabase();
    const key = getUserKey(userId);
    const user = database.users[key];

    return {
        active: true,
        totalMemories: user ? user.memories.length : 0,
        storage: "JSON",
        persistent: true,
        file: "data/tommy_memory.json"
    };
}

module.exports = {
    remember,
    recall,
    search,
    getAll,
    forget,
    clear,
    status
};
     
