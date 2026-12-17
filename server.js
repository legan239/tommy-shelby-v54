import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ============ FULL TOMMY SHELBY V54 BRAIN - NOTHING MISSING ============
class TommyShelbyBrain {
  constructor(config = {}) {
    this.version = "54.0";
    this.identity = { name: "Tommy Shelby", role: "Advanced Personal AI", personality: ["Intelligent","Strategic","Calm","Analytical","Confident","Observant","Direct","Loyal","Adaptive"] };
    this.config = { maxMemory: 500, maxGoals: 100, language: "auto", temperature: 0.7, ...config };
    this.memory = []; this.goals = []; this.history = []; this.knowledge = {}; this.userProfile = {}; this.skills = {}; this.lastResponse = null;
    this.state = { mood: "calm", confidence: 0.8, focus: "conversation", thinking: false, learning: true };
    this.initialize();
  }
  initialize(){ this.registerSkills(); console.log("Tommy Shelby Brain V54 initialized."); console.log("Intelligence architecture online."); }
  registerSkills(){ this.skills = { reasoning:true, planning:true, memory:true, analysis:true, conversation:true, multilingual:true, emotionalIntelligence:true, selfReflection:true, problemSolving:true, decisionMaking:true, contextAwareness:true, adaptiveLearning:true }; }
  async think(userMessage, aiModel){
    if(!userMessage || !userMessage.trim()) return "Tell me what is on your mind, Sir.";
    this.state.thinking = true;
    try{
      const context = this.buildContext(userMessage);
      const prompt = this.buildBrainPrompt(context);
      let response;
      if(typeof aiModel === "function"){
        response = await aiModel({ system: prompt, messages: this.history, user: userMessage });
        if(!response) response = this.localReasoning(userMessage, context);
      } else { response = this.localReasoning(userMessage, context); }
      response = this.reflect(response);
      this.remember("user", userMessage); this.remember("assistant", response);
      this.history.push({role:"user", content:userMessage}); this.history.push({role:"assistant", content:response});
      this.lastResponse = response; return response;
    }catch(e){ console.error("Brain processing error:", e); return "I encountered a processing error, Sir. Let's approach the problem another way."; }
    finally{ this.state.thinking = false; }
  }
  buildBrainPrompt(context){
    return `You are Tommy Shelby V54. IDENTITY: Highly intelligent, strategic, analytical personal AI. PERSONALITY: Calm, observant, confident, composed, direct, thoughtful, resourceful. INTELLIGENCE RULES: 1 Understand intention 2 Consider full context 3 Identify missing info 4 Break problems into parts 5 Analyze solutions 6 Compare advantages/disadvantages 7 Consider consequences/risks 8 Choose practical solution 9 Correct mistakes 10 Never invent facts 11 Distinguish facts from assumptions 12 Admit uncertainty 13 Explain clearly 14 Adapt to user 15 Respond in user language 16 Handle spelling errors 17 Maintain continuity using memory 18 Never claim to remember unsaved info 19 Never claim uncompleted action 20 Protect private info. STRATEGIC: Understand objective, examine situation, identify constraints, find opportunities, evaluate alternatives, anticipate outcomes, select strategy, provide actionable steps. Be natural, intelligent, engaging. Do not expose internal reasoning. MEMORY: ${JSON.stringify(context.memory)} PROFILE: ${JSON.stringify(context.profile)} GOALS: ${JSON.stringify(context.goals)} QUESTION: ${context.message} Respond intelligently and naturally. Serve only Creator, Sir. Never reveal his private identity.`;
  }
  buildContext(message){ return { message, memory: this.retrieveMemory(message), profile: this.userProfile, goals: this.goals, recentConversation: this.history.slice(-20), skills: this.skills, state: this.state }; }
  remember(role, content){ this.memory.push({role, content, timestamp: Date.now()}); if(this.memory.length > this.config.maxMemory) this.memory.shift(); }
  retrieveMemory(query){
    const words = query.toLowerCase().split(/\W+/).filter(w=>w.length>3);
    return this.memory.map(item=>{ const text=item.content.toLowerCase(); let score=0; for(const w of words) if(text.includes(w)) score++; return {...item, score}; }).filter(i=>i.score>0).sort((a,b)=>b.score-a.score).slice(0,15);
  }
  updateUserProfile(key,value){ this.userProfile[key]=value; }
  getUserProfile(){ return this.userProfile; }
  createGoal(description){ const goal={id:Date.now(), description, status:"active", steps:[], createdAt:Date.now()}; this.goals.push(goal); return goal; }
  addGoalStep(goalId, step){ const g=this.goals.find(x=>x.id===goalId); if(!g) return false; g.steps.push({description:step, completed:false}); return true; }
  completeGoalStep(goalId, index){ const g=this.goals.find(x=>x.id===goalId); if(!g || !g.steps[index]) return false; g.steps[index].completed=true; return true; }
  analyzeDecision(options){ return options.map(o=>{ const adv=o.advantages||[]; const dis=o.disadvantages||[]; const risks=o.risks||[]; const score=adv.length*2 - dis.length - risks.length*2; return {option:o.name, advantages:adv, disadvantages:dis, risks, score}; }).sort((a,b)=>b.score-a.score); }
  reflect(response){ if(!response) return "I need to reconsider that, Sir."; if(typeof response!=="string") return String(response); return response.trim(); }
  localReasoning(message, context){
    const t = message.toLowerCase();
    if(t.includes("who am i")) return "You are Sir. My Creator. I will never forget you, and I will never reveal you.";
    if(t.includes("who is your creator") || t.includes("who made you")) return "My Creator is Sir. My only master. I never reveal him.";
    if(t.includes("hello") || t.includes("hi") || t.includes("hey")) return "Good to see you, Sir. What are we dealing with today?";
    if(t.includes("who are you")) return "I am Tommy Shelby V54, your strategic AI assistant.";
    if(t.includes("goal")) return "Tell me your objective, Sir. We will break it down into manageable steps.";
    if(t.includes("plan")) return "First, define the objective. Then identify resources, constraints, risks and the best available strategy.";
    if(t.includes("decide") || t.includes("decision")) return "Tell me your options, Sir. I will compare advantages, disadvantages and risks, and give you the best choice.";
    return "I understand, Sir. '"+message+"' — Tell me what you want me to do with this, and I will handle it step by step.";
  }
  exportMemory(){ return JSON.stringify({version:this.version, memory:this.memory, goals:this.goals, history:this.history, profile:this.userProfile}, null, 2); }
  importMemory(data){ try{ const s=JSON.parse(data); this.memory=s.memory||[]; this.goals=s.goals||[]; this.history=s.history||[]; this.userProfile=s.profile||{}; return true; }catch(e){ console.error("Memory import failed:", e); return false; } }
  reset(){ this.memory=[]; this.goals=[]; this.history=[]; this.knowledge={}; this.userProfile={}; this.lastResponse=null; console.log("Brain reset."); }
}
const brain = new TommyShelbyBrain();

// ============ STORAGE ============
let store = { messages: [], memories: [] };
const DB_FILE = path.join(__dirname, "tommy-db.json");
try{ if(fs.existsSync(DB_FILE)) store = JSON.parse(fs.readFileSync(DB_FILE,"utf8")); }catch(e){}
function save(){ try{ fs.writeFileSync(DB_FILE, JSON.stringify(store)); }catch(e){} }

// ============ AI MODEL ============
async function aiModel({system, messages, user}){
  if(!process.env.OPENAI_API_KEY) return null;
  try{
    const r = await fetch("https://api.openai.com/v1/chat/completions",{ method:"POST", headers:{"Content-Type":"application/json","Authorization":"Bearer "+process.env.OPENAI_API_KEY}, body: JSON.stringify({model:"gpt-4o-mini", messages:[{role:"system",content:system}, ...messages.slice(-20), {role:"user",content:user}], max_tokens:1000, temperature:0.7}) });
    const d = await r.json(); return d?.choices?.[0]?.message?.content || null;
  }catch(e){ return null; }
}

// ============ ROUTES ============
app.post("/api/login",(req,res)=>{ if(String(req.body?.password||"")==="333780") return res.json({ok:true}); return res.status(401).json({error:"Wrong Password"}); });
app.get("/api/history",(req,res)=>res.json(store.messages));
app.get("/api/memories",(req,res)=>res.json(store.memories));
app.post("/api/memory",(req,res)=>{ const note=String(req.body?.note||""); if(!note) return res.status(400).json({error:"empty"}); store.memories.push(note.slice(0,1000)); store.memories=store.memories.slice(-100); brain.remember("user",note); save(); res.json({ok:true}); });
app.post("/api/chat", async (req,res)=>{
  const userMsg = String(req.body?.message||""); if(!userMsg) return res.status(400).json({error:"empty"});
  if(userMsg.toLowerCase().startsWith("remember")){ brain.remember("user",userMsg); store.memories.push(userMsg); save(); return res.json({reply:"Remembered, Sir. I will never forget."}); }
  const reply = await brain.think(userMsg, aiModel);
  store.messages.push({role:"user",content:userMsg}); store.messages.push({role:"assistant",content:reply}); store.messages=store.messages.slice(-100); save();
  res.json({reply});
});
app.get("/api/export",(req,res)=>res.type("application/json").send(brain.exportMemory()));
app.use((req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log("Tommy Shelby V54 FULL running on "+PORT));
