
"use strict";

// ======================================================
// TOMMY SHELBY AI - SERVER V57
// Express Server | Render | Groq AI | Brain Integration
// ======================================================

require("dotenv").config();

const express = require("express");
const path = require("path");
const crypto = require("crypto");

const TommyBrain = require("./brain");

const app = express();

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";
const VERSION = "57.0.0";

// ======================================================
// SECURITY SETTINGS
// ======================================================

app.disable("x-powered-by");

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
});

// ======================================================
// REQUEST PARSING
// ======================================================

app.use(express.json({
    limit: "32kb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "32kb"
}));

// ======================================================
// BASIC RATE LIMITING
// ======================================================

const requestLimits = new Map();

const RATE_LIMIT = 60;
const RATE_WINDOW = 60 * 1000;

app.use((req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();

    let entry = requestLimits.get(ip);

    if (!entry || now - entry.start > RATE_WINDOW) {
        entry = {
            start: now,
            count: 0
        };

        requestLimits.set(ip, entry);
    }

    entry.count++;

    if (entry.count > RATE_LIMIT) {
        return res.status(429).json({
            success: false,
            error: "Too many requests. Please wait a moment."
        });
    }

    next();
});

// ======================================================
// STATIC WEBSITE
// ======================================================

const PUBLIC_DIR = path.join(__dirname, "public");

app.use(express.static(PUBLIC_DIR));

app.get("/", (req, res) => {
    res.sendFile(
        path.join(PUBLIC_DIR, "index.html"),
        (error) => {
            if (error && !res.headersSent) {
                res.status(200).send(`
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
                        color:#c49a48;
                        font-family:Arial;
                        text-align:center;
                        padding:50px;
                    ">
                        <h1>TOMMY SHELBY AI</h1>
                        <p>Version ${VERSION}</p>
                        <p>Server is running.</p>
                        <p>Upload your public/index.html to enable chat.</p>
                    </body>
                    </html>
                `);
            }
        }
    );
});

// ======================================================
// USER ID
// ======================================================

function getUserId(req) {
    let userId =
        req.body?.userId ||
        req.body?.user_id ||
        req.headers["x-user-id"];

    if (typeof userId !== "string") {
        userId = "";
    }

    userId = userId.trim();

    if (!userId || userId.length > 100) {
        userId = crypto.randomUUID();
    }

    return userId;
}

// ======================================================
// BRAIN STATUS
// ======================================================

function getBrainStatus() {
    try {
        if (typeof TommyBrain.getStatus === "function") {
            return TommyBrain.getStatus();
        }

        if (typeof TommyBrain.status === "function") {
            return TommyBrain.status();
        }

        return {
            connected: Boolean(process.env.GROQ_API_KEY),
            version: VERSION
        };
    } catch (error) {
        return {
            connected: false,
            error: error.message
        };
    }
}

// ======================================================
// HEALTH CHECK
// ======================================================

app.get("/health", (req, res) => {
    res.json({
        success: true,
        status: "online",
        service: "Tommy Shelby AI",
        version: VERSION,
        brain: getBrainStatus(),
        timestamp: new Date().toISOString()
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "online",
        version: VERSION,
        brain: getBrainStatus()
    });
});

// ======================================================
// BRAIN INFORMATION
// ======================================================

app.get("/brain", (req, res) => {
    res.json({
        success: true,
        name: "Tommy Shelby AI",
        version: VERSION,
        engine: "Groq AI",
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        brain: getBrainStatus()
    });
});

app.get("/api/brain", (req, res) => {
    res.json({
        success: true,
        version: VERSION,
        brain: getBrainStatus()
    });
});

// ======================================================
// CHAT HANDLER
// ======================================================

async function chatHandler(req, res) {
    try {
        const message =
            req.body?.message ||
            req.body?.prompt ||
            req.body?.text;

        const userId = getUserId(req);

        // Validate input

        if (typeof message !== "string") {
            return res.status(400).json({
                success: false,
                error: "Please send a text message."
            });
        }

        const cleanMessage = message.trim();

        if (!cleanMessage) {
            return res.status(400).json({
                success: false,
                error: "Message cannot be empty."
            });
        }

        if (cleanMessage.length > 12000) {
            return res.status(413).json({
                success: false,
                error: "Message is too long. Maximum 12000 characters."
            });
        }

        // Validate using brain.js

        if (typeof TommyBrain.validateMessage === "function") {
            const validation =
                TommyBrain.validateMessage(cleanMessage);

            if (validation === false) {
                return res.status(400).json({
                    success: false,
                    error: "Message rejected by brain validation."
                });
            }

            if (validation && validation.valid === false) {
                return res.status(400).json({
                    success: false,
                    error: validation.error ||
                        "Invalid message."
                });
            }
        }

        // AI brain must be available

        const status = getBrainStatus();

        if (status && status.connected === false) {
            return res.status(503).json({
                success: false,
                error: "AI brain is not connected.",
                brain: status
            });
        }

        // Execute AI reasoning through brain.js

        if (typeof TommyBrain.getReply !== "function") {
            throw new Error(
                "brain.js is missing the getReply() function."
            );
        }

        const reply = await TommyBrain.getReply(
            cleanMessage,
            userId
        );

        if (!reply || typeof reply !== "string") {
            throw new Error(
                "AI brain returned an empty or invalid response."
            );
        }

        // Return response to frontend

        return res.json({
            success: true,
            reply: reply,
            response: reply,
            message: reply,
            userId: userId,
            version: VERSION
        });

    } catch (error) {
        console.error("========== TOMMY BRAIN V57 ERROR ==========");
        console.error("Message:", error.message);
        console.error("Status:", error.status || "unknown");
        console.error("Code:", error.code || "unknown");
        console.error("==========================================");

        return res.status(500).json({
            success: false,
            error: "AI processing error occurred. Please try again.",
            version: VERSION
        });
    }
}

// ======================================================
// CHAT ROUTES
// ======================================================

app.post("/chat", chatHandler);

app.post("/api/chat", chatHandler);

app.post("/message", chatHandler);

app.post("/api/message", chatHandler);

// ======================================================
// MEMORY ROUTES
// ======================================================

app.get("/memory", (req, res) => {
    try {
        const userId =
            req.query.userId ||
            req.query.user_id ||
            "default";

        let memory = null;

        if (typeof TommyBrain.getMemory === "function") {
            memory = TommyBrain.getMemory(userId);
        }

        return res.json({
            success: true,
            userId: userId,
            memory: memory || {}
        });

    } catch (error) {
        console.error("Memory error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to retrieve memory."
        });
    }
});

// Clear memory

app.post("/clear-memory", (req, res) => {
    try {
        const userId = getUserId(req);

        if (typeof TommyBrain.clearMemory !== "function") {
            return res.status(501).json({
                success: false,
                error: "Memory clearing is not supported by brain.js."
            });
        }

        TommyBrain.clearMemory(userId);

        return res.json({
            success: true,
            message: "Memory cleared.",
            userId: userId
        });

    } catch (error) {
        console.error("Clear memory error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to clear memory."
        });
    }
});

app.post("/api/memory/clear", (req, res) => {
    req.url = "/clear-memory";
    return app.handle(req, res);
});

// Remember a fact

app.post("/remember", (req, res) => {
    try {
        const userId = getUserId(req);

        const fact =
            req.body?.fact ||
            req.body?.memory ||
            req.body?.text;

        if (typeof fact !== "string" || !fact.trim()) {
            return res.status(400).json({
                success: false,
                error: "Please provide a memory."
            });
        }

        if (fact.length > 2000) {
            return res.status(413).json({
                success: false,
                error: "Memory is too long."
            });
        }

        if (typeof TommyBrain.addMemory !== "function") {
            return res.status(501).json({
                success: false,
                error: "Memory storage is not supported by brain.js."
            });
        }

        TommyBrain.addMemory(userId, fact.trim());

        return res.json({
            success: true,
            message: "Memory saved.",
            userId: userId
        });

    } catch (error) {
        console.error("Remember error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to save memory."
        });
    }
});

// ======================================================
// 404 HANDLER
// ======================================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Endpoint not found.",
        path: req.path
    });
});

// ======================================================
// GLOBAL ERROR HANDLER
// ======================================================

app.use((error, req, res, next) => {
    console.error("========== SERVER ERROR ==========");
    console.error(error.message);
    console.error("=================================");

    if (res.headersSent) {
        return next(error);
    }

    res.status(error.status || 500).json({
        success: false,
        error: "Internal server error."
    });
});

// ======================================================
// START SERVER
// ======================================================

const server = app.listen(PORT, HOST, () => {
    console.log("======================================");
    console.log("      TOMMY SHELBY AI SERVER");
    console.log("======================================");
    console.log("Version:", VERSION);
    console.log("Status: ONLINE");
    console.log("Host:", HOST);
    console.log("Port:", PORT);
    console.log("Model:", process.env.GROQ_MODEL || "openai/gpt-oss-120b");
    console.log("Groq API Key:", process.env.GROQ_API_KEY ? "SET" : "MISSING");
    console.log("======================================");
});

// ======================================================
// GRACEFUL SHUTDOWN
// ======================================================

function shutdown() {
    console.log("Tommy Shelby AI shutting down...");

    server.close(() => {
        console.log("Server stopped.");
        process.exit(0);
    });

    setTimeout(() => {
        process.exit(1);
    }, 10000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// ======================================================
// EXPORT
// ======================================================

module.exports = app;
            
