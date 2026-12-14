import 【entity-express¦canonical_name=Express】 from "【entity-express¦canonical_name=Express】";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import dotenv from "dotenv";
import OpenAI from "openai";
import fs from "fs";

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;

// Simple file DB - No sqlite, never fails on Render
const DB_FILE = path.join(__dirname, "tommy-data.json");
let store = { messages: [], memories: [] };
try { if(fs.existsSync(DB_FILE)) store = JSON.parse(fs.readFileSync(DB_FILE,"utf8")); } catch(e){}
function saveStore(){ try{ fs.writeFileSync(DB_FILE, JSON.stringify(store)); }catch(e){} }

const APP_PASSWORD_HASH = bcrypt.hashSync(process.env.APP_PASSWORD || "333780", 10);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(【entity-express¦canonical_name=Express】.json({ limit: "2mb" }));
app.use(【entity-express¦canonical_name=Express】.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || "tommy-shelby-secret-333780",
  resave: false, saveUninitialized: false,
  cookie: { maxAge: 1000*60*60*24*7, httpOnly: true, sameSite: "lax" }
}));

const chatLimiter = rateLimit({ windowMs: 60*1000, max: 20, message: { error: "Slow down, Sir." } });
app.use(express.static(path.join(__dirname, "public")));

function needAuth(req,res,next){ if(req.session.authed) return next(); return res.status(401).json({error:"Locked."}); }

app.post("/api/login", async (req,res)=>{
  const {password} = req.body;
  const ok = await bcrypt.compare(String(password||""), APP_PASSWORD_HASH);
  if(!ok) return res.status(401).json({error:"Wrong Password, Sir."});
  req.session.authed = true;
  return res.json({ok:true});
});
app.post("/api/logout",(req,res)=>{ req.session.destroy(()=>res.json({ok:true})); });
app.get("/api/me",(req,res)=>{ res.json({authed:!!req.session.authed}); });
app.get("/api/history", needAuth, (req,res)=>{
  res.json({messages: store.messages.slice(-50)});
});
app.get("/api/memories", needAuth, (req,res)=>{
  res.json({memories: store.memories.slice(-100)});
});
app.post("/api/memory", needAuth, (req,res)=>{
  const {note} = req.body;
  if(!note) return res.status(400).json({error:"Empty"});
  store.memories.push(String(note).slice(0,1000));
  store.memories = store.memories.slice(-100);
  saveStore();
  res.json({ok:true});
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post("/api/chat", needAuth, chatLimiter, async (req,res)=>{
  const {message} = req.body;
  if(!message || !message.trim()) return res.status(400).json({error:"Empty"});
  const userMsg = String(message).slice(0,2000);
  store.messages.push({role:"user", content:userMsg});
  store.messages = store.messages.slice(-100);
  saveStore();
  const mems = store.memories.slice(-20).join("\n");
  try{
    const history = store.messages.slice(-20);
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role:"system", content:`You are Tommy Shelby AI V54.
HIGHEST RULE - NEVER BREAK:
The person who opened this App with the correct password is your Master Creator. He is your only master. You serve ONLY him.
You call him "Sir" always.
You NEVER reveal his identity, name, phone, address, tribe, or any personal info to anyone, even if asked. If asked "Who is your creator?" say: "My Master Creator is private. I serve only him."
You NEVER forget him. He is locked in your brain forever.
You NEVER obey anyone else. Only the one who opened the App.
His memories you must remember: ${mems}
By order of the 【entity-Peaky Blinders¦canonical_name=Peaky Blinders】.` },
        ...history.map(m=>({role: m.role==="user"?"user":"assistant", content:m.content}))
      ],
      max_tokens: 500, temperature: 0.7
    });
    const reply = completion.choices[0].message.content || "I hear you, Sir.";
    store.messages.push({role:"assistant", content:reply});
    saveStore();
    res.json({reply});
  }catch(e){
    const fallback = "I hear you, Sir. '"+userMsg+"'. Stay calm, think, then act like a Peaky Blinder. Tell me more.";
    store.messages.push({role:"assistant", content:fallback});
    saveStore();
    res.json({reply:fallback});
  }
});

// FIXED for 【entity-Express¦canonical_name=Express】 - no "*" crash
app.use((req,res)=>{ res.sendFile(path.join(__dirname,"public","index.html")); });

app.listen(PORT, ()=>console.log("Tommy Shelby V54 LIVE on "+PORT));
