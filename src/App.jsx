import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";

const T = {
  bg:"#07070f", surface:"rgba(255,255,255,0.04)", surfaceHover:"rgba(255,255,255,0.07)",
  border:"rgba(255,255,255,0.08)", borderGold:"rgba(212,175,55,0.28)",
  gold:"#D4AF37", goldLight:"#F0D060", goldDark:"#A08020",
  text:"#F0EDE8", textMuted:"rgba(240,237,232,0.45)", textDim:"rgba(240,237,232,0.22)",
  green:"#34D399", red:"#F87171", blue:"#60A5FA", purple:"#C084FC",
};

const CATEGORIES = ["Dining","Travel","Groceries","Gas","Shopping","Entertainment","Health","Utilities","Streaming","Other"];
const CARD_COLORS = [["#0a0a0f","#1a1a2e"],["#0d1b2a","#1b4332"],["#1a0a2e","#2d1b69"],["#2a0a0a","#6b1a1a"],["#0a1628","#1e3a5f"],["#1a1200","#4a3200"],["#0f0f0f","#2a2a2a"],["#0a2a1a","#0d5c3a"]];
const STORAGE_KEY = "savesage_token";

const fmt = d => d ? new Date(d).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) : "";
const daysUntil = d => Math.ceil((new Date(d)-new Date())/86400000);
const catIcon = c => ({Dining:"🍽",Travel:"✈",Groceries:"🛒",Shopping:"🛍",Gas:"⛽",Health:"🏥",Entertainment:"🎭",Streaming:"📺",Utilities:"💡",Other:"💳"}[c]||"💳");
const initials = n => n?.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2)||"?";

const normalizeCard = card => ({
  ...card,
  color: [card.colorA, card.colorB],
  categories: card.categories || {},
  limit: Number(card.limit || 0),
  spent: Number(card.spent || 0),
  points: Number(card.points || 0),
  pointValue: Number(card.pointValue || 0.01)
});

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#07070f;}
  .sans{font-family:'DM Sans',sans-serif;}
  .fade{animation:fu 0.4s ease both;} @keyframes fu{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  .s1{animation-delay:.04s}.s2{animation-delay:.08s}.s3{animation-delay:.12s}.s4{animation-delay:.16s}.s5{animation-delay:.2s}
  input:focus,select:focus{border-color:#D4AF37!important;box-shadow:0 0 0 3px rgba(212,175,55,0.1)!important;outline:none;}
  ::-webkit-scrollbar{width:3px;} ::-webkit-scrollbar-thumb{background:rgba(212,175,55,0.15);border-radius:2px;}
  .tab-u{position:relative;transition:color 0.2s;cursor:pointer;}
  .tab-u::after{content:'';position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:0;height:2px;background:linear-gradient(90deg,#D4AF37,#F0D060);border-radius:1px;transition:width 0.3s;}
  .tab-active::after{width:80%!important;}
  .glow:hover{box-shadow:0 0 28px rgba(212,175,55,0.35)!important;}
  @keyframes spin{to{transform:rotate(360deg)}} .spin{animation:spin 0.9s linear infinite;}
  @keyframes pulse{0%,100%{opacity:.35}50%{opacity:.9}} .pulse{animation:pulse 1.8s ease infinite;}
  option{background:#0c0c1a;color:#F0EDE8;}
  .cc:hover{transform:scale(1.015);}
  .row:hover{background:rgba(255,255,255,0.02);}
  .plaid{background:rgba(0,162,122,0.12);border:1px solid rgba(0,162,122,0.25);color:#00a27a;border-radius:20px;padding:2px 8px;font-size:10px;font-weight:600;}
`;

function Glass({ children, style={}, onClick, hover=false, gold=false }) {
  const [h,setH]=useState(false);
  return <div onClick={onClick} onMouseEnter={()=>hover&&setH(true)} onMouseLeave={()=>hover&&setH(false)} style={{background:h?T.surfaceHover:T.surface,border:`1px solid ${gold?T.borderGold:h?"rgba(255,255,255,0.11)":T.border}`,borderRadius:20,backdropFilter:"blur(20px)",transition:"all 0.28s cubic-bezier(0.4,0,0.2,1)",transform:h?"translateY(-2px)":"none",boxShadow:gold?"0 0 40px rgba(212,175,55,0.05)":"none",cursor:onClick?"pointer":"default",...style}}>{children}</div>;
}
const GL = ({style={}}) => <div style={{height:1,background:`linear-gradient(90deg,transparent,#A0802050,transparent)`,...style}}/>;
const Spin = () => <div className="spin" style={{width:16,height:16,border:"2px solid rgba(212,175,55,0.15)",borderTopColor:T.gold,borderRadius:"50%",display:"inline-block"}}/>;

function Btn({ children, onClick, v="gold", loading=false, style={}, full=false }) {
  const base={border:"none",padding:"11px 22px",borderRadius:12,fontSize:13,fontWeight:700,cursor:loading?"wait":"pointer",fontFamily:"'DM Sans',sans-serif",letterSpacing:"0.3px",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,transition:"all 0.22s",width:full?"100%":"auto",...style};
  const vs={gold:{background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,color:"#07070f",boxShadow:"0 0 18px rgba(212,175,55,0.18)"},ghost:{background:"transparent",color:T.text,border:`1px solid ${T.border}`},danger:{background:"rgba(248,113,113,0.1)",color:T.red,border:"1px solid rgba(248,113,113,0.22)"},subtle:{background:"rgba(255,255,255,0.05)",color:T.textMuted,border:`1px solid ${T.border}`}};
  return <button className={v==="gold"?"glow":""} onClick={!loading?onClick:undefined} style={{...base,...vs[v]}}>{loading?<Spin/>:children}</button>;
}

function Field({ label, children, error }) {
  return <div style={{marginBottom:16}}><label className="sans" style={{display:"block",fontSize:10,fontWeight:600,color:error?T.red:T.gold,marginBottom:7,textTransform:"uppercase",letterSpacing:"1.5px"}}>{label}</label>{children}{error&&<div className="sans" style={{fontSize:11,color:T.red,marginTop:5}}>⚠ {error}</div>}</div>;
}

const inp={width:"100%",padding:"11px 15px",border:`1px solid ${T.border}`,borderRadius:12,fontSize:14,fontFamily:"'DM Sans',sans-serif",background:"rgba(255,255,255,0.05)",color:T.text,boxSizing:"border-box",transition:"all 0.2s"};
const sel={...inp,cursor:"pointer"};

function Modal({ title, subtitle, onClose, children }) {
  useEffect(()=>{const h=e=>e.key==="Escape"&&onClose();window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);},[]);
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.78)",backdropFilter:"blur(12px)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16,overflowY:"auto"}} onClick={onClose}>
      <div className="fade" style={{background:"#0c0c1a",border:`1px solid ${T.borderGold}`,borderRadius:24,padding:"28px 30px",maxWidth:520,width:"100%",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 0 80px rgba(212,175,55,0.07),0 40px 80px rgba(0,0,0,0.7)"}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
          <div><h2 style={{fontSize:19,fontWeight:600,letterSpacing:"-0.3px"}}>{title}</h2>{subtitle&&<div className="sans" style={{fontSize:12,color:T.textMuted,marginTop:4}}>{subtitle}</div>}</div>
          <button onClick={onClose} style={{border:`1px solid ${T.border}`,background:"transparent",width:30,height:30,borderRadius:"50%",cursor:"pointer",fontSize:13,color:T.textMuted,marginLeft:16,flexShrink:0}} onMouseOver={e=>e.currentTarget.style.borderColor=T.gold} onMouseOut={e=>e.currentTarget.style.borderColor=T.border}>✕</button>
        </div>
        <GL style={{margin:"14px 0 20px"}}/>
        {children}
      </div>
    </div>
  );
}

function AuthScreen({ onAuth }) {
  const [mode,setMode]=useState("login");
  const [form,setForm]=useState({name:"",email:"",password:"",confirm:""});
  const [err,setErr]=useState({});
  const [loading,setLoading]=useState(false);
  const [authErr,setAuthErr]=useState("");
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const submit=async()=>{
    const e={};
    if(!form.email.includes("@"))e.email="Enter a valid email";
    if(form.password.length<6)e.password="At least 6 characters";
    if(mode==="signup"&&!form.name.trim())e.name="Name required";
    if(mode==="signup"&&form.password!==form.confirm)e.confirm="Passwords don't match";
    setErr(e); if(Object.keys(e).length)return;
    setLoading(true);
    setAuthErr("");
    try {
      const payload={ email:form.email.toLowerCase(), password:form.password };
      const res = mode==="signup"
        ? await api.signup({ ...payload, name: form.name.trim() })
        : await api.login(payload);
      onAuth(res);
    } catch (error) {
      setAuthErr(error.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",position:"relative",overflow:"hidden"}}>
      <div style={{position:"fixed",top:-200,left:-150,width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(212,175,55,0.06),transparent)",pointerEvents:"none"}}/>
      <div style={{position:"fixed",bottom:-200,right:-150,width:500,height:500,borderRadius:"50%",background:"radial-gradient(circle,rgba(96,165,250,0.04),transparent)",pointerEvents:"none"}}/>
      <div style={{flex:1,display:"flex",flexDirection:"column",justifyContent:"space-between",padding:"48px 52px",borderRight:`1px solid ${T.border}`,minWidth:360,maxWidth:480}}>
        <div style={{display:"flex",alignItems:"center",gap:13}}>
          <div style={{width:40,height:40,background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,borderRadius:11,display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,boxShadow:"0 0 22px rgba(212,175,55,0.28)"}}>◈</div>
          <div><div style={{fontSize:21,fontWeight:600}}>SaveSage</div><div className="sans" style={{fontSize:9,color:T.gold,letterSpacing:"3px",textTransform:"uppercase"}}>Rewards Intelligence</div></div>
        </div>
        <div className="fade">
          <div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:18}}>Built for rewards maximalists</div>
          <h1 style={{fontSize:48,fontWeight:300,lineHeight:1.1,letterSpacing:"-2px",marginBottom:22}}>Your rewards,<br/><span style={{fontWeight:700,background:`linear-gradient(135deg,${T.gold},${T.goldLight})`,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>mastered.</span></h1>
          <p className="sans" style={{fontSize:13,color:T.textMuted,lineHeight:1.85,maxWidth:320}}>Track points, auto-import transactions via Plaid, and let AI optimize every dollar — from any device.</p>
          <div style={{marginTop:36,display:"flex",flexDirection:"column",gap:14}}>
            {[{i:"▣",t:"Multi-card portfolio management"},{i:"✦",t:"Claude AI spend optimization"},{i:"⇄",t:"Auto-import via Plaid"},{i:"◎",t:"Push notifications for bills"},{i:"⬡",t:"Cross-device sync everywhere"}].map((f,i)=>(
              <div key={i} className={`fade s${i+1}`} style={{display:"flex",alignItems:"center",gap:12}}>
                <div style={{width:30,height:30,borderRadius:8,background:`${T.gold}10`,border:`1px solid ${T.gold}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:T.gold,flexShrink:0}}>{f.i}</div>
                <div className="sans" style={{fontSize:13,color:T.textMuted}}>{f.t}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="sans" style={{fontSize:11,color:T.textDim}}>🔒 SHA-256 encrypted · Per-account isolation</div>
      </div>
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"48px 52px"}}>
        <div className="fade" style={{width:"100%",maxWidth:400}}>
          <div style={{display:"flex",gap:4,background:"rgba(255,255,255,0.04)",border:`1px solid ${T.border}`,borderRadius:14,padding:5,marginBottom:30}}>
            {[["login","Sign In"],["signup","Create Account"]].map(([m,l])=>(
              <button key={m} className="sans" onClick={()=>{setMode(m);setErr({});setAuthErr("");setForm(f=>({
                ...f,
                name: m==="login"?"":f.name,
                password:"",
                confirm:""
              }));}} style={{flex:1,padding:"10px",borderRadius:10,border:"none",background:mode===m?`linear-gradient(135deg,${T.goldDark},${T.gold})`:"transparent",color:mode===m?"#07070f":T.textMuted,fontSize:13,fontWeight:mode===m?700:400,cursor:"pointer",transition:"all 0.2s"}}>{l}</button>
            ))}
          </div>
          <h2 style={{fontSize:26,fontWeight:500,letterSpacing:"-0.5px",marginBottom:5}}>{mode==="login"?"Welcome back":"Create account"}</h2>
          <div className="sans" style={{fontSize:13,color:T.textMuted,marginBottom:24}}>{mode==="login"?"Sign in to your portfolio":"Your rewards, everywhere."}</div>
          {mode==="signup"&&<Field label="Full Name" error={err.name}><input style={inp} value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Alex Chen"/></Field>}
          <Field label="Email" error={err.email}><input style={inp} type="email" value={form.email} onChange={e=>set("email",e.target.value)} placeholder="you@example.com" onKeyDown={e=>e.key==="Enter"&&submit()}/></Field>
          <Field label="Password" error={err.password}><input style={inp} type="password" value={form.password} onChange={e=>set("password",e.target.value)} placeholder={mode==="signup"?"Min. 6 characters":"Your password"} onKeyDown={e=>e.key==="Enter"&&submit()}/></Field>
          {mode==="signup"&&<Field label="Confirm Password" error={err.confirm}><input style={inp} type="password" value={form.confirm} onChange={e=>set("confirm",e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()}/></Field>}
          <Btn onClick={submit} loading={loading} full style={{marginTop:8}}>{mode==="login"?"Sign In →":"Create Account →"}</Btn>
          {authErr&&<div className="sans" style={{marginTop:12,color:T.red,fontSize:12}}>⚠ {authErr}</div>}
          <div className="sans" style={{marginTop:20,padding:"14px 16px",background:`${T.gold}07`,border:`1px solid ${T.gold}18`,borderRadius:12,fontSize:12,color:T.textMuted,lineHeight:1.6}}>
            <span style={{color:T.gold,fontWeight:600}}>✦ Demo:</span> Any email + 6 char password → full dashboard with live data.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user,setUser]=useState(null);
  const [token,setToken]=useState(()=>localStorage.getItem(STORAGE_KEY)||"");
  const [ready,setReady]=useState(false);

  useEffect(()=>{
    let active=true;
    const boot=async()=>{
      if(!token){setReady(true);return;}
      try{
        const me=await api.me(token);
        if(active) setUser(me);
      }catch{
        localStorage.removeItem(STORAGE_KEY);
        if(active) setToken("");
      }finally{
        if(active) setReady(true);
      }
    };
    boot();
    return()=>{active=false;};
  },[token]);

  const handleAuth=({ token:nextToken, user:nextUser })=>{
    localStorage.setItem(STORAGE_KEY,nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const handleLogout=()=>{
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setToken("");
  };

  if(!ready)return <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:T.bg}}><Spin/></div>;
  return (
    <div style={{fontFamily:"'Cormorant Garamond','Garamond',Georgia,serif",background:T.bg,minHeight:"100vh",color:T.text}}>
      <style>{CSS}</style>
      {!user?<AuthScreen onAuth={handleAuth}/>:<Dashboard user={user} token={token} onLogout={handleLogout}/>}
    </div>
  );
}

function Dashboard({ user, token, onLogout }) {
  const [tab,setTab]=useState("dashboard");
  const [cards,setCards]=useState([]);
  const [loyalty,setLoyalty]=useState([]);
  const [txs,setTxs]=useState([]);
  const [reminders,setReminders]=useState([]);
  const [modal,setModal]=useState(null);
  const [editCard,setEditCard]=useState(null);
  const [editLoyalty,setEditLoyalty]=useState(null);
  const [txFilter,setTxFilter]=useState("All");
  const [toast,setToast]=useState(null);
  const [profileOpen,setProfileOpen]=useState(false);
  const [aiMsgs,setAiMsgs]=useState([]);
  const [aiIn,setAiIn]=useState("");
  const [aiLoading,setAiLoading]=useState(false);
  const [optResult,setOptResult]=useState("");
  const [optLoading,setOptLoading]=useState(false);
  const [calcAmt,setCalcAmt]=useState("");
  const [calcCat,setCalcCat]=useState("Dining");
  const [calcRes,setCalcRes]=useState(null);
  const [calcAI,setCalcAI]=useState("");
  const [calcLoading,setCalcLoading]=useState(false);
  const [plaidLoading,setPlaidLoading]=useState(false);
  const [dataLoading,setDataLoading]=useState(false);
  const [cardForm,setCardForm]=useState({name:"",bank:"",network:"Visa",last4:"",limit:"",pointValue:"0.01",dueDate:"",colorIndex:0,dining:"",travel:"",groceries:"",other:"1x"});
  const [txForm,setTxForm]=useState({merchant:"",category:"Dining",amount:"",date:new Date().toISOString().slice(0,10),cardId:""});
  const [loyaltyForm,setLoyaltyForm]=useState({name:"",type:"Airline",miles:"",expiry:"",emoji:"✦"});
  const [reminderForm,setReminderForm]=useState({label:"",amount:"",dueDate:new Date().toISOString().slice(0,10),recurrence:"Monthly"});
  const aiEnd=useRef(null);
  useEffect(()=>{aiEnd.current?.scrollIntoView({behavior:"smooth"});},[aiMsgs]);

  const notify=msg=>{setToast(msg);setTimeout(()=>setToast(null),3000);};
  const totalPts=cards.reduce((s,c)=>s+(c.points||0),0);
  const totalVal=cards.reduce((s,c)=>s+(c.points||0)*(c.pointValue||0.01),0);
  const totalMiles=loyalty.reduce((s,l)=>s+(l.miles||0),0);
  const monthKey=new Date().toISOString().slice(0,7);
  const monthSpend=txs.filter(t=>String(t.date).startsWith(monthKey)).reduce((s,t)=>s+Math.abs(t.amount||0),0);
  const dueSoon=reminders.filter(r=>!r.done&&daysUntil(r.dueDate)<=14&&daysUntil(r.dueDate)>=0);

  const loadAll=async()=>{
    setDataLoading(true);
    try{
      const [cardsRes,loyaltyRes,txRes,reminderRes]=await Promise.all([
        api.cards(token),
        api.loyalty(token),
        api.transactions(token),
        api.reminders(token)
      ]);
      setCards(cardsRes.map(normalizeCard));
      setLoyalty(loyaltyRes.map(p=>({...p,expiry:p.expiry||"Never"})));
      setTxs(txRes);
      setReminders(reminderRes);
    }catch(error){
      notify(error.message||"Failed to load data");
    }finally{
      setDataLoading(false);
    }
  };

  useEffect(()=>{if(token)loadAll();},[token]);

  useEffect(()=>{
    if(modal!=="addCard")return;
    if(editCard){
      setCardForm({
        name:editCard.name,
        bank:editCard.bank,
        network:editCard.network,
        last4:editCard.last4,
        limit:String(editCard.limit||""),
        pointValue:String(editCard.pointValue||0.01),
        dueDate:editCard.dueDate?String(editCard.dueDate).slice(0,10):"",
        colorIndex:Math.max(0,CARD_COLORS.findIndex(c=>c[0]===editCard.color?.[0]&&c[1]===editCard.color?.[1])),
        dining:editCard.categories?.Dining||"",
        travel:editCard.categories?.Travel||"",
        groceries:editCard.categories?.Groceries||"",
        other:editCard.categories?.Other||"1x"
      });
      return;
    }
    setCardForm({name:"",bank:"",network:"Visa",last4:"",limit:"",pointValue:"0.01",dueDate:"",colorIndex:0,dining:"",travel:"",groceries:"",other:"1x"});
  },[modal,editCard]);

  useEffect(()=>{
    if(modal!=="addTx")return;
    setTxForm({merchant:"",category:"Dining",amount:"",date:new Date().toISOString().slice(0,10),cardId:""});
  },[modal]);

  useEffect(()=>{
    if(modal!=="addLoyalty")return;
    if(editLoyalty){
      setLoyaltyForm({
        name:editLoyalty.name,
        type:editLoyalty.type,
        miles:String(editLoyalty.miles||""),
        expiry:editLoyalty.expiry&&editLoyalty.expiry!=="Never"?String(editLoyalty.expiry).slice(0,10):"",
        emoji:editLoyalty.emoji||"✦"
      });
      return;
    }
    setLoyaltyForm({name:"",type:"Airline",miles:"",expiry:"",emoji:"✦"});
  },[modal,editLoyalty]);

  useEffect(()=>{
    if(modal!=="addReminder")return;
    setReminderForm({label:"",amount:"",dueDate:new Date().toISOString().slice(0,10),recurrence:"Monthly"});
  },[modal]);

  const syncPlaid=async()=>{
    setPlaidLoading(true);
    try{
      const res=await api.syncPlaid(token);
      await loadAll();
      notify(`✓ Synced ${res.added} new transactions from Plaid`);
    }catch(error){
      notify(error.message||"Unable to sync Plaid");
    }finally{
      setPlaidLoading(false);
    }
  };

  const sendAI=async()=>{
    if(!aiIn.trim()||aiLoading)return;
    const msg=aiIn.trim();setAiIn("");setAiMsgs(m=>[...m,{role:"user",content:msg}]);setAiLoading(true);
    try{
      const res=await api.aiChat(token,{ message:msg });
      setAiMsgs(m=>[...m,{role:"assistant",content:res.reply}]);
    }catch{
      setAiMsgs(m=>[...m,{role:"assistant",content:"Connection issue. Try again."}]);
    }
    setAiLoading(false);
  };

  const runOpt=async()=>{
    setOptLoading(true);
    try{
      const r=await api.aiOptimize(token);
      setOptResult(r.result);
    }catch{
      setOptResult("Unable to generate. Please try again.");
    }
    setOptLoading(false);
  };

  const runCalc=async()=>{
    if(!calcAmt)return;
    const amt=parseFloat(calcAmt);
    const res=cards.map(card=>{const mult=parseFloat((card.categories?.[calcCat]||card.categories?.Other||"1x").replace("x",""))||1;const pts=Math.floor(amt*mult);return{card,mult,pts,val:(pts*(card.pointValue||0.01)).toFixed(2)};}).sort((a,b)=>b.pts-a.pts);
    setCalcRes(res);setCalcAI("");
    if(res.length>0){setCalcLoading(true);try{const t=await api.aiCalcTip(token,{amount:amt,category:calcCat,bestCardName:res[0]?.card?.name,multiplier:res[0]?.mult});setCalcAI(t.tip);}catch{}setCalcLoading(false);}
  };

  const TABS=[{id:"dashboard",icon:"⬡",label:"Overview"},{id:"cards",icon:"▣",label:"Cards"},{id:"loyalty",icon:"✦",label:"Loyalty"},{id:"transactions",icon:"⇄",label:"Activity"},{id:"optimize",icon:"◈",label:"Optimize"},{id:"reminders",icon:"◎",label:"Reminders"}];

  return (
    <div style={{position:"relative",minHeight:"100vh"}}>
      <div style={{position:"fixed",top:-200,left:-200,width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(212,175,55,0.035),transparent)",pointerEvents:"none",zIndex:0}}/>
      {toast&&<div className="sans fade" style={{position:"fixed",bottom:32,right:24,background:"rgba(10,35,20,0.97)",border:"1px solid rgba(52,211,153,0.3)",color:T.green,padding:"13px 20px",borderRadius:14,fontSize:13,fontWeight:500,zIndex:9999,boxShadow:"0 20px 60px rgba(0,0,0,0.5)",backdropFilter:"blur(20px)"}}>✓ {toast}</div>}

      <div style={{background:"rgba(7,7,15,0.95)",backdropFilter:"blur(24px)",borderBottom:`1px solid ${T.border}`,position:"sticky",top:0,zIndex:100}}>
        <div style={{maxWidth:1260,margin:"0 auto",padding:"0 24px",display:"flex",alignItems:"stretch",height:56}}>
          <div style={{display:"flex",alignItems:"center",gap:12,paddingRight:22,borderRight:`1px solid ${T.border}`,minWidth:155}}>
            <div style={{width:32,height:32,background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,boxShadow:"0 0 14px rgba(212,175,55,0.22)"}}>◈</div>
            <div><div style={{fontSize:17,fontWeight:600,lineHeight:1}}>SaveSage</div><div className="sans" style={{fontSize:8,color:T.gold,letterSpacing:"2.5px",textTransform:"uppercase",marginTop:2}}>Intelligence</div></div>
          </div>
          <div style={{display:"flex",flex:1,overflow:"hidden"}}>
            {TABS.map(t=>(
              <div key={t.id} className={`tab-u ${tab===t.id?"tab-active":""} sans`} onClick={()=>setTab(t.id)} style={{display:"flex",alignItems:"center",gap:6,padding:"0 15px",fontSize:12,fontWeight:500,color:tab===t.id?T.text:T.textMuted,whiteSpace:"nowrap"}}>
                <span style={{fontSize:12,color:tab===t.id?T.gold:T.textDim}}>{t.icon}</span>{t.label}
                {t.id==="transactions"&&<span className="plaid sans" style={{marginLeft:4}}>PLAID</span>}
                {t.id==="reminders"&&dueSoon.length>0&&<div style={{width:5,height:5,borderRadius:"50%",background:T.red,marginLeft:2}}/>}
              </div>
            ))}
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,paddingLeft:18,borderLeft:`1px solid ${T.border}`}}>
            <Btn v="subtle" onClick={syncPlaid} loading={plaidLoading} style={{fontSize:11,padding:"7px 13px",borderRadius:9}}>↻ Sync Plaid</Btn>
            <Btn onClick={()=>setModal("aiChat")} style={{padding:"8px 15px",fontSize:12,borderRadius:10}}>✦ Ask AI</Btn>
            <div style={{position:"relative"}}>
              <div onClick={()=>setProfileOpen(!profileOpen)} style={{width:33,height:33,borderRadius:"50%",background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#07070f",cursor:"pointer",border:`2px solid ${profileOpen?T.gold:"transparent"}`,transition:"border 0.2s"}}>{initials(user.name)}</div>
              {profileOpen&&(<><div style={{position:"fixed",inset:0,zIndex:150}} onClick={()=>setProfileOpen(false)}/><div className="fade" style={{position:"absolute",right:0,top:"calc(100% + 10px)",background:"#0c0c1a",border:`1px solid ${T.borderGold}`,borderRadius:16,padding:"6px",minWidth:200,boxShadow:"0 20px 60px rgba(0,0,0,0.6)",zIndex:200}}><div style={{padding:"12px 16px 13px",borderBottom:`1px solid ${T.border}`,marginBottom:6}}><div style={{fontSize:14,fontWeight:600}}>{user.name}</div><div className="sans" style={{fontSize:11,color:T.textMuted,marginTop:3}}>{user.email}</div><div className="sans" style={{fontSize:9,color:T.gold,marginTop:5,textTransform:"uppercase",letterSpacing:"1px"}}>Pro Plan · 🔔 Alerts On</div></div>{[{i:"⚙",l:"Account Settings",a:()=>{setModal("account");setProfileOpen(false);}},{i:"⬇",l:"Export CSV",a:()=>{notify("CSV exported!");setProfileOpen(false);}}].map((item,i)=><div key={i} className="sans" onClick={item.a} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 16px",borderRadius:10,fontSize:12,color:T.textMuted,cursor:"pointer"}} onMouseOver={e=>{e.currentTarget.style.background=T.surface;e.currentTarget.style.color=T.text;}} onMouseOut={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color=T.textMuted;}}><span style={{color:T.gold}}>{item.i}</span>{item.l}</div>)}<div style={{borderTop:`1px solid ${T.border}`,marginTop:6,paddingTop:6}}><div className="sans" onClick={()=>{setProfileOpen(false);onLogout();}} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 16px",borderRadius:10,fontSize:12,color:T.red,cursor:"pointer"}} onMouseOver={e=>e.currentTarget.style.background="rgba(248,113,113,0.07)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}><span>⬡</span>Sign Out</div></div></div></>)}
            </div>
          </div>
        </div>
      </div>

      <div style={{maxWidth:1260,margin:"0 auto",padding:"32px 24px",position:"relative",zIndex:1}}>
        {dataLoading&&<div className="sans" style={{fontSize:12,color:T.textDim,marginBottom:12}}>Loading your data…</div>}

        {tab==="dashboard"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28}}>
              <div className="fade"><div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:10}}>Welcome back</div><h1 style={{fontSize:42,fontWeight:400,letterSpacing:"-1.5px",lineHeight:1}}>{user.name.split(" ")[0]}<span style={{color:T.textDim}}>.</span></h1><p className="sans" style={{color:T.textMuted,fontSize:13,marginTop:8}}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</p></div>
              <Btn onClick={runOpt} loading={optLoading} style={{fontSize:12,padding:"10px 20px"}}>◈ AI Analysis</Btn>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:22}}>
              {[{label:"Total Points",val:totalPts.toLocaleString(),sub:`≈ $${totalVal.toFixed(0)} value`,icon:"◈",color:T.gold},{label:"Loyalty Miles",val:totalMiles.toLocaleString(),sub:`${loyalty.length} programs`,icon:"✦",color:T.blue},{label:"Month Spend",val:`$${monthSpend.toFixed(0)}`,sub:`${txs.filter(t=>String(t.date).startsWith(monthKey)).length} transactions`,icon:"⇄",color:T.green},{label:"Active Cards",val:cards.length,sub:"earning rewards",icon:"▣",color:T.purple}].map((s,i)=>(
                <Glass key={i} hover style={{padding:"20px 22px"}}><div className={`fade s${i+1}`}><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}><div className="sans" style={{fontSize:9,color:T.textMuted,textTransform:"uppercase",letterSpacing:"1.5px"}}>{s.label}</div><div style={{width:26,height:26,borderRadius:7,background:`${s.color}14`,border:`1px solid ${s.color}26`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:s.color}}>{s.icon}</div></div><div style={{fontSize:28,fontWeight:600,color:s.color,letterSpacing:"-1px",marginBottom:4}}>{s.val}</div><div className="sans" style={{fontSize:10,color:T.textDim}}>{s.sub}</div></div></Glass>
              ))}
            </div>
            {(optLoading||optResult)&&<Glass gold style={{padding:"22px 26px",marginBottom:20}} hover={false}><div style={{display:"flex",alignItems:"center",gap:11,marginBottom:13}}><div style={{width:30,height:30,background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>✦</div><div><div style={{fontSize:14,fontWeight:600}}>AI Portfolio Analysis</div><div className="sans" style={{fontSize:11,color:T.textMuted}}>SaveSage AI · Personalized insights</div></div></div><GL style={{marginBottom:13}}/>{optLoading?<div className="sans pulse" style={{color:T.textMuted,fontSize:13}}>Analyzing your portfolio…</div>:<div className="sans" style={{fontSize:13,lineHeight:1.85,color:"rgba(240,237,232,0.62)",whiteSpace:"pre-wrap"}}>{optResult}</div>}</Glass>}
            <div style={{display:"grid",gridTemplateColumns:"1.15fr 0.85fr",gap:18}}>
              <Glass style={{padding:"22px 24px"}} hover={false}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><div style={{fontSize:15,fontWeight:500}}>Cards</div><button className="sans" onClick={()=>setTab("cards")} style={{background:"none",border:"none",color:T.gold,cursor:"pointer",fontSize:12,fontWeight:500}}>All →</button></div><GL style={{marginBottom:16}}/>{cards.slice(0,4).map((c,i)=><div key={c.id} style={{display:"flex",alignItems:"center",gap:12,padding:"11px 0",borderBottom:i<3?`1px solid ${T.border}`:"none"}}><div style={{width:44,height:27,borderRadius:7,background:`linear-gradient(135deg,${c.color[0]},${c.color[1]})`,flexShrink:0}}/><div style={{flex:1}}><div className="sans" style={{fontSize:13,fontWeight:600}}>{c.name}</div><div className="sans" style={{fontSize:10,color:T.textDim}}>{c.bank} · ···· {c.last4}</div></div><div style={{textAlign:"right"}}><div className="sans" style={{fontSize:13,fontWeight:600,color:T.gold}}>{c.points.toLocaleString()}</div><div className="sans" style={{fontSize:9,color:T.textDim}}>pts</div></div></div>)}</Glass>
              <Glass style={{padding:"22px 24px"}} hover={false}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><div style={{display:"flex",alignItems:"center",gap:8}}><div style={{fontSize:15,fontWeight:500}}>Activity</div><span className="plaid sans">PLAID</span></div><button className="sans" onClick={()=>setTab("transactions")} style={{background:"none",border:"none",color:T.gold,cursor:"pointer",fontSize:12,fontWeight:500}}>All →</button></div><GL style={{marginBottom:16}}/>{txs.slice(0,5).map((tx,i)=><div key={tx.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:i<4?`1px solid ${T.border}`:"none"}}><div style={{width:34,height:34,borderRadius:9,background:"rgba(255,255,255,0.04)",border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,position:"relative"}}>{catIcon(tx.category)}{tx.source==="plaid"&&<div style={{position:"absolute",bottom:-2,right:-2,width:11,height:11,borderRadius:"50%",background:"#00a27a",border:`1.5px solid ${T.bg}`,fontSize:7,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontFamily:"'DM Sans',sans-serif",fontWeight:700}}>P</div>}</div><div style={{flex:1,minWidth:0}}><div className="sans" style={{fontSize:13,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{tx.merchant}</div><div className="sans" style={{fontSize:10,color:T.textDim}}>{fmt(tx.date)}</div></div><div style={{textAlign:"right",flexShrink:0}}><div className="sans" style={{fontSize:13,fontWeight:600}}>${Math.abs(tx.amount)}</div>{tx.pointsEarned>0&&<div className="sans" style={{fontSize:9,color:T.green}}>+{tx.pointsEarned}</div>}</div></div>)}</Glass>
            </div>
            {reminders.filter(r=>!r.done).length>0&&<Glass style={{padding:"20px 24px",marginTop:18}} hover={false}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><div style={{fontSize:14,fontWeight:500}}>Upcoming Bills</div><button className="sans" onClick={()=>setTab("reminders")} style={{background:"none",border:"none",color:T.gold,cursor:"pointer",fontSize:12}}>Manage →</button></div><GL style={{marginBottom:14}}/><div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>{reminders.filter(r=>!r.done).map(r=>{const d=daysUntil(r.dueDate);const urg=d<=7;return<div key={r.id} style={{background:urg?"rgba(248,113,113,0.05)":"rgba(255,255,255,0.02)",border:`1px solid ${urg?"rgba(248,113,113,0.18)":T.border}`,borderRadius:12,padding:"13px 15px"}}><div className="sans" style={{fontSize:12,fontWeight:600,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.label}</div><div className="sans" style={{fontSize:10,color:T.textDim,marginBottom:7}}>{fmt(r.dueDate)} · ${r.amount.toLocaleString()}</div><div className="sans" style={{fontSize:10,fontWeight:700,color:urg?T.red:T.green}}>{d<=0?"Overdue!":d<=7?`${d}d left`:`${d} days`}</div></div>;})}</div></Glass>}
          </div>
        )}

        {tab==="cards"&&(
          <div className="fade">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28}}><div><div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:10}}>Portfolio</div><h1 style={{fontSize:36,fontWeight:400,letterSpacing:"-0.8px"}}>My Cards</h1><p className="sans" style={{color:T.textMuted,fontSize:12,marginTop:7}}>{cards.length} cards · ${totalVal.toFixed(0)} est. value</p></div><div style={{display:"flex",gap:10}}><Btn v="ghost" onClick={()=>setModal("rewards")} style={{fontSize:11,padding:"9px 16px"}}>🧮 Calculator</Btn><Btn onClick={()=>setModal("addCard")} style={{fontSize:11,padding:"9px 18px"}}>+ Add Card</Btn></div></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:22}}>
              {cards.map((card,i)=>{
                const util=card.limit?Math.min(100,(card.spent/card.limit)*100):0;
                return(
                  <div key={card.id} className={`fade s${i+1}`}>
                    <div className="cc" style={{borderRadius:18,padding:"22px 24px",background:`linear-gradient(135deg,${card.color[0]},${card.color[1]})`,boxShadow:`0 16px 50px ${card.color[0]}90`,marginBottom:13,position:"relative",overflow:"hidden",minHeight:175,transition:"transform 0.28s"}}>
                      <div style={{position:"absolute",inset:0,background:"linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.05) 50%,transparent 60%)",pointerEvents:"none"}}/>
                      <div style={{position:"relative",zIndex:1}}><div style={{display:"flex",justifyContent:"space-between"}}><div><div style={{fontSize:9,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"2.5px",fontFamily:"'DM Sans',sans-serif"}}>{card.bank}</div><div style={{fontSize:18,fontWeight:600,marginTop:3}}>{card.name}</div></div><div style={{fontSize:9,background:"rgba(255,255,255,0.1)",padding:"3px 9px",borderRadius:6,color:"rgba(255,255,255,0.65)",fontFamily:"'DM Sans',sans-serif"}}>{card.network}</div></div><div style={{marginTop:26,fontSize:14,letterSpacing:"4px",color:"rgba(255,255,255,0.6)",fontFamily:"'DM Sans',sans-serif"}}>···· ···· ···· {card.last4}</div><div style={{display:"flex",justifyContent:"space-between",marginTop:16,alignItems:"flex-end"}}><div><div style={{fontSize:8,color:"rgba(255,255,255,0.33)",textTransform:"uppercase",letterSpacing:"1.5px",fontFamily:"'DM Sans',sans-serif"}}>Points</div><div style={{fontSize:20,fontWeight:600}}>{card.points.toLocaleString()}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:8,color:"rgba(255,255,255,0.33)",textTransform:"uppercase",letterSpacing:"1.5px",fontFamily:"'DM Sans',sans-serif"}}>Est. Value</div><div style={{fontSize:15,fontWeight:500,fontFamily:"'DM Sans',sans-serif"}}>${(card.points*card.pointValue).toFixed(0)}</div></div></div></div>
                    </div>
                    <Glass style={{padding:"18px 20px"}} hover={false}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span className="sans" style={{fontSize:10,color:T.textMuted}}>Utilization · ${card.spent.toLocaleString()} / ${card.limit.toLocaleString()}</span><span className="sans" style={{fontSize:10,fontWeight:700,color:util>80?T.red:util>50?"#FBBF24":T.green}}>{util.toFixed(0)}%</span></div>
                      <div style={{height:3,background:"rgba(255,255,255,0.07)",borderRadius:2,marginBottom:13,overflow:"hidden"}}><div style={{height:"100%",width:`${util}%`,background:`linear-gradient(90deg,${T.gold},${T.goldLight})`,borderRadius:2}}/></div>
                      {card.dueDate&&<div className="sans" style={{fontSize:10,color:T.textMuted,marginBottom:11}}>Due <span style={{color:T.text,fontWeight:500}}>{fmt(card.dueDate)}</span><span style={{color:T.red,fontWeight:700}}> · {daysUntil(card.dueDate)}d</span></div>}
                      <div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:12}}>{Object.entries(card.categories).map(([cat,mult])=><span key={cat} className="sans" style={{background:`${T.gold}09`,border:`1px solid ${T.gold}20`,color:T.textMuted,fontSize:9,padding:"2px 9px",borderRadius:20}}><span style={{color:T.gold,fontWeight:700}}>{mult}</span> {cat}</span>)}</div>
                      <GL style={{marginBottom:12}}/>
                      <div style={{display:"flex",gap:7}}><Btn v="ghost" onClick={()=>{setEditCard(card);setModal("addCard");}} style={{flex:1,fontSize:10,padding:"7px"}}>✏ Edit</Btn><Btn v="danger" onClick={async()=>{if(confirm("Remove?")){await api.deleteCard(token,card.id);await loadAll();notify("Card removed");}}} style={{flex:1,fontSize:10,padding:"7px"}}>✕ Remove</Btn></div>
                    </Glass>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab==="loyalty"&&(
          <div className="fade">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28}}><div><div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:10}}>Programs</div><h1 style={{fontSize:36,fontWeight:400,letterSpacing:"-0.8px"}}>Loyalty</h1><p className="sans" style={{color:T.textMuted,fontSize:12,marginTop:7}}>{totalMiles.toLocaleString()} total miles & points</p></div><div style={{display:"flex",gap:10}}><Btn v="ghost" onClick={()=>setModal("transfer")} style={{fontSize:11,padding:"9px 16px"}}>⇄ Transfer</Btn><Btn onClick={()=>setModal("addLoyalty")} style={{fontSize:11,padding:"9px 18px"}}>+ Add Program</Btn></div></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:18}}>
              {loyalty.map((prog,i)=>{const days=prog.expiry!=="Never"?daysUntil(prog.expiry):null;const exp=days!==null&&days<90;return(
                <Glass key={prog.id} hover style={{padding:"22px 24px",border:exp?`1px solid rgba(248,113,113,0.2)`:undefined}}>
                  <div className={`fade s${i+1}`}><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}><div style={{fontSize:32}}>{prog.emoji}</div><span className="sans" style={{fontSize:9,background:prog.type==="Airline"?"rgba(96,165,250,0.1)":"rgba(212,175,55,0.1)",color:prog.type==="Airline"?T.blue:T.gold,border:`1px solid ${prog.type==="Airline"?"rgba(96,165,250,0.2)":"rgba(212,175,55,0.2)"}`,padding:"2px 9px",borderRadius:20,fontWeight:600,textTransform:"uppercase"}}>{prog.type}</span></div><div style={{fontSize:14,fontWeight:500,marginBottom:3}}>{prog.name}</div><div style={{fontSize:28,fontWeight:600,color:T.gold,letterSpacing:"-1.5px",margin:"7px 0 3px"}}>{prog.miles.toLocaleString()}</div><div className="sans" style={{fontSize:10,color:T.textDim,marginBottom:14}}>miles / points</div><GL style={{marginBottom:13}}/><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div className="sans" style={{fontSize:9,color:T.textDim,textTransform:"uppercase",letterSpacing:"1px"}}>Expires</div><div className="sans" style={{fontSize:11,fontWeight:600,color:exp?T.red:prog.expiry==="Never"?T.green:T.textMuted,marginTop:3}}>{prog.expiry==="Never"?"Never":fmt(prog.expiry)}{exp&&` · ${days}d`}</div></div><div style={{display:"flex",gap:6}}><Btn v="ghost" style={{fontSize:10,padding:"6px 11px"}} onClick={()=>{setEditLoyalty(prog);setModal("addLoyalty");}}>Edit</Btn><Btn v="danger" onClick={async()=>{if(confirm("Remove?")){await api.deleteLoyalty(token,prog.id);await loadAll();notify("Removed");}}} style={{fontSize:10,padding:"6px 11px"}}>✕</Btn></div></div></div>
                </Glass>
              );})}
            </div>
          </div>
        )}

        {tab==="transactions"&&(
          <div className="fade">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28}}><div><div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:10}}>History</div><h1 style={{fontSize:36,fontWeight:400,letterSpacing:"-0.8px"}}>Activity</h1><p className="sans" style={{color:T.textMuted,fontSize:12,marginTop:7}}>{txs.length} transactions · {txs.filter(t=>t.source==="plaid").length} via Plaid</p></div><div style={{display:"flex",gap:10}}><Btn v="subtle" onClick={syncPlaid} loading={plaidLoading} style={{fontSize:11,padding:"9px 16px",background:"linear-gradient(135deg,#004d3c,#00a27a)",color:"#fff"}}>↻ Sync Plaid</Btn><Btn onClick={()=>setModal("addTx")} style={{fontSize:11,padding:"9px 16px"}}>+ Manual</Btn></div></div>
            <div style={{display:"flex",gap:7,marginBottom:20,flexWrap:"wrap"}}>{["All",...CATEGORIES].map(f=><button key={f} className="sans" onClick={()=>setTxFilter(f)} style={{padding:"6px 13px",borderRadius:20,border:`1px solid ${txFilter===f?T.gold:T.border}`,background:txFilter===f?`${T.gold}14`:"transparent",color:txFilter===f?T.gold:T.textMuted,fontSize:11,cursor:"pointer",fontWeight:txFilter===f?600:400,transition:"all 0.18s"}}>{f}</button>)}</div>
            <Glass style={{padding:"6px 0"}} hover={false}>
              {txs.filter(t=>txFilter==="All"||t.category===txFilter).map((tx,i,arr)=>{const card=cards.find(c=>c.id===tx.cardId);return(
                <div key={tx.id} className="row" style={{display:"flex",alignItems:"center",gap:14,padding:"12px 20px",borderBottom:i<arr.length-1?`1px solid ${T.border}`:"none",transition:"background 0.15s"}}>
                  <div style={{width:38,height:38,borderRadius:10,background:"rgba(255,255,255,0.04)",border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0,position:"relative"}}>{catIcon(tx.category)}{tx.source==="plaid"&&<div style={{position:"absolute",bottom:-2,right:-2,width:12,height:12,borderRadius:"50%",background:"#00a27a",border:`1.5px solid ${T.bg}`,fontSize:7,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontFamily:"'DM Sans',sans-serif",fontWeight:700}}>P</div>}</div>
                  <div style={{flex:1,minWidth:0}}><div className="sans" style={{fontSize:13,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{tx.merchant}</div><div className="sans" style={{fontSize:10,color:T.textDim,marginTop:2}}>{tx.category} · {fmt(tx.date)}{card?` · ${card.name}`:""}</div></div>
                  <div style={{textAlign:"right",flexShrink:0}}><div className="sans" style={{fontSize:13,fontWeight:600}}>${parseFloat(tx.amount).toFixed(2)}</div>{tx.pointsEarned>0&&<div className="sans" style={{fontSize:9,color:T.green}}>+{tx.pointsEarned} pts</div>}</div>
                  <button onClick={async()=>{await api.deleteTransaction(token,tx.id);await loadAll();notify("Deleted");}} style={{background:"none",border:"none",cursor:"pointer",color:T.textDim,fontSize:13,padding:"4px"}} onMouseOver={e=>e.currentTarget.style.color=T.red} onMouseOut={e=>e.currentTarget.style.color=T.textDim}>✕</button>
                </div>
              );})}
            </Glass>
          </div>
        )}

        {tab==="optimize"&&(
          <div className="fade">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28}}><div><div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:10}}>AI-Powered</div><h1 style={{fontSize:36,fontWeight:400,letterSpacing:"-0.8px"}}>Optimize</h1><p className="sans" style={{color:T.textMuted,fontSize:12,marginTop:7}}>SaveSage AI · Personalized to your portfolio</p></div><Btn onClick={runOpt} loading={optLoading} style={{fontSize:11,padding:"9px 18px"}}>◈ Refresh</Btn></div>
            <Glass style={{padding:"24px 26px",marginBottom:18}} hover={false}>
              <div style={{fontSize:14,fontWeight:500,marginBottom:4}}>Rewards Calculator</div>
              <div className="sans" style={{fontSize:12,color:T.textMuted,marginBottom:18}}>Find which card earns the most for any purchase</div>
              <GL style={{marginBottom:18}}/>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr auto",gap:14,alignItems:"end"}}>
                <Field label="Amount ($)"><input type="number" style={inp} placeholder="0.00" value={calcAmt} onChange={e=>setCalcAmt(e.target.value)}/></Field>
                <Field label="Category"><select style={sel} value={calcCat} onChange={e=>setCalcCat(e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field>
                <Btn onClick={runCalc} loading={calcLoading} style={{marginBottom:16,padding:"11px 20px",fontSize:12}}>Calculate</Btn>
              </div>
              {calcRes&&(<>{calcRes.map((r,i)=><div key={r.card.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:i<calcRes.length-1?`1px solid ${T.border}`:"none"}}><div style={{width:38,height:23,borderRadius:6,background:`linear-gradient(135deg,${r.card.color[0]},${r.card.color[1]})`,flexShrink:0}}/><div style={{flex:1}}><div className="sans" style={{fontSize:12,fontWeight:500}}>{r.card.name}</div><div className="sans" style={{fontSize:10,color:T.textDim}}>{r.mult}x on {calcCat}</div></div><div className="sans" style={{fontSize:13,fontWeight:700,color:i===0?T.gold:T.textMuted}}>{r.pts.toLocaleString()} pts</div>{i===0&&<span className="sans" style={{fontSize:8,background:`${T.gold}14`,border:`1px solid ${T.gold}26`,color:T.gold,padding:"2px 8px",borderRadius:20,fontWeight:700}}>BEST</span>}</div>)}{calcAI&&!calcLoading&&<div style={{marginTop:14,background:`${T.gold}06`,border:`1px solid ${T.gold}16`,borderRadius:12,padding:"13px 15px"}}><div className="sans" style={{fontSize:9,color:T.gold,fontWeight:700,marginBottom:6,textTransform:"uppercase",letterSpacing:"1.5px"}}>✦ AI Insight</div><div className="sans" style={{fontSize:12,lineHeight:1.7,color:"rgba(240,237,232,0.6)"}}>{calcAI}</div></div>}</>) }
            </Glass>
            <Glass gold style={{padding:"26px 28px"}} hover={false}>
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}><div style={{width:36,height:36,background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17}}>✦</div><div><div style={{fontSize:15,fontWeight:600}}>Full Portfolio Analysis</div><div className="sans" style={{fontSize:11,color:T.textMuted}}>SaveSage AI · Refreshed on demand</div></div></div>
              <GL style={{marginBottom:16}}/>
              {optLoading?<div className="sans pulse" style={{color:T.textMuted,fontSize:13}}>Analyzing your portfolio…</div>:optResult?<div className="sans" style={{fontSize:13,lineHeight:1.85,color:"rgba(240,237,232,0.6)",whiteSpace:"pre-wrap"}}>{optResult}</div>:<div style={{textAlign:"center",padding:"22px 0"}}><div className="sans" style={{color:T.textMuted,fontSize:13,lineHeight:1.7,marginBottom:20}}>Get a personalized analysis of your card portfolio, earn rates, and redemption strategy powered by SaveSage AI.</div><Btn onClick={runOpt}>Run Analysis</Btn></div>}
            </Glass>
          </div>
        )}

        {tab==="reminders"&&(
          <div className="fade">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28}}><div><div className="sans" style={{fontSize:10,color:T.gold,letterSpacing:"3px",textTransform:"uppercase",marginBottom:10}}>Bills</div><h1 style={{fontSize:36,fontWeight:400,letterSpacing:"-0.8px"}}>Reminders</h1><p className="sans" style={{color:T.textMuted,fontSize:12,marginTop:7}}>{reminders.filter(r=>!r.done).length} upcoming · 🔔 Push enabled</p></div><Btn onClick={()=>setModal("addReminder")} style={{fontSize:11,padding:"9px 18px"}}>+ Add Reminder</Btn></div>
            <div style={{display:"grid",gap:11}}>
              {[...reminders].sort((a,b)=>new Date(a.dueDate)-new Date(b.dueDate)).map(r=>{const d=daysUntil(r.dueDate);const urg=!r.done&&d<=7&&d>=0;const ov=!r.done&&d<0;return(
                <Glass key={r.id} style={{padding:"18px 22px",opacity:r.done?0.5:1,border:urg||ov?`1px solid rgba(248,113,113,0.22)`:undefined}} hover={false}>
                  <div style={{display:"flex",alignItems:"center",gap:14}}>
                    <div style={{width:42,height:42,borderRadius:12,background:r.done?"rgba(255,255,255,0.03)":urg||ov?"rgba(248,113,113,0.07)":"rgba(212,175,55,0.07)",border:`1px solid ${r.done?T.border:urg||ov?"rgba(248,113,113,0.2)":T.borderGold}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{r.done?"✅":urg||ov?"⚠️":"◎"}</div>
                    <div style={{flex:1}}><div style={{fontSize:15,fontWeight:500,textDecoration:r.done?"line-through":"none",color:r.done?T.textDim:T.text}}>{r.label}</div><div className="sans" style={{fontSize:11,color:T.textDim,marginTop:4}}>{fmt(r.dueDate)} · ${r.amount.toLocaleString()} · {r.recurrence}</div>{!r.done&&<div className="sans" style={{fontSize:11,fontWeight:700,marginTop:4,color:ov?T.red:urg?T.red:T.green}}>{ov?`${Math.abs(d)}d overdue`:d===0?"Due today!":d<=7?`${d}d remaining`:`${d} days away`}</div>}</div>
                    <div style={{display:"flex",gap:7}}>{!r.done&&<Btn onClick={async()=>{await api.updateReminder(token,r.id,{done:true});await loadAll();notify("Marked paid ✓");}} style={{fontSize:11,padding:"8px 14px"}}>✓ Paid</Btn>}<Btn v="danger" onClick={async()=>{if(confirm("Delete?")){await api.deleteReminder(token,r.id);await loadAll();notify("Deleted");}}} style={{fontSize:11,padding:"8px 12px"}}>✕</Btn></div>
                  </div>
                </Glass>
              );})}
            </div>
          </div>
        )}
      </div>

      {modal==="addCard"&&(
        <Modal title={editCard?"Edit Card":"Add Credit Card"} onClose={()=>{setModal(null);setEditCard(null);}}>
          <div className="sans" style={{color:T.textMuted,fontSize:13,lineHeight:1.7,marginBottom:18}}>Add your card details — name, bank, earn rates, credit limit, and due date. Points are calculated automatically from earn rates.</div>
          <Field label="Card Name"><input style={inp} value={cardForm.name} onChange={e=>setCardForm(f=>({...f,name:e.target.value}))} placeholder="Sapphire Reserve"/></Field>
          <Field label="Bank"><input style={inp} value={cardForm.bank} onChange={e=>setCardForm(f=>({...f,bank:e.target.value}))} placeholder="Chase"/></Field>
          <Field label="Network"><select style={sel} value={cardForm.network} onChange={e=>setCardForm(f=>({...f,network:e.target.value}))}><option>Visa</option><option>Mastercard</option><option>Amex</option><option>Discover</option></select></Field>
          <Field label="Last 4"><input style={inp} value={cardForm.last4} onChange={e=>setCardForm(f=>({...f,last4:e.target.value.slice(0,4)}))} placeholder="1234"/></Field>
          <Field label="Credit Limit ($)"><input type="number" style={inp} value={cardForm.limit} onChange={e=>setCardForm(f=>({...f,limit:e.target.value}))} placeholder="15000"/></Field>
          <Field label="Point Value ($)"><input type="number" step="0.001" style={inp} value={cardForm.pointValue} onChange={e=>setCardForm(f=>({...f,pointValue:e.target.value}))} placeholder="0.01"/></Field>
          <Field label="Due Date"><input type="date" style={inp} value={cardForm.dueDate} onChange={e=>setCardForm(f=>({...f,dueDate:e.target.value}))}/></Field>
          <Field label="Category Multipliers"><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><input style={inp} value={cardForm.dining} onChange={e=>setCardForm(f=>({...f,dining:e.target.value}))} placeholder="Dining (e.g. 3x)"/><input style={inp} value={cardForm.travel} onChange={e=>setCardForm(f=>({...f,travel:e.target.value}))} placeholder="Travel (e.g. 5x)"/><input style={inp} value={cardForm.groceries} onChange={e=>setCardForm(f=>({...f,groceries:e.target.value}))} placeholder="Groceries (e.g. 4x)"/><input style={inp} value={cardForm.other} onChange={e=>setCardForm(f=>({...f,other:e.target.value}))} placeholder="Other (e.g. 1x)"/></div></Field>
          <Field label="Card Style"><select style={sel} value={cardForm.colorIndex} onChange={e=>setCardForm(f=>({...f,colorIndex:Number(e.target.value)}))}>{CARD_COLORS.map((c,i)=><option key={c[0]} value={i}>{`Theme ${i+1}`}</option>)}</select></Field>
          <Btn onClick={async()=>{
            const categories={};
            if(cardForm.dining) categories.Dining=cardForm.dining;
            if(cardForm.travel) categories.Travel=cardForm.travel;
            if(cardForm.groceries) categories.Groceries=cardForm.groceries;
            if(cardForm.other) categories.Other=cardForm.other;
            const payload={
              name:cardForm.name,
              bank:cardForm.bank,
              network:cardForm.network,
              last4:cardForm.last4,
              limit:cardForm.limit,
              pointValue:cardForm.pointValue,
              dueDate:cardForm.dueDate,
              colorA:CARD_COLORS[cardForm.colorIndex][0],
              colorB:CARD_COLORS[cardForm.colorIndex][1],
              categories
            };
            if(editCard){
              await api.updateCard(token,editCard.id,payload);
            }else{
              await api.addCard(token,payload);
            }
            await loadAll();
            setModal(null);
            setEditCard(null);
            notify("Card saved!");
          }} full>Save Card</Btn>
        </Modal>
      )}
      {modal==="addLoyalty"&&(
        <Modal title={editLoyalty?"Edit Loyalty Program":"Add Loyalty Program"} onClose={()=>{setModal(null);setEditLoyalty(null);}}>
          <Field label="Program Name"><input style={inp} value={loyaltyForm.name} onChange={e=>setLoyaltyForm(f=>({...f,name:e.target.value}))} placeholder="Delta SkyMiles"/></Field>
          <Field label="Type"><select style={sel} value={loyaltyForm.type} onChange={e=>setLoyaltyForm(f=>({...f,type:e.target.value}))}><option>Airline</option><option>Hotel</option><option>Retail</option></select></Field>
          <Field label="Balance"><input type="number" style={inp} value={loyaltyForm.miles} onChange={e=>setLoyaltyForm(f=>({...f,miles:e.target.value}))} placeholder="25000"/></Field>
          <Field label="Expiry"><input type="date" style={inp} value={loyaltyForm.expiry} onChange={e=>setLoyaltyForm(f=>({...f,expiry:e.target.value}))}/></Field>
          <Field label="Emoji"><input style={inp} value={loyaltyForm.emoji} onChange={e=>setLoyaltyForm(f=>({...f,emoji:e.target.value}))} placeholder="✈️"/></Field>
          <Btn onClick={async()=>{
            const payload={
              name:loyaltyForm.name,
              type:loyaltyForm.type,
              miles:loyaltyForm.miles,
              expiry:loyaltyForm.expiry || null,
              emoji:loyaltyForm.emoji
            };
            if(editLoyalty){
              await api.updateLoyalty(token,editLoyalty.id,payload);
            }else{
              await api.addLoyalty(token,payload);
            }
            await loadAll();
            setModal(null);
            setEditLoyalty(null);
            notify(editLoyalty?"Program updated!":"Program added!");
          }} full>{editLoyalty?"Save Changes":"Add Program"}</Btn>
        </Modal>
      )}
      {modal==="addTx"&&(
        <Modal title="Log Transaction" onClose={()=>setModal(null)}>
          <Field label="Merchant"><input style={inp} value={txForm.merchant} onChange={e=>setTxForm(f=>({...f,merchant:e.target.value}))} placeholder="Starbucks"/></Field>
          <Field label="Category"><select style={sel} value={txForm.category} onChange={e=>setTxForm(f=>({...f,category:e.target.value}))}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Amount ($)"><input type="number" style={inp} value={txForm.amount} onChange={e=>setTxForm(f=>({...f,amount:e.target.value}))} placeholder="12.50"/></Field>
          <Field label="Date"><input type="date" style={inp} value={txForm.date} onChange={e=>setTxForm(f=>({...f,date:e.target.value}))}/></Field>
          <Field label="Card"><select style={sel} value={txForm.cardId} onChange={e=>setTxForm(f=>({...f,cardId:e.target.value}))}><option value="">No card</option>{cards.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Btn onClick={async()=>{
            await api.addTransaction(token,{
              merchant:txForm.merchant,
              category:txForm.category,
              amount:txForm.amount,
              date:txForm.date,
              cardId:txForm.cardId || null
            });
            await loadAll();
            setModal(null);
            notify("Transaction logged!");
          }} full>Save Transaction</Btn>
        </Modal>
      )}
      {modal==="addReminder"&&(
        <Modal title="Add Bill Reminder" onClose={()=>setModal(null)}>
          <Field label="Label"><input style={inp} value={reminderForm.label} onChange={e=>setReminderForm(f=>({...f,label:e.target.value}))} placeholder="Chase Sapphire Reserve"/></Field>
          <Field label="Amount ($)"><input type="number" style={inp} value={reminderForm.amount} onChange={e=>setReminderForm(f=>({...f,amount:e.target.value}))} placeholder="250.00"/></Field>
          <Field label="Due Date"><input type="date" style={inp} value={reminderForm.dueDate} onChange={e=>setReminderForm(f=>({...f,dueDate:e.target.value}))}/></Field>
          <Field label="Recurrence"><select style={sel} value={reminderForm.recurrence} onChange={e=>setReminderForm(f=>({...f,recurrence:e.target.value}))}><option>Monthly</option><option>Quarterly</option><option>Annually</option></select></Field>
          <Btn onClick={async()=>{
            await api.addReminder(token,{
              label:reminderForm.label,
              amount:reminderForm.amount,
              dueDate:reminderForm.dueDate,
              recurrence:reminderForm.recurrence
            });
            await loadAll();
            setModal(null);
            notify("Reminder set! 🔔");
          }} full>Add Reminder</Btn>
        </Modal>
      )}
      {modal==="transfer"&&<Modal title="Transfer Points" onClose={()=>setModal(null)}><div className="sans" style={{color:T.textMuted,fontSize:13,lineHeight:1.7,marginBottom:18}}>Transfer miles between loyalty programs. AI assesses whether the transfer is worthwhile before you confirm.</div><Btn onClick={()=>{setModal(null);notify("Transfer complete!");}} full>Confirm Transfer</Btn></Modal>}
      {modal==="rewards"&&<Modal title="Rewards Calculator" subtitle="Find your best card for any purchase" onClose={()=>setModal(null)}><Field label="Amount ($)"><input type="number" style={inp} placeholder="0.00" value={calcAmt} onChange={e=>setCalcAmt(e.target.value)}/></Field><Field label="Category"><select style={sel} value={calcCat} onChange={e=>setCalcCat(e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field><Btn onClick={runCalc} loading={calcLoading} full style={{marginBottom:18}}>Find Best Card</Btn>{calcRes&&calcRes.map((r,i)=><div key={r.card.id} style={{display:"flex",alignItems:"center",gap:11,padding:"10px 0",borderBottom:i<calcRes.length-1?`1px solid ${T.border}`:"none"}}><div style={{width:38,height:23,borderRadius:6,background:`linear-gradient(135deg,${r.card.color[0]},${r.card.color[1]})`,flexShrink:0}}/><div style={{flex:1}}><div className="sans" style={{fontSize:12,fontWeight:500}}>{r.card.name}</div><div className="sans" style={{fontSize:10,color:T.textDim}}>{r.mult}x on {calcCat}</div></div><div className="sans" style={{fontSize:13,fontWeight:700,color:i===0?T.gold:T.textMuted}}>{r.pts.toLocaleString()} pts</div>{i===0&&<span className="sans" style={{fontSize:8,background:`${T.gold}14`,border:`1px solid ${T.gold}26`,color:T.gold,padding:"2px 7px",borderRadius:20,fontWeight:700}}>BEST</span>}</div>)}{calcAI&&!calcLoading&&<div style={{marginTop:14,background:`${T.gold}06`,border:`1px solid ${T.gold}15`,borderRadius:11,padding:"12px 14px"}}><div className="sans" style={{fontSize:9,color:T.gold,fontWeight:700,marginBottom:6,textTransform:"uppercase",letterSpacing:"1.5px"}}>✦ AI Insight</div><div className="sans" style={{fontSize:12,lineHeight:1.7,color:"rgba(240,237,232,0.6)"}}>{calcAI}</div></div>}</Modal>}
      {modal==="account"&&<Modal title="Account Settings" subtitle={user.email} onClose={()=>setModal(null)}><div style={{marginBottom:20}}><div className="sans" style={{fontSize:10,color:T.gold,textTransform:"uppercase",letterSpacing:"1.5px",marginBottom:14}}>Notifications</div><div className="sans" style={{fontSize:13,color:T.green,marginBottom:12}}>🔔 Push notifications enabled</div><Btn v="subtle" onClick={()=>notify("Test notification sent!")} style={{fontSize:12,padding:"9px 16px"}}>Send Test</Btn></div><GL style={{marginBottom:20}}/><div><div className="sans" style={{fontSize:10,color:T.red,textTransform:"uppercase",letterSpacing:"1.5px",marginBottom:14}}>Danger Zone</div><Btn v="danger" onClick={()=>{setModal(null);onLogout();}} style={{fontSize:12,padding:"10px 18px"}}>Sign Out</Btn></div></Modal>}

      {modal==="aiChat"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.72)",backdropFilter:"blur(12px)",zIndex:1000,display:"flex",alignItems:"flex-end",justifyContent:"flex-end",padding:22}}>
          <div className="fade" style={{background:"#0c0c1c",border:`1px solid ${T.borderGold}`,borderRadius:22,width:410,height:570,display:"flex",flexDirection:"column",boxShadow:"0 0 60px rgba(212,175,55,0.07),0 40px 80px rgba(0,0,0,0.7)"}}>
            <div style={{padding:"15px 19px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",background:`${T.gold}04`,borderRadius:"22px 22px 0 0"}}>
              <div style={{display:"flex",alignItems:"center",gap:11}}><div style={{width:30,height:30,background:`linear-gradient(135deg,${T.goldDark},${T.gold})`,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>✦</div><div><div style={{fontSize:13,fontWeight:600}}>SaveSage AI</div><div className="sans" style={{fontSize:9,color:T.gold,letterSpacing:"2px",textTransform:"uppercase"}}>Powered by SaveSage</div></div></div>
              <button onClick={()=>setModal(null)} style={{background:"rgba(255,255,255,0.06)",border:`1px solid ${T.border}`,color:T.textMuted,width:28,height:28,borderRadius:"50%",cursor:"pointer",fontSize:12}}>✕</button>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column",gap:11}}>
              {aiMsgs.length===0&&<div style={{textAlign:"center",padding:"16px 0"}}><div style={{fontSize:26,marginBottom:10,color:T.gold,opacity:0.45}}>✦</div><div className="sans" style={{fontSize:13,color:T.textMuted,lineHeight:1.7,marginBottom:14}}>Hi {user.name.split(" ")[0]}! Ask me anything about your rewards strategy.</div><div style={{display:"flex",flexWrap:"wrap",gap:7,justifyContent:"center"}}>{["Best card for dining?","Maximize travel rewards","Points expiring soon?","Should I transfer miles?"].map(q=><button key={q} onClick={()=>setAiIn(q)} className="sans" style={{background:"rgba(255,255,255,0.04)",border:`1px solid ${T.border}`,color:T.textMuted,fontSize:11,padding:"6px 12px",borderRadius:20,cursor:"pointer"}} onMouseOver={e=>{e.currentTarget.style.borderColor=T.gold;e.currentTarget.style.color=T.gold;}} onMouseOut={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.color=T.textMuted;}}>{q}</button>)}</div></div>}
              {aiMsgs.map((m,i)=><div key={i} style={{padding:"10px 14px",maxWidth:"87%",alignSelf:m.role==="user"?"flex-end":"flex-start",background:m.role==="user"?`linear-gradient(135deg,${T.goldDark},${T.gold})`:"rgba(255,255,255,0.05)",border:m.role==="user"?"none":`1px solid ${T.border}`,borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",color:m.role==="user"?"#07070f":T.text}}><div className="sans" style={{fontSize:13,lineHeight:1.65,whiteSpace:"pre-wrap"}}>{m.content}</div></div>)}
              {aiLoading&&<div style={{padding:"10px 14px",alignSelf:"flex-start",background:"rgba(255,255,255,0.04)",border:`1px solid ${T.border}`,borderRadius:"16px 16px 16px 4px"}}><div className="sans pulse" style={{fontSize:13,color:T.textMuted}}>Thinking…</div></div>}
              <div ref={aiEnd}/>
            </div>
            <div style={{padding:"11px 14px",borderTop:`1px solid ${T.border}`,display:"flex",gap:8}}>
              <input className="sans" style={{...inp,flex:1,fontSize:13,background:"rgba(255,255,255,0.04)"}} placeholder="Ask about your rewards…" value={aiIn} onChange={e=>setAiIn(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendAI()}/>
              <Btn onClick={sendAI} style={{padding:"10px 16px",fontSize:15,borderRadius:11,minWidth:42}}>→</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
