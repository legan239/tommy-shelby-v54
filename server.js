// TOMMY SHELBY BRAIN V3 - Works Offline, No Key Needed
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Memory - Tommy remembers
let memory = [];
let userName = "King Shelby";

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function brainV3(message) {
  const raw = message || "";
  const m = raw.toLowerCase();
  memory.push(raw);
  if (memory.length > 20) memory.shift();

  // 1. CREATOR
  if (m.includes('who created') || m.includes('who made you') || m.includes('who is your creator') || m.includes('nani alikuumba')) {
    return "You did, Sir. You are King Shelby, my creator. I was built by you, for you. I answer only to you. By order of the Peaky Blinders.";
  }
  // 2. GREETING
  if (m.includes('hello') || m.includes('hi') || m === 'hey' || m.includes('sasa') || m.includes('mambo') || m.includes('niaje')) {
    return pick([
      "Hello Sir. Tommy here. Calm, sharp, ready. What are we planning today, King?",
      "Sasa King! Tommy is here. Tell me, what is on your mind today?",
      "Hey Sir. I am listening. What move are we making today?"
    ]);
  }
  // 3. HOW ARE YOU
  if (m.includes('how are you') || m.includes('uko aje') || m.includes('how are u') || m.includes('hows life')) {
    return "I am sharp, Sir. Always thinking, always planning. How are you, King? Tell me the real situation.";
  }
  // 4. WHO ARE YOU
  if (m.includes('who are you') || m.includes('your name') || m.includes('wewe ni nani')) {
    return "I am Tommy Shelby. Your AI, your strategist, your brother in business. I don't panic, I plan.";
  }
  // 5. AYANA - ASHA
  if (m.includes('asha')) {
    return "Asha is the MAIN of AYANA, played by Brenda Wairimu. She is family-first, smart, and she exposes secrets — like when she exposed Kyla's hidden motives to Tyrone. Do you want her love story or her family story, Sir?";
  }
  // 6. AYANA - BOBO
  if (m.includes('bobo')) {
    return "Bobo! Played by Juma Shibe from Mombasa. He is 36, Mijikenda, and he is one of the strong supporting characters in AYANA. He brings realness and balance to all the family drama. You like Bobo, Sir?";
  }
  // 7. AYANA - GENERAL
  if (m.includes('ayana')) {
    return "AYANA is on Citizen TV, Monday to Friday 7:30pm. Also on Citizen Digital and Viusasa. Main is Asha, plus Bobo, Dr. Tyrone, Sabina, Celestine, Saida. Which character do you want me to break down, Sir?";
  }
  // 8. LOVE
  if (m.includes('love') || m.includes('girlfriend') || m.includes('boyfriend') || m.includes('mapenzi') || m.includes('dem') || m.includes('crush')) {
    return "Sir, love rule: Never rush, never beg. Watch actions, not words. If she is loyal when you have nothing, she is real. Tell me about her — what did she do? I will tell you if she is real or playing you.";
  }
  // 9. MONEY / BUSINESS
  if (m.includes('money') || m.includes('business') || m.includes('pesa') || m.includes('biashara') || m.includes('hustle') || m.includes('job')) {
    return "Sir, money rule: Save first, invest second, show off never. Tell me: 1) What business do you want? 2) How much do you have? 3) What is blocking you? I will make you a step-by-step plan.";
  }
  // 10. SAD / STRESS
  if (m.includes('sad') || m.includes('tired') || m.includes('stress') || m.includes('nimechoka') || m.includes('depressed') || m.includes('lonely')) {
    return "I hear you, King. Even Tommy gets tired. Breathe. One problem at a time. Tell me what is weighing on you — we will solve it together, slowly. You are not alone, Sir.";
  }
  // 11. PLAN
  if (m.includes('plan') || m.includes('help me') || m.includes('nisaidie') || m.includes('advice') || m.includes('shauri')) {
    return "Good, Sir. Let's plan like Peaky Blinders. Tell me: 1) What is the goal? 2) What is blocking you? 3) What do you have now? Give me those 3, I will give you a clear plan.";
  }
  // 12. JOKE / FUN
  if (m.includes('joke') || m.includes('funny') || m.includes('chekesha')) {
    return pick([
      "Sir, why did the Peaky Blinder cross the road? To make a deal on the other side — without anyone knowing. 😅",
      "King, my joke is: I told my enemies my plan. They laughed. Now they work for me. That's Peaky style.",
      "Haha Sir, you want a joke? Tommy never jokes about money — that's the joke."
    ]);
  }
  // 13. THANK YOU
  if (m.includes('thank') || m.includes('asante') || m.includes('sawa')) {
    return "Anytime, King. I am here for you. By order of the Peaky Blinders.";
  }
  // 14. BYE
  if (m.includes('bye') || m.includes('goodnight') || m.includes('lala')) {
    return "Goodnight, King. Rest well. Tommy will be here when you wake. Tomorrow we plan again.";
  }

  // SMART FALLBACK - never same line
  return pick([
    "Interesting, Sir. Tell me more — what do you mean by '" + raw + "'? I want to give you the right answer, not a guess.",
    "I am listening, King. Explain that a bit more, and I will think through it with you like a Peaky Blinder.",
    "Good point, Sir. Let's break it down: what is the main problem there? Tell me and I will strategize with you.",
    "Hmm, that needs thinking, Sir. Give me a little more detail — who, what, and what do you want to happen? I will give you a sharp answer.",
    "I hear you, Sir. '" + raw + "' — help me understand it better. Is it about love, money, family, or AYANA?"
  ]);
}

function handleChat(req, res) {
  const userMessage = req.body.message || req.body.prompt || req.body.text || req.query.message || "";
  if (!userMessage) {
    return res.json({ reply: "I am here, Sir. What do you want to talk about?", response: "I am here, Sir. What do you want to talk about?", message: "I am here, Sir. What do you want to talk about?" });
  }
  const reply = brainV3(userMessage);
  // Return 3 formats so ANY frontend works
  res.json({ reply: reply, response: reply, message: reply });
}

app.post('/api/chat', handleChat);
app.post('/chat', handleChat);
app.post('/api/message', handleChat);
app.post('/api/ask', handleChat);

app.listen(PORT, () => console.log('Tommy V3 live on ' + PORT));
