
/*
=========================================================
 TOMMY SHELBY AI V54
 CONVERSATION MEMORY ENGINE
=========================================================
*/

const MAX_MESSAGES = 40;
const MAX_SESSIONS = 500;
const SESSION_TTL = 24 * 60 * 60 * 1000;

const sessions = new Map();

// =========================================================
// GET OR CREATE SESSION
// =========================================================

function getSession(sessionId) {
    if (!sessionId) {
        throw new Error("Session ID is required.");
    }

    let session = sessions.get(sessionId);

    if (!session) {
        session = {
            history: [],
            lastActive: Date.now()
        };

        sessions.set(sessionId, session);
    }

    session.lastActive = Date.now();

    return session;
}

// =========================================================
// GET CONVERSATION HISTORY
// =========================================================

function getHistory(sessionId) {
    const session = getSession(sessionId);

    return session.history.map(message => ({
        role: message.role,
        content: message.content
    }));
}

// =========================================================
// SAVE CONVERSATION
// =========================================================

function remember(sessionId, userMessage, assistantReply) {
    const session = getSession(sessionId);

    session.history.push({
        role: "user",
        content: String(userMessage)
    });

    session.history.push({
        role: "assistant",
        content: String(assistantReply)
    });

    // Keep the newest messages.
    if (session.history.length > MAX_MESSAGES) {
        session.history = session.history.slice(
            -MAX_MESSAGES
        );
    }

    session.lastActive = Date.now();

    // Prevent unlimited session growth.
    if (sessions.size > MAX_SESSIONS) {
        cleanupExpiredSessions();

        if (sessions.size > MAX_SESSIONS) {
            const oldestSession = sessions.keys().next().value;

            sessions.delete(oldestSession);
        }
    }
}

// =========================================================
// CLEAR SESSION MEMORY
// =========================================================

function clearMemory(sessionId) {
    sessions.delete(sessionId);
}

// =========================================================
// REMOVE EXPIRED SESSIONS
// =========================================================

function cleanupExpiredSessions() {
    const now = Date.now();

    for (const [sessionId, session] of sessions.entries()) {
        if (
            now - session.lastActive >
            SESSION_TTL
        ) {
            sessions.delete(sessionId);
        }
    }
}

// =========================================================
// MEMORY STATISTICS
// =========================================================

function getMemoryStats() {
    return {
        activeSessions: sessions.size,
        maxSessions: MAX_SESSIONS,
        maxMessagesPerSession: MAX_MESSAGES,
        sessionTTLHours: 24
    };
}

// =========================================================
// EXPORT MEMORY FUNCTIONS
// =========================================================

module.exports = {
    getHistory,
    remember,
    clearMemory,
    cleanupExpiredSessions,
    getMemoryStats
};
  
