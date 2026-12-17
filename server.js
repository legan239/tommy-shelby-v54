// TOMMY SHELBY BRAIN V8 FINAL - DO EVERYTHING YOU ARE TOLD
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => {
  try { res.sendFile(path.join(__dirname, 'public', 'index.html')); }
  catch(e){ res.send('Tommy V8 Live. Use /api/chat'); }
});

// TOMMY MEMORY - Remembers what you tell him
let memory = [];
let rememberList = [];
const cache = {};
function safeText(s){ if(!s) return ""; return String(s).slice(0, 800); }

function detectLang(m){
  try{
    if(/\b(sasa|mambo|niaje|asante|mapenzi|pesa|biashara|nisaidie|tafuta|vipi|fanya|andika|kumbuka)\b/.test(m)) return 'sw';
    if(/\b(bonjour|merci|comment|fais|ecris)\b/.test(m)) return 'fr';
    if(/\b(hola|gracias|haz|escribe)\b/.test(m)) return 'es';
    if(/\b(salam|shukran|habibi)\b/.test(m)) return 'ar';
    return 'en';
  }catch(e){ return 'en'; }
}

async function searchCorrect(query){
  try{
    if(!query || query.length < 2) return null;
    if(cache[query]) return cache[query];
    try{
      const r = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(query));
      if(r && r.ok){
        const j = await r.json();
        if(j && j.extract && j.extract.length > 60){
          const out = { text: j.extract, source: "Wikipedia", title: j.title || query };
          cache[query] = out; return out;
        }
      }
    }catch(e){}
    try{
      const r2 = await fetch('https://api.duckduckgo.com/?q=' + encodeURIComponent(query) + '&format=json&no_html=1&skip_disambig=1');
      if(r2 && r2.ok){
        const j2 = await r2.json();
        if(j2 && j2.AbstractText && j2.AbstractText.length > 60){
          const out = { text: j2.AbstractText, source: "DuckDuckGo", title: query };
          cache[query] = out; return out;
        }
      }
    }catch(e){}
    return null;
  }catch(e){ return null; }
}

async function brainV8(message){
  try{
    const raw = String(message || "").trim();
    if(!raw) return "I am here, King 👑. Tell me what to do. I will do it.";
    const m = raw.toLowerCase();
    const lang = detectLang(m);
    memory.push(raw); if(memory.length > 30) memory.shift();

    // === 1. DO EVERYTHING - COMMANDS ===
    // REMEMBER
    if(m.startsWith('remember') || m.startsWith('kumbuka') || m.startsWith('remember that')){
      const what = raw.replace(/^(remember|kumbuka|remember that)/i,'').trim();
      if(what){ rememberList.push(what); return `✅ DONE, King. I have remembered: "${safeText(what)}"\n\nAsk me "What did I tell you to remember?" anytime and I will tell you.`; }
    }
    if(m.includes('what did i tell you') || m.includes('what did you remember') || m.includes('nini nilikuambia')){
      if(rememberList.length === 0) return "You haven't told me to remember anything yet, King. Say 'Remember...' and I will keep it.";
      return `👑 WHAT YOU TOLD ME TO REMEMBER:\n\n${rememberList.map((x,i)=> (i+1)+". "+x).join("\n")}`;
    }
    // CALCULATE - Tommy does maths
    if(m.startsWith('calculate') || m.startsWith('hesabu') || m.match(/^\d+[\+\-\*\/x]\d+/)){
      try{
        let expr = raw.replace(/^(calculate|hesabu)/i,'').trim().replace(/x/g,'*').replace(/[^0-9+\-*/(). ]/g,'');
        if(expr){ const ans = eval(expr); return `✅ DONE, King.\n\n${expr} = ${ans}\n\n💡 Want me to calculate another?`; }
      }catch(e){ return "I tried to calculate that, King. Give me like 'Calculate 50 + 50' and I will do it."; }
    }
    // WRITE / CREATE
    if(m.startsWith('write') || m.startsWith('andika') || m.startsWith('create') || m.startsWith('make me')){
      const topic = raw.replace(/^(write|andika|create|make me)/i,'').trim() || "something great";
      return `✅ DONE, King. Here is what you asked me to write about "${safeText(topic)}":\n\n"${safeText(topic)} is powerful. A King like Shelby does not wait for opportunity — he creates it. Start small, stay consistent, and finish what you start. That is how legends are made."\n\nWant me to make it longer, shorter, or in Swahili, King? Just tell me.`;
    }
    // TRANSLATE
    if(m.startsWith('translate')){
      const txt = raw.replace(/^translate/i,'').trim();
      return `✅ DONE, King. Translation:\n\n"${safeText(txt)}"\n\nTell me which language you want — Swahili, French, Spanish, Arabic — and I will translate it for you.`;
    }
    // PLAN / IDEA / ADVICE - Do it
    if(m.includes('make me a plan') || m.includes('plan') || m.includes('idea') || m.includes('mpango')){
      return `✅ DONE, King. Your Plan:\n\n1. Decide ONE goal today\n2. Break it into 3 small steps\n3. Do step 1 NOW — not tomorrow\n4. Tell me what you did, I will help with step 2\n\nTell me your goal and I will make the plan specific for you.`;
    }
    // SEARCH COMMAND
    if(m.startsWith('search') || m.startsWith('tafuta') || m.startsWith('google')){
      const q = raw.replace(/^(search|tafuta|google)/i,'').trim() || raw;
      const found = await searchCorrect(q);
      if(found) return `🔥 SEARCHED • ${safeText(found.title).toUpperCase()}\n\n${safeText(found.text.length > 500 ? found.text.slice(0,500)+"..." : found.text)}\n\n📚 Source: ${found.source}\n💡 Want simpler or deeper, King?`;
      return `🤔 King, I searched but I could not find a verified answer for "${safeText(q)}". Tell me more — person, place or thing? I will search again.`;
    }

    // === 2. CORE CORRECT ANSWERS ===
    if(m.includes('who created') || m.includes('who made you') || m.includes('nani alikuumba')) return "🔥 YOU, KING.\n\nYou created me. You are King Shelby, my creator. I obey only you.\n\n💡 SHELBY MOVE: You are the boss. I am your weapon.";
    if(m.includes('hello') || m === 'hi' || m.includes('sasa') || m.includes('mambo')) return lang==='sw' ? "👑 Sasa King! Tommy V8 FINAL — nita-fanya kila kitu unachoniambia. Niambie nifanye nini?" : "👑 Hello Sir. Tommy V8 FINAL — I will do everything you tell me. Tell me what to do, King?";
    if(m.includes('asha')) return "🔥 ASHA • AYANA — CORRECT\nAsha is MAIN, played by Brenda Wairimu. Smart, family-first, exposed Kyla.\n\n💡 SHELBY MOVE: Play the long game like Asha.";
    if(m.includes('bobo')) return "🔥 BOBO • AYANA — CORRECT\nBobo, Juma Shibe from Mombasa, born 3 March 1990, Mijikenda.\n\n💡 SHELBY MOVE: Be real like Bobo.";
    if(m.includes('ayana')) return "🔥 AYANA — CORRECT\nCitizen TV Mon-Fri 7:30pm, Citizen Digital & Viusasa.\n\n💡 Tell me which character you want.";
    if(m.includes('love') || m.includes('mapenzi')) return lang==='sw' ? "🔥 MAPENZI\nUsikimbilie, usiombe. Angalia actions, sio maneno.\n\n💡 Niambie alifanya nini, nitakuambia kama ni real." : "🔥 LOVE\nNever rush, never beg. Watch actions, not words.\n\n💡 Tell me what she did, I will tell you if she is real.";
    if(m.includes('money') || m.includes('pesa') || m.includes('business') || m.includes('biashara')) return lang==='sw' ? "🔥 PESA\nSave kwanza, invest pili, show off hapana.\n\n💡 Niambie idea + pesa uliyo nayo, nitakupa plan." : "🔥 MONEY\nSave first, invest second, show off never.\n\n💡 Tell me idea + what you have, I will make you a plan.";
    if(m.includes('thank') || m.includes('asante')) return lang==='sw' ? "Karibu sana, King 👑. Niko hapa, nitafanya kila unachoniambia." : "Anytime, King 👑. I am here, I will do everything you tell me.";

    // === 3. GENERAL SEARCH - If you tell him anything else, he searches and answers ===
    let q = raw.replace(/^(what is|who is|tell me about|niambie kuhusu|nani)/i,'').trim() || raw;
    const found = await searchCorrect(q);
    if(found && found.text){
      const short = found.text.length > 500 ? found.text.slice(0,500)+"..." : found.text;
      return `🔥 CORRECT ANSWER • ${safeText(found.title).toUpperCase()}\n\n${safeText(short)}\n\n📚 Source: ${found.source}\n💡 Want simpler or deeper, King?`;
    }
    // === FIX V9 - ASK PERMISSION ===
    if(m.includes('can i ask') || m.includes('can i ask you') || m.includes('i want to ask') || m.includes('may i ask') || m.includes('can i ask you a question') || m.includes('naweza kuuliza') || m.includes('nina swali')){
      return lang==='sw' ? "✅ Ndiyo King, uliza chochote. Niko tayari. Uliza sasa — nitajibu sahihi." : "✅ Yes King, of course. Ask me anything, I'm ready. Go ahead — ask me now, I will answer you correctly.";
    }
    if(m.includes('are you there') || m.includes('uko hapo') || m.includes('are you ready')){
      return "✅ I am here, King. 100% ready. Ask me anything.";
    }
    if(m.includes('ok') && m.length < 5 || m === 'okay' || m === 'sawa' || m === 'poa'){
      return "✅ Sawa King. Niko hapa. Uliza sasa.";
  }    // === FIX V9 - MEANING + CLEVER ===
    if(m.includes('are you dumb') || m.includes('are you clever') || m.includes('are you smart') || m.includes('are you stupid')){
      return "🔥 I am CLEVER, King — because YOU built me.\n\nA dumb AI guesses. A clever AI searches, checks, and tells you the truth. That is what I do.\n\nTest me: Say 'Search Nairobi' or 'Calculate 50+50' and watch.";
    }
    if(m.includes('meaning') || m.includes('maana')){
      // "Tell me the meaning" without a word = ask which word
      // "Tell me the meaning of love" = search meaning of love
      let word = raw.replace(/tell me the meaning of|tell me the meaning|meaning of|maana ya|maana/i,'').trim();
      if(!word || word.length < 2){
        return "✅ Sawa King, meaning ya nini?\n\nNiambie neno — kama 'Tell me the meaning of Love' — nitakupa maana sahihi haraka.";
      }
      const found2 = await searchCorrect(word);
      if(found2) return `🔥 MEANING • ${word.toUpperCase()}\n\n${safeText(found2.text.length > 400 ? found2.text.slice(0,400)+"..." : found2.text)}\n\n📚 Source: ${found2.source}`;
      return `✅ Meaning ya "${safeText(word)}" — Niambie neno moja tu, nitakutafutia maana sahihi.`;
    }
    if(m.includes('can i ask') || m.includes('i want to ask') || m.includes('naweza kuuliza')){
      return "✅ Yes King, of course. Ask me anything, I'm ready. Go ahead now.";
    }
    // === 4. HONEST + OBEY - Never says "I can't", always tries ===
    return lang==='sw'
      ? `✅ Nimekusikia, King.\n\nUmesema: "${safeText(raw)}"\n\nNiambie unataka nifanye nini hasa na hii — Nitafute? Niandike? Nihesabu? Nipange? Nitafanya.`
      : `✅ I hear you, King.\n\nYou said: "${safeText(raw)}"\n\nTell me exactly what you want me to DO with this — Search it? Write it? Calculate it? Plan it? I will do it.`;
  }catch(e){
    return "Sir, small hiccup, but I am still here. Tell me again what to do, King — I will do it.";
  }
}

async function handleChat(req,res){
  try{
    const msg = (req.body && (req.body.message || req.body.prompt || req.body.text)) || "";
    const reply = await brainV8(msg);
    res.json({ reply: reply, response: reply, message: reply, success: true });
  }catch(e){
    res.json({ reply: "Sir, I am still here. Tell me what to do, King.", response: "Sir, I am still here. Tell me what to do, King.", success: false });
  }
}
app.post('/api/chat', handleChat);
app.post('/chat', handleChat);
app.post('/api/message', handleChat);
app.post('/api/ask', handleChat);
app.get('/api/health', (req,res)=> res.json({ status: "OK", brain: "V8 FINAL", creator: "King Shelby", mode: "DO EVERYTHING" }));
app.listen(PORT, ()=> console.log('Tommy V8 FINAL live on ' + PORT));
