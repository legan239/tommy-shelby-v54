
"use strict";

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");

const TommyBrain = require("./brain");

const app = express();

const PORT = process.env.PORT || 3000;
const MODEL = process.env.AI_MODEL || "gpt-4.1-mini";
const API_KEY = process.env.OPENAI_API_KEY;

// ===============================
// STARTUP VALIDATION
// ===============================

if (!API_KEY) {
    console.error("FATAL: OPENAI_API_KEY is missing.");
    process.exit(1);
}

if (
    !TommyBrain ||
    typeof TommyBrain.validateMessage !== "function" ||
    typeof TommyBrain.buildMessages !== "function"
) {
    console.error("FATAL: brain.js exports are incompatible.");
    process.exit(1);
}

const openai = new OpenAI({
    apiKey: API_KEY
});

// ===============================
// SECURITY & MIDDLEWARE
// ===============================

app.disable("x-powered-by");

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

app.use(cors());

app.use(express.json({
    limit: "100kb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "100kb"
}));

app.use(rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: "Too many requests. Please wait a minute."
    }
}));

// ===============================
// HOME / HEALTH CHECK
// ===============================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        assistant: "Tommy Shelby AI V54",
        status: "ONLINE",
        brain: "CONNECTED",
        model: MODEL,
        message: "Tommy Shelby AI server is running."
    });
});

app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "healthy",
        assistant: "Tommy Shelby AI V54",
        uptime: Math.floor(process.uptime())
    });
});

// ===============================
// BRAIN STATUS
// ===============================

app.get("/brain", (req, res) => {
    res.status(200).json({
        success: true,
        assistant: "Tommy Shelby AI V54",
        brain: "CONNECTED",
        memory: "AVAILABLE",
        reasoning: "POWERED BY ONLINE AI MODEL",
        model: MODEL,
        status: "RUNNING"
    });
});

// ===============================
// CHAT ENDPOINT
// ===============================

app.post("/chat", async (req, res) => {
    try {
        const message = req.body.message;

        const userId = String(
            req.body.userId || "default"
        ).slice(0, 100);

        const history = Array.isArray(req.body.history)
            ? req.body.history
            : [];

        // ---------------------------
        // Validate message
        // ---------------------------

        if (
            typeof message !== "string" ||
            message.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                error: "Please provide a message."
            });
        }

        if (message.length > 10000) {
            return res.status(400).json({
                success: false,
                error: "Message is too long. Maximum is 10000 characters."
            });
        }

        const validation = TommyBrain.validateMessage(message);

        if (
            validation === false ||
            (validation && typeof validation === "object" &&
                validation.valid === false)
        ) {
            return res.status(400).json({
                success: false,
                error:
                    (validation && validation.message) ||
                    "Message validation failed."
            });
        }

        // ---------------------------
        // Validate conversation history
        // ---------------------------

        const safeHistory = history
            .filter(item =>
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
            )
            .slice(-20)
            .map(item => ({
                role: item.role,
                content: item.content.slice(0, 4000)
            }));

        // ---------------------------
        // Build Tommy's brain context
        // ---------------------------

        const brain = TommyBrain.buildMessages({
            userId,
            message: message.trim(),
            history: safeHistory
        });

        if (
            !brain ||
            !Array.isArray(brain.messages) ||
            brain.messages.length === 0
        ) {
            throw new Error(
                "TommyBrain did not return valid AI messages."
            );
        }

        // ---------------------------
        // Call AI model
        // ---------------------------

        const completion = await openai.chat.completions.create({
            model: MODEL,
            messages: brain.messages,
            temperature: 0.7,
            max_tokens: 2000
        });

        const reply =
            completion.choices &&
            completion.choices[0] &&
            completion.choices[0].message &&
            completion.choices[0].message.content;

        if (!reply) {
            throw new Error("AI returned an empty response.");
        }

        // ---------------------------
        // Return Tommy's response
        // ---------------------------

        return res.status(200).json({
            success: true,
            assistant: "Tommy Shelby AI V54",
            reply: reply.trim(),
            model: MODEL,
            mode: brain.mode || "general",
            brain: "ACTIVE"
        });

    } catch (error) {
        console.error("========== TOMMY AI ERROR ==========");
        console.error("Message:", error.message);
        console.error("Status:", error.status || "Unknown");
        console.error("Code:", error.code || "Unknown");
        console.error("====================================");

        if (error.status === 401) {
            return res.status(500).json({
                success: false,
                error: "AI API key is invalid. Check OPENAI_API_KEY in Render."
            });
        }

        if (error.status === 429) {
            return res.status(503).json({
                success: false,
                error: "AI provider rate limit or quota reached. Check your API account."
            });
        }

        return res.status(500).json({
            success: false,
            error: "Tommy AI encountered a server error."
        });
    }
});

// ===============================
// UNKNOWN ROUTES
// ===============================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Route not found.",
        availableRoutes: [
            "/",
            "/health",
            "/brain",
            "/chat"
        ]
    });
});

// ===============================
// GLOBAL ERROR HANDLER
// ===============================

app.use((error, req, res, next) => {
    console.error("========== SERVER ERROR ==========");
    console.error(error.message);
    console.error("=================================");

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).json({
        success: false,
        error: "Internal server error."
    });
});

// ===============================
// START SERVER
// ===============================

app.listen(PORT, "0.0.0.0", () => {
    console.log("");
    console.log("======================================");
    console.log("       TOMMY SHELBY AI V54");
    console.log("======================================");
    console.log("Status: ONLINE");
    console.log("Port:", PORT);
    console.log("Model:", MODEL);
    console.log("Brain: CONNECTED");
    console.log("Memory module: LOADED");
    console.log("AI provider: READY");
    console.log("======================================");
    console.log("");
});

// ===============================
// PROCESS ERROR HANDLING
// ===============================

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error.message);
    process.exit(1);
});
                  
