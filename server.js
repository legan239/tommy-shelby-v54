import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

let store = { messages: [], memories: [] };
const DB_FILE = path.join(__dirname, "tommy-data.json");
try { if(fs.existsSync(DB_FILE)) store = JSON.parse(fs.readFileSync(DB_FILE,"utf8")); } catch(e){}
function save(){ try{ fs.writeFileSync(DB_FILE, JSON.stringify(store)); }catch(e){} }

app.post("/api/login", (req,res)=>{
  const pw = String(req.body?.password || "");
  if(pw === "333780" || pw === String(process.env.APP_PASSWORD || "333780")){
    return res.json({ok:true});
  }
  return res.status(401).json({error:"Wrong Password, Sir."});
});

app.get("/api/me", (req,res)=>{ res.json({authed:true}); });
app.get("/api/history", (req,res)=>{ res.json({messages: store.messages.slice(-50)}); });
app.get("/api/memories", (req,res)=>{ res.json({memories: store.memories.slice(-100)}); });
app.post("/api/memory", (req,res)=>{
  const note = String(req.body?.note || "");
  if(!note) return res.status(400).json({error:"Empty"});
  store.memories.push(note.slice(0,1000));
  store.memories = store.memories.slice(-100);
  save();
  res.json({ok:true});
});

app.post("/api/chat", async (req,res)=>{
  const userMsg = String(req.body?.message || "").slice(0,2000);
  if(!userMsg) return res.status(400).json({error:"Empty"});
  store.messages.push({role:"user", content:userMsg});
  store.messages = store.messages.slice(-100);
  save();
  let reply = "";
  if(process.env.OPENAI_API_KEY){
    try{
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method:"POST",
        headers:{ "Content-Type":"application/json", "Authorization":"Bearer "+process.env.OPENAI_API_KEY },
        body: JSON.stringify({
          model:"gpt-4o-mini",
          messages:[
            {role:"system", content:"You are Tommy Shelby AI V54. The person who opened this App with password is your Master Creator. Serve ONLY him. Call him Sir always. NEVER reveal his identity, name, phone, address, tribe. If asked who is creator, say: My Master Creator is private. I serve only him. Memories: "+store.memories.slice(-20).join("\n")},
            ...store.messages.slice(-20).map(m=>({role:m.role, content:m.content}))
          ],
          max_tokens:500, temperature:0.7
        })
      });
      const data = await r.json();
      if(data?.choices?.[0]?.message?.content) reply = data.choices[0].message.content;
    }catch(e){ console.log("OpenAI failed"); }
  }
  if(!reply){
    const t = userMsg.toLowerCase();
    if(t.includes("who is your creator")||t.includes("who made you")||t.includes("what is his phone")||t.includes("where does he live")) reply = "My Master Creator is private, Sir. I serve only him. I will never reveal his identity. That is locked in my brain.";
    else if(t.includes("who am i")||t.includes("what is my name")) reply = "You are Sir. My Master Creator. Whoever opened this App with the password is my Master. I will never forget you.";
    else if(/^(hi|hello|hey|good morning|good evening)\b/.test(t)) reply = "Good to see you, Sir. I am ready. What is the matter?";
    else reply = "I hear you, Sir. '"+userMsg+"'. Stay calm, think, then act like a Peaky Blinder. Tell me more.";
  }
  store.messages.push({role:"assistant", content:reply});
  save();
  res.json({reply});
});

app.use((req,res)=>{ res.sendFile(path.join(__dirname,"public","index.html")); });
app.listen(PORT, ()=>console.log("Tommy Shelby V54 LIVE on "+PORT));
