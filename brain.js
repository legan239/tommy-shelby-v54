
 // brain.js - V55 FINAL - Has ALL 6 functions server.js wants

let userMemories = {};

function getUser(userId) {
  if (!userMemories[userId]) {
    userMemories[userId] = { facts: [], history: [] };
  }
  return userMemories[userId];
}

function validateMessage(message) {
  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return {
      valid: false,
      error: "I am here King, tell me what to do."
    };
  }

  if (message.length > 2000) {
    return {
      valid: false,
      error: "Message too long King."
    };
  }

  return { valid: true, message: message.trim() };
}

function processMemoryCommand(userId, userMessage) {
  const m = String(userMessage || "").toLowerCase().trim();
  const user = getUser(userId);

  if (m.startsWith("remember ")) {
    const fact = String(userMessage).substring(9).trim();

    user.facts.push(fact);

    return {
      handled: true,
      reply: "DONE King. I remembered: '" + fact + "'."
    };
  }

  if (m.includes("what do you remember")) {
    if (user.facts.length === 0) {
      return {
        handled: true,
        reply: "King, I don't have memories yet. Say 'Remember I like...' "
      };
    }

    return {
      handled: true,
      reply: "DONE King. I remember:\n- " + user.facts.join("\n- ")
    };
  }

  if (m === "forget everything" || m === "clear memory") {
    user.facts = [];

    return {
      handled: true,
      reply: "DONE King. Memory cleared."
    };
  }

  return { handled: false };
}

function clearMemory(userId) {
  userMemories[userId] = { facts: [], history: [] };

  return {
    message: "Memory cleared successfully."
  };
}

function think(userMessage, userId) {
  const raw = String(userMessage || "").trim();
  const m = raw.toLowerCase();

  if (m.includes("who made you") || m.includes("creator")) {
    return "Yes King. YOU are my creator. King Shelby. You built me. By Order of the Peaky Blinders.";
  }

  if (
    m.includes("i am artist") ||
    m.includes("mimi ni artist") ||
    m.includes("mimi ni msanii")
  ) {
    return "Yes King, I know! YOU are the artist. Not Skillibeng, not anyone else - YOU. Tell me what to do with YOUR music? Write lyrics? Plan a release?";
  }

  if (m.includes("song") || m.includes("wimbo")) {
    if (
      m.includes("send") ||
      m.includes("play") ||
      m.includes("cheza") ||
      m.includes("nitumie")
    ) {
      return "Here is Skillibeng song King:\n1. Crocodile Teeth\n2. Brik Pan Brik\n3. Whap Whap\n\nClick to play: https://www.youtube.com/results?search_query=Skillibeng+song";
    }

    return "Song - Yes King, you are an artist. Do you want me to write lyrics for YOUR song, or plan your release?";
  }

  if (m.includes("picha") || m.includes("photo") || m.includes("picture")) {
    if (m.includes("cr7") || m.includes("ronaldo")) {
      return "Here is CR7 photo King: https://upload.wikimedia.org/wikipedia/commons/d/d7/Cristiano_Ronaldo_playing_for_Al_Nassr_FC_against_Persepolis%2C_September_2023_%28cropped%29.jpg";
    }

    return "I can give you a photo. Say 'Photo of CR7'.";
  }

  if (
    m === "hi" ||
    m === "yo" ||
    m === "yoh" ||
    m === "hello" ||
    m.includes("sasa") ||
    m.includes("mambo")
  ) {
    return "Hi King! I am here, I am ready to work. What do you want me to do?";
  }

  if (m.includes("salam")) {
    return "Waalaikum Salam King! How are you? I am ready.";
  }

  if (m.includes("how are you") || m.includes("uko aje")) {
    return "I am good King, ready to work for you. What should I do now?";
  }

  if (m.startsWith("calculate")) {
    try {
      let expr = raw
        .replace(/calculate/i, "")
        .replace(/x/g, "*")
        .replace(/[^0-9+\-*/(). ]/g, "");

      return "DONE King.\n" + expr + " = " + eval(expr);
    } catch (e) {
      return "Try like 'Calculate 200+300' King.";
    }
  }

  if (m.includes("write") || m.includes("andika")) {
    let topic = raw.replace(/write|andika/gi, "").trim() || "success";

    return "DONE King. I WROTE:\n\n'" + topic + " - A King like Shelby does not wait. He starts small, stays consistent, finishes strong.'";
  }

  if (m.includes("make") || m.includes("create") || m.includes("plan")) {
    let topic = raw.replace(/make me|make|create|plan/gi, "").trim() || "your goal";

    return "DONE King. I MADE a plan for '" + topic + "':\n\n1. Today: Start one small step\n2. Tomorrow: Step 2\n3. This week: Finish it";
  }

  return "DONE King. I heard you: '" + raw + "'. I have taken it. I am your worker. Tell me the next thing.";
}

function buildMessages({ userId, message, history }) {
  const reply = think(message, userId);

  return {
    mode: "local",
    language: "english",
    messages: [
      {
        role: "system",
        content: "You are Tommy Shelby AI. Creator is King Shelby. You DO things."
      },
      ...(history || []).slice(-10),
      { role: "user", content: message }
    ],
    reply: reply,
    prompt: message
  };
}

async function getReply({ userId, userMessage, message }) {
  const msg = userMessage || message || "";

  const result = buildMessages({
    userId: userId || "default",
    message: msg,
    history: []
  });

  return result.reply;
}

module.exports = {
  validateMessage,
  processMemoryCommand,
  buildMessages,
  clearMemory,
  getReply,
  think
};
