
"use strict";

require("dotenv").config();

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");

const TommyBrain = require("./brain");

const app = express();

const PORT = process.env.PORT || 3000;
const AI_MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const API_KEY = process.env.OPENAI_API_KEY || "";

const openai = API_KEY
    ? new OpenAI({ apiKey: API_KEY })
    : null;

// ==========================================
// TOMMY SHELBY AI V55 SERVER
// ==========================================

app.disable("x-powered-by");

app.use(
    helmet({
        contentSecurityPolicy: false
    })
);

app.use(cors({
    origin: process.env.ALLOWED_ORIGIN || true
}));

app.use(express.json({
    limit: "20kb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "20kb"
}));

// ==========================================
// RATE LIMITING
// ==========================================

const chatLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: "Too many messages. Wait a moment, then try again."
    }
});

app.use("/chat", chatLimiter);
app.use("/api/chat", chatLimiter);

// ==========================================
// CONVERSATION HISTORY
// ==========================================

const conversations = new Map();

const MAX_HISTORY = 20;

function getHistory(userId) {
    if (!conversations.has(userId)) {
        conversations.set(userId, []);
    }

    return conversations.get(userId);
}

function saveHistory(userId, userMessage, assistantReply) {
    const history = getHistory(userId);

    history.push({
        role: "user",
        content: userMessage
    });

    history.push({
        role: "assistant",
        content: assistantReply
    });

    while (history.length > MAX_HISTORY) {
        history.shift();
    }

    return history;
}

// ==========================================
// SERVER STATUS
// ==========================================

function getStatus() {
    return {
        name: "Tommy Shelby AI",
        version: "55.0.0",
        status: "online",
        brain: TommyBrain ? "loaded" : "error",
        ai: openai ? "connected" : "not_configured"
    };
}

// ==========================================
// HOME PAGE
// ==========================================

app.use(
    express.static(path.join(__dirname, "public"))
);

app.get("/", (req, res) => {
    const indexPath = path.join(
        __dirname,
        "public",
        "index.html"
    );

    res.sendFile(indexPath, (err) => {
        if (err && !res.headersSent) {
            res.status(404).send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport"
                    content="width=device-width, initial-scale=1">
                    <title>Tommy Shelby AI</title>
                </head>
                <body style="
                    background:#111;
                    color:white;
                    font-family:Arial;
                    text-align:center;
                    padding:40px;">
                    <h1 style="color:#c9a15b">
                        Tommy Shelby AI V55
                    </h1>
                    <p>Server is online.</p>
                    <p>Chat interface is missing.</p>
                    <p>Create public/index.html to activate the chat.</p>
                </body>
                </html>
            `);
        }
    });
});

// ==========================================
// HEALTH ROUTES
// ==========================================

app.get("/health", (req, res) => {
    res.json(getStatus());
});

app.get("/api/health", (req, res) => {
    res.json(getStatus());
});

// ==========================================
// BRAIN STATUS
// ==========================================

app.get("/brain", (req, res) => {
    try {
        if (typeof TommyBrain.status === "function") {
            return res.json(
                TommyBrain.status()
            );
        }

        return res.json({
            name: "Tommy Shelby AI Brain",
            version: "55.0.0",
            status: "loaded"
        });

    } catch (error) {
        console.error("Brain status error:", error.message);

        res.status(500).json({
            error: "Brain status unavailable"
        });
    }
});

// ==========================================
// CHAT ENGINE
// ==========================================

async function generateReply(userId, message) {
    const history = getHistory(userId);

    // Build messages using Tommy's brain
    let brainData = null;

    if (typeof TommyBrain.buildMessages === "function") {
        brainData = TommyBrain.buildMessages({
            userId,
            message,
            history
        });
    }

    // Memory commands or direct brain response
    if (
        brainData &&
        typeof brainData.reply === "string" &&
        brainData.reply.trim()
    ) {
        return brainData.reply;
    }

    // Connected AI intelligence
    if (openai) {
        let messages = [];

        if (
            brainData &&
            Array.isArray(brainData.messages)
        ) {
            messages = brainData.messages;
        } else {
            messages = [
                {
                    role: "system",
                    content: "You are Tommy Shelby AI. Respond intelligently, clearly, and naturally."
                },
                ...history,
                {
                    role: "user",
                    content: message
                }
            ];
        }

        const completion = await openai.chat.completions.create({
            model: AI_MODEL,
            messages,
            temperature: 0.8,
            max_tokens: 1500
        });

        const reply =
            completion.choices[0]?.message?.content;

        if (!reply) {
            throw new Error("AI returned an empty response");
        }

        saveHistory(userId, message, reply);

        return reply;
    }

    // Local brain fallback
    if (typeof TommyBrain.getReply === "function") {
        const reply = await TommyBrain.getReply({
            userId,
            message,
            history
        });

        if (typeof reply === "string" && reply.trim()) {
            saveHistory(userId, message, reply);

            return reply;
        }

        if (reply && typeof reply.reply === "string") {
            saveHistory(userId, message, reply.reply);

            return reply.reply;
        }
    }

    return "Tommy Shelby AI is online, but its AI engine is not configured. Add your OPENAI_API_KEY in Render Environment Variables.";
}

// ==========================================
// CHAT ENDPOINT
// ==========================================

async function chatHandler(req, res) {
    try {
        const message =
            typeof req.body.message === "string"
                ? req.body.message.trim()
                : "";

        const userId =
            typeof req.body.userId === "string"
                ? req.body.userId.trim().slice(0, 100)
                : "default-user";

        if (!message) {
            return res.status(400).json({
                error: "Message cannot be empty"
            });
        }

        if (message.length > 12000) {
            return res.status(413).json({
                error: "Message is too long"
            });
        }

        if (
            typeof TommyBrain.validateMessage === "function"
        ) {
            const validation =
                TommyBrain.validateMessage(message);

            if (validation === false) {
                return res.status(400).json({
                    error: "Message rejected by brain validation"
                });
            }
        }

        const reply = await generateReply(
            userId,
            message
        );

        return res.json({
            success: true,
            name: "Tommy Shelby AI",
            version: "55.0.0",
            reply
        });

    } catch (error) {
        console.error("========== TOMMY AI ERROR ==========");
        console.error("Message:", error.message);
        console.error("Status:", error.status);
        console.error("====================================");

        return res.status(500).json({
            success: false,
            error: "Tommy encountered a server error. Please try again."
        });
    }
}

app.post("/chat", chatHandler);
app.post("/api/chat", chatHandler);

// ==========================================
// CLEAR CONVERSATION HISTORY
// ==========================================

app.post("/api/memory/clear", (req, res) => {
    try {
        const userId =
            typeof req.body.userId === "string"
                ? req.body.userId.trim().slice(0, 100)
                : "default-user";

        conversations.delete(userId);

        if (
            typeof TommyBrain.clearMemory === "function"
        ) {
            TommyBrain.clearMemory(userId);
        }

        return res.json({
            success: true,
            message: "Conversation cleared."
        });

    } catch (error) {
        console.error("Memory clear error:", error.message);

        return res.status(500).json({
            error: "Could not clear conversation."
        });
    }
});

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        error: "Route not found",
        path: req.path
    });
});

// ==========================================
// SERVER START
// ==========================================

app.listen(PORT, "0.0.0.0", () => {
    console.log("====================================");
    console.log(" TOMMY SHELBY AI V55");
    console.log("====================================");
    console.log("Server:", "ONLINE");
    console.log("Port:", PORT);
    console.log("Brain:", "LOADED");
    console.log("AI:", openai ? "CONNECTED" : "NOT CONFIGURED");
    console.log("Website:", "/");
    console.log("Chat:", "/chat");
    console.log("Health:", "/health");
    console.log("====================================");
});
    
