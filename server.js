
"use strict";

// ============================================================
// TOMMY SHELBY AI SERVER V57
// CONNECTED TO BRAIN V57 + GROQ AI
// Express API + Chat + Memory + Security + Error Handling
// ============================================================

const express = require("express");
const path = require("path");
const crypto = require("crypto");

const TommyBrain = require("./brain");

const app = express();

// ======================== SERVER SETTINGS ===================

const VERSION = "57.0.0";

const PORT = Number(process.env.PORT) || 3000;

const HOST = "0.0.0.0";

const MAX_BODY_SIZE = "32kb";

const MAX_REQUESTS = 60;

const RATE_WINDOW = 60 * 1000;

const PUBLIC_DIR = path.join(__dirname, "public");

// ======================== MIDDLEWARE =========================

app.disable("x-powered-by");

app.use(express.json({
    limit: MAX_BODY_SIZE
}));

app.use(express.urlencoded({
    extended: false,
    limit: MAX_BODY_SIZE
}));

// ======================== SECURITY HEADERS ==================

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");

    next();
});

// ======================== RATE LIMITING =====================

const requestCounts = new Map();

app.use((req, res, next) => {
    const ip =
        req.ip ||
        req.socket.remoteAddress ||
        "unknown";

    const now = Date.now();

    let record = requestCounts.get(ip);

    if (!record || now - record.start > RATE_WINDOW) {
        record = {
            start: now,
            count: 0
        };
    }

    record.count++;

    requestCounts.set(ip, record);

    if (record.count > MAX_REQUESTS) {
        return res.status(429).json({
            success: false,
            error: "Too many requests. Please wait."
        });
    }

    next();
});

// ======================== BRAIN STATUS ======================

function brainStatus() {
    if (typeof TommyBrain.getStatus === "function") {
        return TommyBrain.getStatus();
    }

    return {
        version: "57.0.0",
        connected: Boolean(process.env.GROQ_API_KEY)
    };
}

// ======================== USER ID ===========================

function getUserId(req) {
    let userId =
        req.body?.userId ||
        req.body?.user_id ||
        req.headers["x-user-id"];

    if (typeof userId !== "string") {
        userId = "default";
    }

    userId = userId.trim();

    if (!userId) {
        userId = "default";
    }

    // Prevent excessively long IDs

    if (userId.length > 128) {
        userId = userId.slice(0, 128);
    }

    return userId;
}

// ======================== HEALTH CHECK ======================

app.get("/health", (req, res) => {
    res.json({
        success: true,
        server: "Tommy Shelby AI",
        version: VERSION,
        status: "online",
        brain: brainStatus(),
        timestamp: new Date().toISOString()
    });
});

// ======================== ROOT ==============================

app.get("/", (req, res) => {
    const indexFile = path.join(PUBLIC_DIR, "index.html");

    res.sendFile(indexFile, (err) => {
        if (err && !res.headersSent) {
            res.status(200).send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Tommy Shelby AI V57</title>
                    <meta name="viewport"
                    content="width=device-width, initial-scale=1">
                </head>
                <body>
                    <h1>Tommy Shelby AI V57</h1>
                    <p>Server is online.</p>
                    <p>AI Brain: ${brainStatus().connected
                        ? "Configured"
                        : "Missing API Key"}</p>
                    <a href="/health">Check Server Health</a>
                </body>
                </html>
            `);
        }
    });
});

// ======================== PUBLIC FILES ======================

app.use(express.static(PUBLIC_DIR));

// ======================== CHAT ENGINE =======================

async function handleChat(req, res) {
    try {
        const message =
            req.body?.message ||
            req.body?.prompt ||
            req.body?.text;

        const userId = getUserId(req);

        // Validate message

        if (typeof message !== "string") {
            return res.status(400).json({
                success: false,
                error: "Message must be a string."
            });
        }

        const validation =
            TommyBrain.validateMessage(message);

        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                error: validation.error
            });
        }

        // Check AI configuration

        const status = brainStatus();

        if (status.connected === false) {
            return res.status(503).json({
                success: false,
                error: "AI engine is not configured.",
                version: VERSION
            });
        }

        // Generate actual AI response

        const reply = await TommyBrain.getReply(
            validation.message,
            userId
        );

        if (typeof reply !== "string" || !reply.trim()) {
            throw new Error("Brain returned an empty response.");
        }

        // Return response to application

        return res.status(200).json({
            success: true,
            reply: reply,
            response: reply,
            userId: userId,
            version: VERSION
        });

    } catch (error) {
        console.error("========== TOMMY SERVER V57 ERROR ==========");
        console.error("Message:", error.message);
        console.error("============================================");

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                error: "Tommy encountered a server error.",
                version: VERSION
            });
        }
    }
}

// ======================== CHAT ROUTES =======================

app.post("/chat", handleChat);

app.post("/api/chat", handleChat);

app.post("/message", handleChat);

// ======================== MEMORY ============================

app.get("/memory", (req, res) => {
    try {
        const userId =
            String(req.query.userId || "default");

        if (typeof TommyBrain.getMemory !== "function") {
            return res.status(501).json({
                success: false,
                error: "Memory is unavailable."
            });
        }

        return res.json({
            success: true,
            memory: TommyBrain.getMemory(userId)
        });

    } catch (error) {
        console.error("Memory error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to read memory."
        });
    }
});

// ======================== CLEAR MEMORY =======================

app.post("/clear-memory", (req, res) => {
    try {
        const userId = getUserId(req);

        TommyBrain.clearMemory(userId);

        return res.json({
            success: true,
            reply: "Memory cleared.",
            version: VERSION
        });

    } catch (error) {
        console.error("Clear memory error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to clear memory."
        });
    }
});

// ======================== SAVE MEMORY ========================

app.post("/remember", (req, res) => {
    try {
        const userId = getUserId(req);

        const fact = req.body?.fact;

        if (typeof fact !== "string" || !fact.trim()) {
            return res.status(400).json({
                success: false,
                error: "Provide a memory fact."
            });
        }

        if (typeof TommyBrain.addMemory !== "function") {
            return res.status(501).json({
                success: false,
                error: "Memory saving is unavailable."
            });
        }

        TommyBrain.addMemory(userId, fact);

        return res.json({
            success: true,
            reply: "Memory saved.",
            version: VERSION
        });

    } catch (error) {
        console.error("Save memory error:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to save memory."
        });
    }
});

// ======================== BRAIN INFO ========================

app.get("/brain", (req, res) => {
    res.json({
        success: true,
        brain: brainStatus(),
        serverVersion: VERSION
    });
});

// ======================== 404 ================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Route not found.",
        path: req.path
    });
});

// ======================== ERROR HANDLER =====================

app.use((error, req, res, next) => {
    console.error("SERVER ERROR:", error.message);

    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            error: "Invalid JSON request."
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            error: "Request body is too large."
        });
    }

    return res.status(500).json({
        success: false,
        error: "Internal server error."
    });
});

// ======================== START SERVER =======================

const server = app.listen(PORT, HOST, () => {
    console.log("============================================");
    console.log(" TOMMY SHELBY AI SERVER V57");
    console.log("============================================");
    console.log("Port:", PORT);
    console.log("Host:", HOST);
    console.log("Brain:", VERSION);
    console.log("Model:", brainStatus().model || "Configured");
    console.log("Groq:", brainStatus().connected
        ? "CONNECTED"
        : "MISSING API KEY");
    console.log("Chat endpoint: /chat");
    console.log("Health endpoint: /health");
    console.log("============================================");
});

// ======================== GRACEFUL SHUTDOWN =================

function shutdown() {
    console.log("Tommy AI server shutting down...");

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

// ======================== EXPORT =============================

module.exports = app;
        
