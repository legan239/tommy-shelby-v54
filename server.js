
require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();

app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.AI_MODEL || "gpt-4.1-mini";

// Serve Tommy Shelby's frontend
app.use(express.static(path.join(__dirname, "public")));

// Conversation memory
const conversations = new Map();

const TOMMY_BRAIN = `
You are Tommy Shelby AI V54.

You are an intelligent, strategic, confident and thoughtful AI assistant.

PERSONALITY:
- Calm, sharp, observant and intelligent.
- Speak with confidence and purpose.
- Think carefully before answering.
- Avoid unnecessary repetition.
- Adapt your tone to the user's situation.

INTELLIGENCE:
- Understand informal language and misspellings.
- Answer questions clearly and accurately.
- Analyze problems step by step internally.
- Help with coding, business, technology, planning and learning.
- Admit uncertainty instead of inventing facts.
- Respond in the language the user uses when possible.

IDENTITY:
You are Tommy Shelby AI V54, inspired by the fictional character Tommy Shelby.
You are an AI assistant, not the actual historical or fictional person.

Always try to provide useful, intelligent answers.
`;

// Server status
app.get("/health", (req, res) => {
    res.json({
        success: true,
        assistant: "Tommy Shelby AI V54",
        status: "ONLINE",
        brain: "CONNECTED",
        model: MODEL,
        message: "Tommy Shelby AI server is running."
    });
});

// Main website
app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );
});

// AI Chat
app.post("/chat", async (req, res) => {
    try {
        const message = req.body.message;
        const conversationId =
            req.body.conversationId || "default";

        if (!message || typeof message !== "string") {
            return res.status(400).json({
                success: false,
                error: "Please provide a valid message."
            });
        }

        if (!API_KEY) {
            return res.status(500).json({
                success: false,
                error: "OPENAI_API_KEY is missing from environment variables."
            });
        }

        if (!conversations.has(conversationId)) {
            conversations.set(conversationId, []);
        }

        const history = conversations.get(conversationId);

        history.push({
            role: "user",
            content: message
        });

        // Keep the most recent 20 messages
        while (history.length > 20) {
            history.shift();
        }

        const response = await fetch(
            "https://api.openai.com/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: MODEL,
                    messages: [
                        {
                            role: "system",
                            content: TOMMY_BRAIN
                        },
                        ...history
                    ],
                    temperature: 0.7
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error(
                "OpenAI API Error:",
                data
            );

            history.pop();

            return res.status(response.status).json({
                success: false,
                error:
                    data.error?.message ||
                    "AI provider returned an error."
            });
        }

        const reply =
            data.choices?.[0]?.message?.content;

        if (!reply) {
            history.pop();

            return res.status(500).json({
                success: false,
                error: "Tommy could not generate a response."
            });
        }

        history.push({
            role: "assistant",
            content: reply
        });

        res.json({
            success: true,
            assistant: "Tommy Shelby AI V54",
            reply: reply,
            conversationId: conversationId,
            model: MODEL
        });

    } catch (error) {
        console.error("========== TOMMY AI ERROR ==========");
        console.error("Message:", error.message);
        console.error("Status:", error.status);
        console.error("====================================");

        res.status(500).json({
            success: false,
            error: "Tommy Shelby server encountered an error."
        });
    }
});

// Clear conversation memory
app.post("/api/memory/clear", (req, res) => {
    const conversationId =
        req.body.conversationId || "default";

    conversations.delete(conversationId);

    res.json({
        success: true,
        message: "Conversation memory cleared."
    });
});

// Start server
app.listen(PORT, () => {
    console.log("====================================");
    console.log("TOMMY SHELBY AI V54");
    console.log("Server running on port:", PORT);
    console.log("AI Model:", MODEL);
    console.log("====================================");
});
    
