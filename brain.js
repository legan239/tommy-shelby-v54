
"use strict";

const express = require("express");
const path = require("path");
const TommyBrain = require("./brain");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const conversations = new Map();

// ==========================================
// HOME PAGE
// ==========================================

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ==========================================
// HEALTH
// ==========================================

app.get("/health", (req, res) => {
    res.json({
        success: true,
        assistant: "Tommy Shelby AI V55",
        status: "ONLINE",
        brain: "CONNECTED",
        provider: "Local brain.js",
        paidAPI: false
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "ONLINE",
        brain: "CONNECTED",
        provider: "Local brain.js",
        paidAPI: false
    });
});

// ==========================================
// CHAT
// ==========================================

async function handleChat(req, res) {
    try {
        const userId =
            String(req.body.userId ||
            req.body.conversationId ||
            "default");

        const message =
            req.body.message ||
            req.body.text ||
            req.body.prompt ||
            "";

        const validation =
            TommyBrain.validateMessage(message);

        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                reply: validation.error
            });
        }

        const userMessage = validation.message;

        // Initialize conversation
        if (!conversations.has(userId)) {
            conversations.set(userId, []);
        }

        const history = conversations.get(userId);

        // Handle built-in memory commands
        const memoryCommand =
            TommyBrain.processMemoryCommand(
                userId,
                userMessage
            );

        if (memoryCommand.handled) {
            return res.json({
                success: true,
                reply: memoryCommand.reply,
                response: memoryCommand.reply,
                message: memoryCommand.reply,
                assistant: "Tommy Shelby AI V55",
                brain: "LOCAL"
            });
        }

        // Build actual system prompt and messages
        const result = TommyBrain.buildMessages({
            userId: userId,
            message: userMessage,
            history: history
        });

        // Save conversation history
        history.push({
            role: "user",
            content: userMessage
        });

        // Keep history limited
        while (history.length > 20) {
            history.shift();
        }

        // This brain currently builds prompts only.
        // It has no local text-generation engine.
        // Never pretend the prompt is an AI answer.

        return res.status(503).json({
            success: false,
            error: "No text-generation engine is connected.",
            reply:
                "My brain has prepared your request, King, " +
                "but it needs a free AI inference engine " +
                "to generate an intelligent answer.",
            brain: "CONNECTED",
            promptBuilder: true,
            inferenceEngine: false,
            paidAPI: false,
            mode: result.mode,
            language: result.language
        });

    } catch (error) {
        console.error("TOMMY BRAIN ERROR:", error.message);
        console.error(error.stack);

        return res.status(500).json({
            success: false,
            reply: "Tommy's brain encountered an internal error.",
            error: error.message
        });
    }
}

app.post("/chat", handleChat);
app.post("/api/chat", handleChat);

// ==========================================
// CLEAR MEMORY
// ==========================================

app.post("/api/memory/clear", (req, res) => {
    try {
        const userId =
            String(req.body.userId ||
            req.body.conversationId ||
            "default");

        const result = TommyBrain.clearMemory(userId);

        conversations.delete(userId);

        res.json({
            success: true,
            message: result.message ||
                "Memory cleared successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ==========================================
// SERVER
// ==========================================

app.listen(PORT, () => {
    console.log("==================================");
    console.log("TOMMY SHELBY AI V55");
    console.log("Server:", PORT);
    console.log("Brain: brain.js");
    console.log("Memory: memory.js");
    console.log("OpenAI: DISABLED");
    console.log("Paid API: DISABLED");
    console.log("==================================");
});
            
