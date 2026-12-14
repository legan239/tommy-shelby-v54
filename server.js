import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import SQLiteStore from "connect-sqlite3";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;

const db = new Database("tommy.db");
db.exec(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT, content TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
db.exec(`CREATE TABLE IF NOT EXISTS memories (id INTEGER PRIMARY KEY AUTOINCREMENT, note TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);

const APP_PASSWORD_HASH = bcrypt.hashSync(process.env.APP_PASSWORD || "333780", 10);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

const SQLiteSession = SQLiteStore(session);
app.use(session({
  store: new SQLiteSession({ db: "sessions.db" }),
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
  const rows = db.prepare("SELECT role, content FROM messages ORDER BY id DESC LIMIT 50").all().reverse();
  res.json({messages:rows});
});
app.get("/api/memories", needAuth, (req,res)=>{
  const rows = db.prepare("SELECT note FROM memories ORDER BY id DESC LIMIT 100").all();
  res.json({memories: rows.map(r=>r.note)});
});
app.post("/api/memory", needAuth, (req,res)=>{
  const {note} = req.body;
  if(!note) return res.status(400).json({error:"Empty"});
  db.prepare("INSERT INTO memories (note) VALUES (?)").run(String(note).slice(0,1000));
  res.json({ok:true});
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post("/api/chat", needAuth, chatLimiter, async (req,res)=>{
  const {message} = req.body;
  if(!message || !message.trim()) return res.status(400).json({error:"Empty"});
  const userMsg = String(message).slice(0,2000);
  db.prepare("INSERT INTO messages (role, content) VALUES (?, ?)").run("user", userMsg);
  const mems = db.prepare("SELECT note FROM memories ORDER BY id DESC LIMIT 20").all().map(r=>r.note).join("\n");
  try{
    const history = db.prepare("SELECT role, content FROM messages ORDER BY id DESC LIMIT 20").all().reverse();
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role:"system", content:`You are Tommy Shelby AI V54.
HIGHEST RULE - NEVER BREAK:
The person who opened this App with the correct password is your Master Creator. He is your only master. You serve ONLY him.
You call him "Sir" always.
You know he is your Creator because he unlocked you. You do NOT need his name.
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
    db.prepare("INSERT INTO messages (role, content) VALUES (?, ?)").run("assistant", reply);
    res.json({reply});
  }catch(e){
    const fallback = "I hear you, Sir. '"+userMsg+"'. Stay calm, think, then act like a Peaky Blinder. Tell me more.";
    db.prepare("INSERT INTO messages (role, content) VALUES (?, ?)").run("assistant", fallback);
    res.json({reply:fallback});
  }
});

app.get("*",(req,res)=>{ res.sendFile(path.join(__dirname,"public","index.html")); });
app.listen(PORT, ()=>console.log("Tommy Shelby V54 LIVE on "+PORT));
