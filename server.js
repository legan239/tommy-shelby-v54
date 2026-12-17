
"use strict";

// ==========================================
// TOMMY SHELBY AI V55 COMPATIBLE SERVER
// ==========================================

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");
const path = require("path");
const fs = require("fs");

const TommyBrain = require("./brain");

const app = express();

const PORT = process.env.PORT || 3000;
const VERSION = "55.0.0";
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

// ==========================================
// OPENAI CONFIGURATION
// ==========================================

let openai = null;

if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    });
}

// ==========================================
// BRAIN VALIDATION
// ==========================================

if (!TommyBrain) {
    throw new Error("Tommy brain failed to load.");
}

const requiredFunctions = [
    "validateMessage",
    "processMemoryCommand",
    "buildMessages",
    "clearMemory",
    "getReply",
    "think"
];

for (const fn of requiredFunctions) {
    if (typeof TommyBrain[fn] !== "function") {
        throw new Error(
            "Missing brain function: " + fn
        );
    }
}

console.log("Tommy brain loaded successfully.");

// ==========================================
// SECURITY
// ==========================================

app.disable("x-powered-by");

app.use(helmet({
    contentSecurityPolicy: false
}));

app.use(cors({
    origin: process.env.ALLOWED_ORIGIN || "*"
}));

app.use(express.json({
    limit: "100kb"
}));

app.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false
}));

// ==========================================
// HEALTH
// ==========================================

app.get("/", (req, res) => {
    res.json({
        name: "Tommy Shelby AI",
        version: VERSION,
        status: "online",
        brain: "loaded",
        ai: openai ? "connected" : "local mode"
    });
});

app.get("/health", (req, res) => {
    res.json({
        ok: true,
        version: VERSION,
        brainLoaded: true,
        aiConfigured: Boolean(openai),
        model: MODEL
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        ok: true,
        version: VERSION,
        brainLoaded: true,
        aiConfigured: Boolean(openai),
        model: MODEL
    });
});

app.get("/brain", (req, res) => {
    res.json({
        name: "Tommy Shelby AI",
        version: VERSION,
        status: "loaded",
        functions: requiredFunctions
    });
});

// ==========================================
// CHAT ROUTES
// ==========================================

app.post(["/chat", "/api/chat"], async (req, res) => {
    try {
        const userId = String(
            req.body.userId || "default"
        );

        const message = req.body.message;

        // -------------------------------
        // INPUT CHECK
        // -------------------------------

        if (typeof message !== "string") {
            return res.status(400).json({
                success: false,
                error: "Message must be a string."
            });
        }

        const cleanMessage = message.trim();

        if (!cleanMessage) {
            return res.status(400).json({
                success: false,
                error: "Please send a message, King."
            });
        }

        if (cleanMessage.length > 2000) {
            return res.status(400).json({
                success: false,
                error: "Message too long. Maximum 2000 characters."
            });
        }

        // -------------------------------
        // BRAIN VALIDATION
        // -------------------------------

        const validation =
            TommyBrain.validateMessage(cleanMessage);

        if (
            !validation ||
            validation.valid !== true
        ) {
            return res.status(400).json({
                success: false,
                error: validation?.error ||
                    "Invalid message."
            });
        }

        // -------------------------------
        // MEMORY COMMANDS
        // -------------------------------

        const memoryResult =
            TommyBrain.processMemoryCommand(
                userId,
                cleanMessage
            );

        if (
            memoryResult &&
            memoryResult.handled === true
        ) {
            return res.json({
                success: true,
                version: VERSION,
                reply: memoryResult.reply,
                mode: "memory",
                brain: "TommyBrain"
            });
        }

        // -------------------------------
        // HISTORY
        // -------------------------------

        let history = Array.isArray(req.body.history)
            ? req.body.history.slice(-10)
            : [];

        history = history.filter(item => {
            return (
                item &&
                typeof item.content === "string" &&
                ["user", "assistant"].includes(item.role)
            );
        });

        // -------------------------------
        // BUILD BRAIN MESSAGES
        // -------------------------------

        const brainResult =
            TommyBrain.buildMessages({
                userId: userId,
                message: cleanMessage,
                history: history
            });

        if (
            !brainResult ||
            !Array.isArray(brainResult.messages)
        ) {
            throw new Error(
                "Brain failed to generate AI messages."
            );
        }

        // -------------------------------
        // LOCAL MODE
        // -------------------------------

        if (!openai) {
            const localReply =
                brainResult.reply ||
                await TommyBrain.getReply({
                    userId: userId,
                    userMessage: cleanMessage
                });

            return res.json({
                success: true,
                version: VERSION,
                reply: localReply,
                mode: "local",
                brain: "TommyBrain"
            });
        }

        // -------------------------------
        // ONLINE AI MODE
        // -------------------------------

        const completion =
            await openai.chat.completions.create({
                model: MODEL,
                messages: brainResult.messages,
                temperature: 0.8,
                max_tokens: 2000
            });

        const aiReply =
            completion.choices?.[0]?.message?.content;

        if (!aiReply) {
            throw new Error(
                "OpenAI returned an empty reply."
            );
        }

        // -------------------------------
        // RESPONSE
        // -------------------------------

        return res.json({
            success: true,
            version: VERSION,
            reply: aiReply.trim(),
            mode: "online",
            brain: "TommyBrain",
            model: MODEL
        });

    } catch (error) {
        console.error("========== TOMMY ERROR ==========");
        console.error(error.message);
        console.error(error.status || "");
        console.error(error.code || "");
        console.error("================================");

        return res.status(500).json({
            success: false,
            error: "Tommy encountered an error.",
            details:
                process.env.NODE_ENV === "development"
                    ? error.message
                    : undefined
        });
    }
});

// ==========================================
// CLEAR MEMORY
// ==========================================

app.post("/api/memory/clear", (req, res) => {
    try {
        const userId = String(
            req.body.userId || "default"
        );

        const result =
            TommyBrain.clearMemory(userId);

        return res.json({
            success: true,
            reply: result.message
        });

    } catch (error) {
        console.error("Memory error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Could not clear memory."
        });
    }
});

// ==========================================
// STATIC WEBSITE
// ==========================================

const publicPath = path.join(__dirname, "public");

if (fs.existsSync(publicPath)) {
    app.use(express.static(publicPath));

    app.get("*", (req, res) => {
        res.sendFile(
            path.join(publicPath, "index.html")
        );
    });
}

// ==========================================
// SERVER START
// ==========================================

const server = app.listen(PORT, "0.0.0.0", () => {
    console.log("==================================");
    console.log(" TOMMY SHELBY AI V55");
    console.log("==================================");
    console.log("Status: ONLINE");
    console.log("Port:", PORT);
    console.log("Brain: LOADED");
    console.log(
        "AI:",
        openai ? "ONLINE" : "LOCAL MODE"
    );
    console.log("Model:", MODEL);
    console.log("==================================");
});

server.on("error", (error) => {
    console.error(
        "Server startup error:",
        error.message
    );
});

module.exports = app;
