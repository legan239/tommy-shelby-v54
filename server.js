
"use strict";

// =====================================================
// TOMMY SHELBY AI V54 - FULL SERVER
// =====================================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");

const TommyBrain = require("./brain");

const app = express();

// =====================================================
// CONFIGURATION
// =====================================================

const PORT = process.env.PORT || 3000;

const API_KEY = process.env.OPENAI_API_KEY;

const MODEL = process.env.AI_MODEL || "gpt-4.1-mini";

if (!API_KEY) {
    console.error("FATAL: OPENAI_API_KEY is missing.");
    process.exit(1);
}

// =====================================================
// OPENAI CONNECTION
// =====================================================

const openai = new OpenAI({
    apiKey: API_KEY,
    timeout: 60000,
    maxRetries: 2
});

// =====================================================
// SECURITY
// =====================================================

app.disable("x-powered-by");

app.use(helmet());

app.use(cors());

app.use(express.json({
    limit: "1mb"
}));

app.use(rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: "Too many requests. Please slow down."
    }
}));

// =====================================================
// ROOT STATUS
// =====================================================

app.get("/", (req, res) => {

    res.json({
        success: true,
        assistant: "Tommy Shelby AI V54",
        status: "ONLINE",
        brain: TommyBrain.getBrainStatus(),
        model: MODEL
    });

});

// =====================================================
// CHAT ENDPOINT
// =====================================================

app.post("/chat", async (req, res) => {

    try {

        const {
            message,
            history,
            userId
        } = req.body;

        // =============================================
        // INPUT VALIDATION
        // =============================================

        const validation = TommyBrain.validateMessage(
            message
        );

        if (!validation.valid) {

            return res.status(400).json({
                success: false,
                error: validation.error
            });

        }

        // =============================================
        // BRAIN INITIALIZATION
        // =============================================

        const brain = TommyBrain.buildMessages({

            userId: typeof userId === "string"
                ? userId
                : "default",

            message: validation.message,

            history: history

        });

        // =============================================
        // AI REASONING
        // =============================================

        const completion =
            await openai.chat.completions.create({

                model: MODEL,

                messages: brain.messages,

                temperature: 0.7,

                max_tokens: 2000

            });

        // =============================================
        // EXTRACT AI RESPONSE
        // =============================================

        const reply =
            completion.choices?.[0]?.message?.content;

        if (
            typeof reply !== "string" ||
            reply.trim().length === 0
        ) {

            throw new Error(
                "AI returned an empty response."
            );

        }

        // =============================================
        // SUCCESS
        // =============================================

        return res.status(200).json({

            success: true,

            assistant: "Tommy Shelby AI V54",

            reply: reply.trim(),

            model: MODEL,

            mode: brain.mode,

            brain: "ACTIVE"

        });

    } catch (error) {

        // =============================================
        // TOMMY AI ERROR HANDLER
        // =============================================

        console.error(
            "========== TOMMY AI ERROR =========="
        );

        console.error("Message:", error.message);
        console.error("Status:", error.status);
        console.error("Code:", error.code);
        console.error("Type:", error.type);
        console.error("Name:", error.name);
        console.error("Request ID:", error.requestID);

        console.error(
            "===================================="
        );

        let message =
            "Tommy AI processing failed.";

        let status = 500;

        if (error.status === 401) {

            message = "Invalid AI API key.";
            status = 401;

        } else if (error.status === 429) {

            message =
                "AI API quota or rate limit exceeded.";

            status = 429;

        } else if (error.status === 403) {

            message =
                "AI provider denied access. Check permissions.";

            status = 403;

        } else if (error.status === 404) {

            message =
                "AI model or API endpoint not found.";

            status = 404;

        } else if (
            error.code === "ETIMEDOUT" ||
            error.code === "ECONNRESET" ||
            error.code === "APIConnectionTimeout"
        ) {

            message =
                "AI provider connection timed out.";

            status = 504;

        } else if (
            error.code === "ENOTFOUND" ||
            error.code === "ECONNREFUSED"
        ) {

            message =
                "Could not connect to AI provider.";

            status = 503;

        }

        return res.status(status).json({

            success: false,

            assistant: "Tommy Shelby AI V54",

            error: message

        });

    }

});

// =====================================================
// BRAIN STATUS ENDPOINT
// =====================================================

app.get("/brain", (req, res) => {

    res.json({

        success: true,

        assistant: "Tommy Shelby AI V54",

        brain: TommyBrain.getBrainStatus()

    });

});

// =====================================================
// GLOBAL ERROR HANDLER
// =====================================================

app.use((err, req, res, next) => {

    console.error(
        "[TOMMY SERVER ERROR]",
        err.message
    );

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).json({

        success: false,

        error: "Internal server error."

    });

});

// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {

    console.log("");
    console.log("====================================");
    console.log("     TOMMY SHELBY AI V54");
    console.log("====================================");
    console.log("Status: ONLINE");
    console.log("Port:", PORT);
    console.log("Model:", MODEL);
    console.log("Brain: CONNECTED");
    console.log("Memory: ENABLED");
    console.log("====================================");
    console.log("");

});
