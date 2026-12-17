
const express = require("express");
const path = require("path");

const TommyBrain = require("./brain");

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// TOMMY SHELBY AI V55
// FREE LOCAL BRAIN SERVER
// NO OPENAI - NO PAID API
// ==========================================

app.use(express.json({ limit: "1mb" }));

app.use(express.static(path.join(__dirname, "public")));

// ==========================================
// HOME PAGE
// ==========================================

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/health", (req, res) => {
    res.json({
        success: true,
        assistant: "Tommy Shelby AI V55",
        status: "ONLINE",
        brain: "LOCAL",
        provider: "brain.js",
        paidAPI: false,
        message: "Tommy Shelby AI server is running."
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        assistant: "Tommy Shelby AI V55",
        status: "ONLINE",
        brain: "CONNECTED",
        provider: "Local Brain",
        paidAPI: false,
        creator: "King Shelby"
    });
});

// ==========================================
// MAIN AI CHAT HANDLER
// ==========================================

async function handleTommyChat(req, res) {
    try {
        const userId =
            req.body.userId ||
            req.body.conversationId ||
            "default";

        const userMessage =
            req.body.message ||
            req.body.text ||
            req.body.prompt ||
            "";

        if (
            typeof userMessage !== "string" ||
            !userMessage.trim()
        ) {
            return res.status(400).json({
                success: false,
                error: "Please enter a message.",
                reply: "I am here, King. Tell me what to do."
            });
        }

        const message = userMessage.trim();

        console.log("================================");
        console.log("TOMMY SHELBY V55");
        console.log("User:", userId);
        console.log("Message:", message);
        console.log("Brain: LOCAL");
        console.log("================================");

        let reply = "";

        // ======================================
        // METHOD 1: getReply()
        // ======================================

        if (typeof TommyBrain.getReply === "function") {

            reply = await TommyBrain.getReply({
                userId: userId,
                userMessage: message
            });

        }

        // ======================================
        // METHOD 2: brain()
        // ======================================

        else if (typeof TommyBrain.brain === "function") {

            reply = await TommyBrain.brain(
                message,
                []
            );

        }

        // ======================================
        // METHOD 3: generateResponse()
        // ======================================

        else if (
            typeof TommyBrain.generateResponse === "function"
        ) {

            reply = await TommyBrain.generateResponse({
                userId: userId,
                message: message
            });

        }

        // ======================================
        // METHOD 4: respond()
        // ======================================

        else if (typeof TommyBrain.respond === "function") {

            reply = await TommyBrain.respond(
                message,
                userId
            );

        }

        // ======================================
        // METHOD 5: chat()
        // ======================================

        else if (typeof TommyBrain.chat === "function") {

            reply = await TommyBrain.chat({
                userId: userId,
                message: message
            });

        }

        // ======================================
        // NO COMPATIBLE BRAIN FUNCTION
        // ======================================

        else {

            console.error(
                "Tommy Brain export not recognized."
            );

            return res.status(500).json({
                success: false,
                error: "brain.js has no compatible reply function.",
                reply: "My brain needs to be connected correctly, King."
            });

        }

        // ======================================
        // CHECK BRAIN RESPONSE
        // ======================================

        if (
            typeof reply === "object" &&
            reply !== null
        ) {
            reply =
                reply.reply ||
                reply.response ||
                reply.answer ||
                reply.message ||
                "";
        }

        if (
            typeof reply !== "string" ||
            !reply.trim()
        ) {

            reply =
                "I am here, King. Tell me what to do.";

        }

        // ======================================
        // SEND RESPONSE
        // ======================================

        console.log("Tommy replied successfully.");

        return res.json({
            success: true,
            assistant: "Tommy Shelby AI V55",
            reply: reply,
            response: reply,
            message: reply,
            userId: userId,
            brain: "LOCAL",
            paidAPI: false
        });

    } catch (error) {

        console.error(
            "========== TOMMY BRAIN ERROR =========="
        );

        console.error("Message:", error.message);

        console.error("Stack:", error.stack);

        console.error(
            "======================================"
        );

        return res.status(500).json({
            success: false,
            error: "Tommy's local brain encountered an error.",
            reply: "Sorry, King. My brain encountered a problem. Try again."
        });

    }
}

// ==========================================
// CHAT ROUTES
// ==========================================

app.post("/chat", handleTommyChat);

app.post("/api/chat", handleTommyChat);

// ==========================================
// MEMORY CLEAR ENDPOINT
// ==========================================

app.post("/api/memory/clear", async (req, res) => {

    try {

        const userId =
            req.body.userId ||
            req.body.conversationId ||
            "default";

        if (
            typeof TommyBrain.clearMemory === "function"
        ) {

            await TommyBrain.clearMemory(userId);

        }

        res.json({
            success: true,
            message: "Tommy's conversation memory cleared.",
            userId: userId
        });

    } catch (error) {

        console.error(
            "Memory clear error:",
            error.message
        );

        res.status(500).json({
            success: false,
            error: "Unable to clear memory."
        });

    }

});

// ==========================================
// SERVER ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

    console.error(
        "Server error:",
        error.message
    );

    res.status(500).json({
        success: false,
        error: "Internal server error."
    });

});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {

    console.log("======================================");
    console.log("TOMMY SHELBY AI V55");
    console.log("Status: ONLINE");
    console.log("Brain: LOCAL brain.js");
    console.log("Paid AI API: DISABLED");
    console.log("Port:", PORT);
    console.log("======================================");

});
        
