import React, { useState, useEffect, useRef, useCallback } from "react";

// ─── CSS ──────────────────────────────────────────────────────────────────────
const ADMIN_CSS = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap');
:root {
  --g9:#1b4332;--g8:#2d6a4f;--g7:#40916c;--g6:#52b788;--g5:#74c69d;
  --g1:#d8f3dc;--g0:#f0faf4;--sw:240px;--hh:60px;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body{height:100%;font-family:'DM Sans',-apple-system,sans-serif;background:#f8fafc;color:#1e293b;-webkit-font-smoothing:antialiased;}
@keyframes spin{to{transform:rotate(360deg);}}
@keyframes fadeSlideIn{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:translateY(0);}}
@keyframes modalIn{from{opacity:0;transform:scale(.96);}to{opacity:1;transform:scale(1);}}
input:focus,select:focus,textarea:focus{border-color:var(--g5)!important;box-shadow:0 0 0 3px rgba(116,198,157,.2)!important;}
tr:hover td{background:#f8fafc;}
.sidebar-link:hover{background:rgba(255,255,255,.1);color:#fff!important;}
@media(max-width:768px){
  .admin-sidebar{transform:translateX(-100%)!important;}
  .admin-sidebar.open{transform:translateX(0)!important;box-shadow:4px 0 24px rgba(0,0,0,.2)!important;}
  .admin-main{margin-left:0!important;width:100%!important;}
  .stats-grid{grid-template-columns:1fr 1fr!important;}
  .dashboard-grid{grid-template-columns:1fr!important;}
  .hide-mobile{display:none!important;}
}
@media(max-width:480px){
  .stats-grid{grid-template-columns:1fr!important;}
  .page-pad{padding:16px!important;}
  .topbar-pad{padding:0 16px!important;}
}
`;

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_BADGE = {
  pending:        { bg:"#fef9c3", color:"#a16207" },
  confirmed:      { bg:"#dcfce7", color:"#15803d" },
  rejected:       { bg:"#fee2e2", color:"#dc2626" },
  shipped:        { bg:"#dbeafe", color:"#1d4ed8" },
  delivered:      { bg:"#dcfce7", color:"#15803d" },
  cancelled:      { bg:"#f1f5f9", color:"#475569" },
};
const STATUS_LABEL = {
  pending:"⏳ Pending",confirmed:"✅ Confirmed",rejected:"❌ Rejected",
  shipped:"🚚 Shipped",delivered:"🎉 Delivered",cancelled:"🚫 Cancelled",
};
const INP = {
  width:"100%",padding:"10px 14px",border:"1.5px solid #e2e8f0",borderRadius:8,
  fontFamily:"inherit",fontSize:14,color:"#1e293b",background:"#fff",outline:"none",
};
const TD = { padding:"12px 16px",borderTop:"1px solid #f1f5f9",fontSize:14,verticalAlign:"middle" };

// ─── Tiny helpers ─────────────────────────────────────────────────────────────
const fmtDate = d => new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
const fmtINR  = n => "₹" + Number(n||0).toLocaleString("en-IN");
const initials= s => (s||"U").trim().charAt(0).toUpperCase();

// ─── useToast ─────────────────────────────────────────────────────────────────
function useToast(){
  const [t,setT] = useState(null);
  const timer = useRef(null);
  const show = useCallback((msg,type="success")=>{
    clearTimeout(timer.current);
    setT({msg,type});
    timer.current = setTimeout(()=>setT(null),3200);
  },[]);
  return {toast:t,show};
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({toast}){
  if(!toast) return null;
  return(
    <div style={{position:"fixed",bottom:24,right:24,zIndex:9999,padding:"12px 20px",
      borderRadius:10,fontSize:14,fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.15)",
      background:toast.type==="success"?"#15803d":"#dc2626",color:"#fff",
      animation:"fadeSlideIn .25s ease",maxWidth:320}}>
      {toast.msg}
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spinner({size=28}){
  return <div style={{width:size,height:size,border:"3px solid #e2e8f0",
    borderTopColor:"var(--g6)",borderRadius:"50%",animation:"spin .7s linear infinite"}}/>;
}

// ─── LoadingPage ──────────────────────────────────────────────────────────────
function LoadingPage(){
  return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",
      padding:80,flexDirection:"column",gap:16}}>
      <Spinner size={40}/>
      <p style={{color:"#94a3b8",fontSize:14}}>Loading…</p>
    </div>
  );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
function Badge({children,variant="green"}){
  const V={green:{bg:"#dcfce7",c:"#15803d"},yellow:{bg:"#fef9c3",c:"#a16207"},
    blue:{bg:"#dbeafe",c:"#1d4ed8"},gray:{bg:"#f1f5f9",c:"#475569"},red:{bg:"#fee2e2",c:"#dc2626"}};
  const v=V[variant]||V.gray;
  return <span style={{display:"inline-flex",alignItems:"center",padding:"3px 10px",
    borderRadius:50,fontSize:11,fontWeight:700,background:v.bg,color:v.c,whiteSpace:"nowrap"}}>
    {children}</span>;
}

// ─── Btn ──────────────────────────────────────────────────────────────────────
function Btn({children,variant="primary",size="md",onClick,disabled,type="button",full,style={}}){
  const S={
    primary:{background:"var(--g7)",color:"#fff",border:"none"},
    danger: {background:"#ef4444",color:"#fff",border:"none"},
    outline:{background:"transparent",color:"var(--g7)",border:"1.5px solid var(--g6)"},
    ghost:  {background:"transparent",color:"#64748b",border:"1.5px solid #e2e8f0"},
  };
  return(
    <button type={type} onClick={onClick} disabled={disabled} style={{
      display:"inline-flex",alignItems:"center",gap:6,borderRadius:8,
      fontFamily:"inherit",fontSize:size==="sm"?12:14,fontWeight:600,
      cursor:disabled?"not-allowed":"pointer",whiteSpace:"nowrap",lineHeight:1.4,
      padding:size==="sm"?"6px 12px":"10px 18px",
      width:full?"100%":undefined,justifyContent:full?"center":undefined,
      opacity:disabled?.55:1,transition:"all .15s",...S[variant],...style
    }}>{children}</button>
  );
}

// ─── FormGroup ────────────────────────────────────────────────────────────────
function FG({label,children,col}){
  return(
    <div style={{marginBottom:16,gridColumn:col}}>
      <label style={{display:"block",fontSize:13,fontWeight:600,color:"#374151",marginBottom:6}}>
        {label}
      </label>
      {children}
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({show,onClose,title,children,maxWidth=520}){
  useEffect(()=>{
    document.body.style.overflow=show?"hidden":"";
    return()=>{document.body.style.overflow="";};
  },[show]);
  if(!show) return null;
  return(
    <div onClick={e=>{if(e.target===e.currentTarget)onClose();}} style={{
      position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:500,
      display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:"#fff",borderRadius:16,padding:28,width:"100%",
        maxWidth,maxHeight:"90vh",overflowY:"auto",
        boxShadow:"0 20px 60px rgba(0,0,0,.2)",animation:"modalIn .2s ease"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <h2 style={{fontSize:20,fontWeight:700,color:"#1e293b"}}>{title}</h2>
          <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",
            fontSize:20,color:"#94a3b8",lineHeight:1,padding:4}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
function StatCard({icon,value,label,accent="green",sub}){
  const A={green:"var(--g6)",blue:"#3b82f6",orange:"#f59e0b",red:"#ef4444",purple:"#8b5cf6"};
  return(
    <div style={{background:"#fff",borderRadius:12,padding:20,
      boxShadow:"0 1px 4px rgba(0,0,0,.06)",border:"1px solid #f1f5f9",
      borderTopWidth:3,borderTopColor:A[accent]||A.green,transition:"box-shadow .2s"}}>
      <div style={{fontSize:28,marginBottom:10}}>{icon}</div>
      <div style={{fontSize:26,fontWeight:800,color:"#1e293b",lineHeight:1,marginBottom:4}}>
        {value??<span style={{color:"#cbd5e1"}}>–</span>}
      </div>
      <div style={{fontSize:12,color:"#64748b",fontWeight:500}}>{label}</div>
      {sub&&<div style={{fontSize:11,color:"#94a3b8",marginTop:4}}>{sub}</div>}
    </div>
  );
}

// ─── TableCard ────────────────────────────────────────────────────────────────
function TableCard({title,action,children,noPad}){
  return(
    <div style={{background:"#fff",borderRadius:12,boxShadow:"0 1px 4px rgba(0,0,0,.06)",
      border:"1px solid #f1f5f9",overflow:"hidden",marginBottom:24}}>
      {title&&(
        <div style={{padding:"16px 20px",borderBottom:"1px solid #f1f5f9",
          display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
          <h3 style={{fontSize:16,fontWeight:700}}>{title}</h3>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

// ─── DataTable ────────────────────────────────────────────────────────────────
function DataTable({cols,children,empty,loading}){
  return(
    <div style={{overflowX:"auto"}}>
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead>
          <tr>{cols.map(c=>(
            <th key={c} style={{background:"#f8fafc",padding:"10px 16px",textAlign:"left",
              fontSize:11,fontWeight:700,color:"#64748b",textTransform:"uppercase",
              letterSpacing:.5,whiteSpace:"nowrap",borderBottom:"1px solid #f1f5f9"}}>
              {c}
            </th>
          ))}</tr>
        </thead>
        <tbody>
          {loading
            ? <tr><td colSpan={cols.length} style={{textAlign:"center",padding:40}}>
                <div style={{display:"flex",justifyContent:"center"}}><Spinner/></div>
              </td></tr>
            : React.Children.count(children)===0
              ? <tr><td colSpan={cols.length} style={{textAlign:"center",padding:40,
                  color:"#94a3b8",fontSize:14}}>{empty||"No data found"}</td></tr>
              : children}
        </tbody>
      </table>
    </div>
  );
}

// ─── SearchBar ────────────────────────────────────────────────────────────────
function SearchBar({value,onChange,placeholder="Search…",style={}}){
  return(
    <div style={{position:"relative",...style}}>
      <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",
        fontSize:15,color:"#94a3b8",pointerEvents:"none"}}>🔍</span>
      <input value={value} onChange={e=>onChange(e.target.value)}
        placeholder={placeholder}
        style={{...INP,paddingLeft:36,paddingRight:value?36:14}}/>
      {value&&(
        <button onClick={()=>onChange("")} style={{position:"absolute",right:10,top:"50%",
          transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",
          fontSize:14,color:"#94a3b8",padding:2}}>✕</button>
      )}
    </div>
  );
}

// ─── ConfirmDialog ────────────────────────────────────────────────────────────
function ConfirmDialog({show,title,message,onConfirm,onCancel,danger=true}){
  return(
    <Modal show={show} onClose={onCancel} title={title} maxWidth={400}>
      <p style={{color:"#475569",fontSize:14,lineHeight:1.6,marginBottom:24}}>{message}</p>
      <div style={{display:"flex",gap:10}}>
        <Btn variant={danger?"danger":"primary"} onClick={onConfirm}>Confirm</Btn>
        <Btn variant="outline" onClick={onCancel}>Cancel</Btn>
      </div>
    </Modal>
  );
}

// ─── useConfirm ───────────────────────────────────────────────────────────────
function useConfirm(){
  const [state,setState]=useState({show:false,title:"",message:"",resolve:null,danger:true});
  const confirm=(title,message,danger=true)=>new Promise(resolve=>{
    setState({show:true,title,message,resolve,danger});
  });
  const handleConfirm=()=>{state.resolve(true); setState(s=>({...s,show:false}));};
  const handleCancel= ()=>{state.resolve(false);setState(s=>({...s,show:false}));};
  const dialog=(
    <ConfirmDialog show={state.show} title={state.title} message={state.message}
      danger={state.danger} onConfirm={handleConfirm} onCancel={handleCancel}/>
  );
  return {confirm,dialog};
}


// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginPage({onLogin}){
  const [email,setEmail]=useState("");
  const [pw,setPw]=useState("");
  const [show,setShow]=useState(false);
  const [loading,setLoading]=useState(false);
  const [err,setErr]=useState("");

  const login=async()=>{
    if(!email||!pw){setErr("Please enter email and password");return;}
    setLoading(true);setErr("");
    try{
      const res=await fetch("/api/admin/login",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email,password:pw})
      });
      const d=await res.json();
      if(d.success) onLogin();
      else setErr(d.message||"Invalid credentials");
    }catch{setErr("Connection error. Please try again.");}
    finally{setLoading(false);}
  };

  return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",
      background:"linear-gradient(135deg,var(--g9) 0%,var(--g7) 100%)"}}>
      <div style={{width:"100%",maxWidth:420,padding:20}}>
        <div style={{background:"#fff",borderRadius:20,padding:"40px 32px",
          boxShadow:"0 20px 60px rgba(0,0,0,.18)"}}>
          <div style={{textAlign:"center",marginBottom:32}}>
            <div style={{fontSize:52,marginBottom:10}}>🌿</div>
            <h1 style={{fontSize:24,fontWeight:700,color:"var(--g8)",marginBottom:4}}>GreenRootHub</h1>
            <p style={{color:"#64748b",fontSize:14}}>Admin Panel</p>
          </div>

          {err&&(
            <div style={{padding:"12px 16px",borderRadius:8,fontSize:13,marginBottom:16,
              background:"#fee2e2",color:"#dc2626",border:"1px solid #fecaca"}}>
              {err}
            </div>
          )}

          <FG label="Admin Email">
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)}
              placeholder="Enter your e-mail" style={INP} autoComplete="email"
              onKeyDown={e=>e.key==="Enter"&&login()}/>
          </FG>
          <FG label="Password">
            <div style={{position:"relative"}}>
              <input type={show?"text":"password"} value={pw} onChange={e=>setPw(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&login()} placeholder="Enter your password"
                style={{...INP,paddingRight:44}} autoComplete="current-password"/>
              <button onClick={()=>setShow(!show)} type="button" style={{position:"absolute",
                right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",
                cursor:"pointer",fontSize:18,color:"#9ca3af",lineHeight:1}}>
                {show?"🙈":"👁"}
              </button>
            </div>
          </FG>
          <Btn full disabled={loading} onClick={login}>
            {loading?"Logging in…":"Login to Dashboard"}
          </Btn>
          <p style={{textAlign:"center",fontSize:12,color:"#94a3b8",marginTop:16}}>
            GreenRootHub Admin · Secure Access
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV=[
  {section:"Overview", items:[{key:"dashboard",icon:"📊",label:"Dashboard"}]},
  {section:"Store",    items:[{key:"plants",icon:"🌿",label:"Plants"},{key:"orders",icon:"📦",label:"Orders"},{key:"users",icon:"👥",label:"Users"}]},
  {section:"AI & Analytics",items:[{key:"ai",icon:"🤖",label:"AI Analytics"}]},
];

function Sidebar({page,setPage,open,setOpen,onLogout}){
  return(
    <>
      {/* Mobile backdrop */}
      {open&&(
        <div onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,
          background:"rgba(0,0,0,.45)",zIndex:99,display:"none"}}
          className="mobile-backdrop"/>
      )}
      <aside className={`admin-sidebar${open?" open":""}`} style={{
        width:"var(--sw)",background:"var(--g9)",color:"#fff",
        display:"flex",flexDirection:"column",position:"fixed",
        top:0,left:0,height:"100vh",zIndex:100,transition:"transform .3s ease"}}>

        <div style={{padding:20,borderBottom:"1px solid rgba(255,255,255,.1)",flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:2}}>
            <span style={{fontSize:22}}>🌿</span>
            <h2 style={{fontSize:17,fontWeight:700}}>GreenRootHub</h2>
          </div>
          <span style={{fontSize:11,opacity:.55,paddingLeft:32}}>Admin Panel</span>
        </div>

        <nav style={{flex:1,padding:"12px 0",overflowY:"auto"}}>
          {NAV.map(section=>(
            <div key={section.section} style={{marginBottom:4}}>
              <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",
                letterSpacing:1.2,opacity:.45,padding:"10px 20px 4px"}}>
                {section.section}
              </div>
              {section.items.map(item=>{
                const active=page===item.key;
                return(
                  <button key={item.key} onClick={()=>{setPage(item.key);setOpen(false);}}
                    className="sidebar-link"
                    style={{display:"flex",alignItems:"center",gap:10,padding:"10px 20px",
                      color:active?"#fff":"rgba(255,255,255,.7)",fontSize:14,
                      cursor:"pointer",border:"none",
                      background:active?"rgba(255,255,255,.15)":"transparent",
                      width:"100%",textAlign:"left",
                      borderLeft:`3px solid ${active?"var(--g5)":"transparent"}`,
                      transition:"all .15s"}}>
                    <span style={{fontSize:18,width:24,textAlign:"center"}}>{item.icon}</span>
                    {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div style={{padding:"12px 8px",borderTop:"1px solid rgba(255,255,255,.1)",flexShrink:0}}>
          <button onClick={onLogout} style={{display:"flex",alignItems:"center",gap:10,
            padding:"10px 20px",color:"rgba(255,120,120,.9)",fontSize:14,cursor:"pointer",
            border:"none",background:"none",width:"100%",borderRadius:8,
            transition:"background .15s"}}>
            <span style={{fontSize:18,width:24,textAlign:"center"}}>🚪</span> Logout
          </button>
        </div>
      </aside>
    </>
  );
}

// ─── TOPBAR ───────────────────────────────────────────────────────────────────
function Topbar({title,onMenuClick}){
  return(
    <header className="topbar-pad" style={{height:"var(--hh)",background:"#fff",
      borderBottom:"1px solid #e2e8f0",display:"flex",alignItems:"center",
      justifyContent:"space-between",padding:"0 24px",
      position:"sticky",top:0,zIndex:50,boxShadow:"0 1px 4px rgba(0,0,0,.06)",flexShrink:0}}>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <button onClick={onMenuClick} style={{background:"none",border:"none",cursor:"pointer",
          fontSize:22,color:"#64748b",padding:4,display:"none"}} id="menuToggleBtn">☰</button>
        <span style={{fontSize:18,fontWeight:700,color:"#1e293b"}}>{title}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <Btn variant="outline" size="sm" onClick={()=>window.open("/","_blank")}>🌐 View Store</Btn>
        <div style={{width:36,height:36,background:"var(--g1)",borderRadius:"50%",
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,
          color:"var(--g8)",fontWeight:700}}>A</div>
      </div>
    </header>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function DashboardPage({onAddPlant,setPage,showToast}){
  const [stats,setStats]=useState(null);
  const [recent,setRecent]=useState([]);
  const [loading,setLoading]=useState(true);

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const [sR,oR]=await Promise.all([fetch("/api/admin/stats"),fetch("/api/admin/orders")]);
      if(sR.status===401||sR.status===403){window.location.reload();return;}
      const sD=await sR.json();
      const oD=await oR.json();
      if(sD.success) setStats(sD.stats);
      setRecent((oD.orders||[]).slice(0,6));
    }catch{showToast("Could not load dashboard","error");}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{load();},[load]);

  if(loading) return <LoadingPage/>;

  const s=stats||{};
  return(
    <div className="page-pad" style={{padding:24}}>
      {/* Stats */}
      <div className="stats-grid" style={{display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:16,marginBottom:24}}>
        <StatCard icon="🌿" value={s.total_plants}   label="Total Plants"     accent="green"/>
        <StatCard icon="📦" value={s.total_orders}   label="Total Orders"     accent="blue"/>
        <StatCard icon="👥" value={s.total_users}    label="Registered Users" accent="orange"/>
        <StatCard icon="💰" value={s.total_revenue!=null?fmtINR(s.total_revenue):undefined} label="Total Revenue" accent="green"/>
        <StatCard icon="⏳" value={s.pending_orders} label="Pending Orders"   accent="red"/>
        <StatCard icon="↩️" value={s.cancellation_requests} label="Cancel Requests" accent="red"/>
        <StatCard icon="📅" value={s.today_orders}   label="Today's Orders"   accent="blue"/>
      </div>

      {/* Bottom grid */}
      <div className="dashboard-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>

        {/* Recent orders */}
        <TableCard title="Recent Orders"
          action={<Btn variant="outline" size="sm" onClick={()=>setPage("orders")}>View All →</Btn>}>
          <div style={{padding:"0 4px"}}>
            {recent.length===0
              ? <p style={{padding:"24px 16px",color:"#94a3b8",fontSize:13}}>No orders yet.</p>
              : recent.map(o=>{
                const badge=STATUS_BADGE[o.status]||STATUS_BADGE.cancelled;
                return(
                  <div key={o._id} style={{display:"flex",alignItems:"center",
                    justifyContent:"space-between",padding:"10px 16px",
                    borderBottom:"1px solid #f8fafc",fontSize:13}}>
                    <div>
                      <span style={{fontWeight:700,color:"var(--g8)"}}>#{String(o._id).slice(-8)}</span>
                      <span style={{color:"#475569",marginLeft:8}}>{o.customer_name||"Guest"}</span>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontWeight:600}}>{fmtINR(o.total_amount)}</span>
                      {o.cancellation_requested && (
                        <span style={{display:"inline-flex",alignItems:"center",padding:"2px 8px",
                          borderRadius:50,fontSize:10,fontWeight:700,
                          background:"#fef3c7",color:"#d97706"}}>↩️ Cancel Req.</span>
                      )}
                      <span style={{display:"inline-flex",alignItems:"center",padding:"2px 8px",
                        borderRadius:50,fontSize:10,fontWeight:700,
                        background:badge.bg,color:badge.color}}>
                        {STATUS_LABEL[o.status]||o.status}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </TableCard>

        {/* Quick actions */}
        <TableCard title="Quick Actions">
          <div style={{padding:"16px 20px",display:"flex",flexDirection:"column",gap:10}}>
            <Btn full onClick={onAddPlant}>+ Add New Plant</Btn>
            <Btn full variant="outline" onClick={()=>setPage("orders")}>📦 Manage Orders</Btn>
            <Btn full variant="outline" onClick={()=>setPage("users")}>👥 View Users</Btn>
            <Btn full variant="outline" onClick={()=>setPage("ai")}>🤖 AI Settings</Btn>
            <Btn full variant="ghost" onClick={()=>window.open("/","_blank")}>🌐 View Live Store</Btn>
          </div>
        </TableCard>

      </div>
    </div>
  );
}

// ─── PLANT MODAL ──────────────────────────────────────────────────────────────
function PlantModal({show,onClose,plant,onSaved,showToast}){
  const isEdit=!!plant;
  const blank={name:"",price:"",unit:"per plant",category:"",stock:"",description:"",care:""};
  const [form,setForm]=useState(blank);
  const [imgFile,setImgFile]=useState(null);
  const [preview,setPreview]=useState(null);
  const [saving,setSaving]=useState(false);
  const fileRef=useRef(null);

  useEffect(()=>{
    if(!show) return;
    if(plant){
      setForm({name:plant.name,price:plant.price,unit:plant.unit||"per plant",category:plant.category,
        stock:plant.stock,description:plant.description||"",care:plant.care_info||""});
      setPreview(plant.image&&plant.image!=="default-plant.jpg"?`/uploads/${plant.image}`:null);
    }else{
      setForm(blank);setPreview(null);
    }
    setImgFile(null);
    if(fileRef.current) fileRef.current.value="";
  },[show,plant]);

  const setF=(k,v)=>setForm(f=>({...f,[k]:v}));

  const pickImage=file=>{
    if(!file) return;
    if(file.size>5*1024*1024){showToast("Image too large. Max 5MB.","error");return;}
    setImgFile(file);
    const r=new FileReader();
    r.onload=e=>setPreview(e.target.result);
    r.readAsDataURL(file);
  };

  const save=async()=>{
    if(!form.name.trim()||!form.price||!form.category||form.stock===""){
      showToast("Please fill all required fields","error");return;
    }
    setSaving(true);
    const fd=new FormData();
    fd.append("name",form.name.trim());
    fd.append("price",form.price);
    fd.append("unit",form.unit);
    fd.append("category",form.category);
    fd.append("stock",form.stock);
    fd.append("description",form.description.trim());
    fd.append("care_info",form.care.trim());
    if(imgFile) fd.append("image",imgFile);
    try{
      const url=isEdit?`/api/plants/${plant._id}`:"/api/plants";
      const res=await fetch(url,{method:isEdit?"PUT":"POST",body:fd});
      const d=await res.json();
      if(d.success){showToast(isEdit?"Plant updated!":"Plant added!","success");onSaved();onClose();}
      else showToast(d.message||"Failed to save","error");
    }catch{showToast("Network error","error");}
    finally{setSaving(false);}
  };

  const cats=["Indoor","Outdoor","Seeds","Pots"];

  return(
    <Modal show={show} onClose={onClose} title={isEdit?"Edit Plant":"Add New Plant"} maxWidth={560}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 12px"}}>
        <FG label="Plant Name *" col="1 / -1">
          <input value={form.name} onChange={e=>setF("name",e.target.value)}
            placeholder="e.g. Peace Lily" style={INP}/>
        </FG>

        <FG label="Price (₹) *">
          <input type="number" value={form.price} onChange={e=>setF("price",e.target.value)}
            placeholder="299" min="1" style={INP}/>
        </FG>

        <FG label="Category *">
          <select value={form.category} onChange={e=>setF("category",e.target.value)} style={INP}>
            <option value="">Select category…</option>
            {cats.map(c=><option key={c}>{c}</option>)}
          </select>
        </FG>

        <FG label="Unit *" col="1 / -1">
          <select value={form.unit} onChange={e=>setF("unit",e.target.value)} style={INP}>
            <option value="per plant">Per Plant</option>
            <option value="per piece">Per Piece</option>
            <option value="per gram">Per Gram</option>
            <option value="per kg">Per Kg</option>
          </select>
        </FG>

        <FG label="Stock Quantity *" col="1 / -1">
          <input type="number" value={form.stock} onChange={e=>setF("stock",e.target.value)}
            placeholder="50" min="0" style={INP}/>
        </FG>

        <FG label="Description" col="1 / -1">
          <textarea value={form.description} onChange={e=>setF("description",e.target.value)}
            placeholder="Brief description of the plant…"
            style={{...INP,resize:"vertical",minHeight:80}}/>
        </FG>

        <FG label="Care Instructions" col="1 / -1">
          <textarea value={form.care} onChange={e=>setF("care",e.target.value)}
            placeholder="Watering, sunlight, fertilizer tips…"
            style={{...INP,resize:"vertical",minHeight:80}}/>
        </FG>

        <FG label="Plant Image" col="1 / -1">
          <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
            <Btn variant="outline" size="sm" onClick={()=>fileRef.current?.click()}>
              📸 {preview?"Change Image":"Upload Image"}
            </Btn>
            <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}}
              onChange={e=>pickImage(e.target.files[0])}/>
            {preview&&(
              <div style={{position:"relative",display:"inline-block"}}>
                <img src={preview} alt="Preview" style={{width:72,height:72,borderRadius:8,
                  objectFit:"cover",border:"2px solid #e2e8f0",display:"block"}}/>
                <button onClick={()=>{setPreview(null);setImgFile(null);
                  if(fileRef.current)fileRef.current.value="";}}
                  style={{position:"absolute",top:-6,right:-6,background:"#ef4444",border:"none",
                    borderRadius:"50%",width:20,height:20,cursor:"pointer",fontSize:10,
                    color:"#fff",display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
              </div>
            )}
            {!preview&&<span style={{fontSize:12,color:"#94a3b8"}}>No image selected</span>}
          </div>
        </FG>
      </div>

      <div style={{display:"flex",gap:10,marginTop:8,paddingTop:8,borderTop:"1px solid #f1f5f9"}}>
        <Btn onClick={save} disabled={saving}>{saving?"Saving…":"💾 Save Plant"}</Btn>
        <Btn variant="outline" onClick={onClose}>Cancel</Btn>
      </div>
    </Modal>
  );
}

// ─── PLANTS PAGE ──────────────────────────────────────────────────────────────
function PlantsPage({showToast,openAddModal,setOpenAddModal}){
  const [plants,setPlants]=useState([]);
  const [filtered,setFiltered]=useState([]);
  const [loading,setLoading]=useState(true);
  const [search,setSearch]=useState("");
  const [catFilter,setCatFilter]=useState("");
  const [modalOpen,setModalOpen]=useState(false);
  const [editPlant,setEditPlant]=useState(null);
  const {confirm,dialog}=useConfirm();

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const res=await fetch("/api/admin/plants");
      const d=await res.json();
      const list=d.plants||[];
      setPlants(list);
      applyFilters(list,search,catFilter);
    }catch{showToast("Failed to load plants","error");}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{load();},[load]);

  // Trigger add modal from dashboard
  useEffect(()=>{
    if(openAddModal){setEditPlant(null);setModalOpen(true);setOpenAddModal(false);}
  },[openAddModal]);

  const applyFilters=(list,q,cat)=>{
    let r=list;
    if(q) r=r.filter(p=>p.name.toLowerCase().includes(q.toLowerCase())||
                        p.category.toLowerCase().includes(q.toLowerCase()));
    if(cat) r=r.filter(p=>p.category===cat);
    setFiltered(r);
  };

  const handleSearch=v=>{setSearch(v);applyFilters(plants,v,catFilter);};
  const handleCat=v=>{setCatFilter(v);applyFilters(plants,search,v);};

  const deletePlant=async(id,name)=>{
    const ok=await confirm("Delete Plant",`Delete "${name}"? This cannot be undone.`);
    if(!ok) return;
    try{
      const res=await fetch(`/api/plants/${id}`,{method:"DELETE"});
      const d=await res.json();
      if(d.success){showToast("Plant deleted","success");load();}
      else showToast(d.message||"Failed","error");
    }catch{showToast("Network error","error");}
  };

  const stockV=s=>s>10?"green":s>0?"yellow":"red";
  const cats=["Indoor","Outdoor","Seeds","Pots"];

  return(
    <div className="page-pad" style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
        marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{fontSize:20,fontWeight:700,color:"#1e293b"}}>Plants Management</h2>
          <p style={{fontSize:13,color:"#64748b",marginTop:2}}>
            {filtered.length} of {plants.length} plant{plants.length!==1?"s":""}
          </p>
        </div>
        <Btn onClick={()=>{setEditPlant(null);setModalOpen(true);}}>+ Add Plant</Btn>
      </div>

      {/* Filters row */}
      <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
        <SearchBar value={search} onChange={handleSearch}
          placeholder="Search by name or category…" style={{flex:"1 1 220px",minWidth:180}}/>
        <select value={catFilter} onChange={e=>handleCat(e.target.value)}
          style={{...INP,width:"auto",minWidth:140}}>
          <option value="">All Categories</option>
          {cats.map(c=><option key={c}>{c}</option>)}
        </select>
        {(search||catFilter)&&(
          <Btn variant="ghost" size="sm" onClick={()=>{setSearch("");setCatFilter("");setFiltered(plants);}}>
            Clear filters
          </Btn>
        )}
      </div>

      <TableCard>
        <DataTable cols={["Plant","Category","Price","Stock","Actions"]} loading={loading}
          empty="No plants found. Add your first plant!">
          {filtered.map(p=>(
            <tr key={p._id}>
              <td style={TD}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:44,height:44,borderRadius:10,background:"var(--g0)",
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:22,flexShrink:0,overflow:"hidden",border:"1px solid var(--g1)"}}>
                    {p.image&&p.image!=="default-plant.jpg"
                      ?<img src={`/uploads/${p.image}`} alt={p.name}
                          style={{width:"100%",height:"100%",objectFit:"cover"}}
                          onError={e=>{e.target.style.display="none";e.target.parentElement.textContent="🌿";}}/>
                      :"🌿"}
                  </div>
                  <div>
                    <div style={{fontWeight:600,fontSize:14,color:"#1e293b"}}>{p.name}</div>
                    <div style={{fontSize:11,color:"#94a3b8"}}>ID #{p._id}</div>
                  </div>
                </div>
              </td>
              <td style={TD}><Badge variant="green">{p.category}</Badge></td>
              <td style={{...TD,fontWeight:700,color:"var(--g8)",fontSize:15}}>
                ₹{p.price}
                <span style={{fontSize:11,fontWeight:500,color:"#94a3b8"}}> /{(p.unit||"per plant").replace("per ","")}</span>
              </td>
              <td style={TD}>
                <Badge variant={stockV(p.stock)}>
                  {p.stock===0?"Out of stock":`${p.stock} units`}
                </Badge>
              </td>
              <td style={TD}>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <Btn variant="outline" size="sm"
                    onClick={()=>{setEditPlant(p);setModalOpen(true);}}>✏️ Edit</Btn>
                  <Btn variant="danger" size="sm"
                    onClick={()=>deletePlant(p._id,p.name)}>🗑</Btn>
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
      </TableCard>

      <PlantModal show={modalOpen} onClose={()=>setModalOpen(false)}
        plant={editPlant} onSaved={load} showToast={showToast}/>
      {dialog}
    </div>
  );
}

// ─── ORDER DETAIL MODAL ───────────────────────────────────────────────────────
function OrderDetailModal({show,onClose,order,onStatusSaved,showToast}){
  const [status,setStatus]=useState("");
  const [saving,setSaving]=useState(false);
  const [respondingCancel,setRespondingCancel]=useState(false);

  useEffect(()=>{
    if(order){setStatus(order.status||"pending");}
  },[order]);

  if(!order) return null;

  const addr=order.address||{};
  const addrLine=[addr.street,addr.area,addr.city,addr.state,addr.pincode]
    .filter(Boolean).join(", ");

  const save=async()=>{
    setSaving(true);
    try{
      const res=await fetch(`/api/admin/orders/${order._id}/status`,{
        method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({status})
      });
      const d=await res.json();
      if(d.success){showToast("Order updated!","success");onStatusSaved();onClose();}
      else showToast(d.message||"Failed","error");
    }catch{showToast("Network error","error");}
    finally{setSaving(false);}
  };

  const respondCancellation=async(approve)=>{
    setRespondingCancel(true);
    try{
      const res=await fetch(`/api/admin/orders/${order._id}/cancellation-request`,{
        method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({approve})
      });
      const d=await res.json();
      if(d.success){showToast(d.message||"Done","success");onStatusSaved();onClose();}
      else showToast(d.message||"Failed","error");
    }catch{showToast("Network error","error");}
    finally{setRespondingCancel(false);}
  };

  const badge=STATUS_BADGE[order.status]||STATUS_BADGE.cancelled;

  return(
    <Modal show={show} onClose={onClose} title={`Order #${String(order._id).slice(-8)}`} maxWidth={500}>
      {/* Status chip */}
      <div style={{marginBottom:20,display:"flex",alignItems:"center",gap:10,
        flexWrap:"wrap"}}>
        <span style={{padding:"4px 14px",borderRadius:50,fontSize:12,fontWeight:700,
          background:badge.bg,color:badge.color}}>
          {STATUS_LABEL[order.status]||order.status}
        </span>
        <span style={{fontSize:13,color:"#64748b"}}>{fmtDate(order.created_at)}</span>
        <span style={{fontSize:13,color:"#64748b"}}>💵 Cash on Delivery</span>
      </div>

      {/* Cancellation request banner */}
      {order.cancellation_requested && (
        <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:10,
          padding:"12px 14px",marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:13,color:"#b45309",marginBottom:4}}>
            ↩️ Customer requested cancellation
          </div>
          {order.cancellation_reason && (
            <div style={{fontSize:13,color:"#78350f",marginBottom:8}}>"{order.cancellation_reason}"</div>
          )}
          <div style={{display:"flex",gap:8,marginTop:8}}>
            <Btn size="sm" onClick={()=>respondCancellation(true)} disabled={respondingCancel}>
              {respondingCancel?"Working…":"✅ Approve Cancellation"}
            </Btn>
            <Btn size="sm" variant="outline" onClick={()=>respondCancellation(false)} disabled={respondingCancel}>
              Deny Request
            </Btn>
          </div>
        </div>
      )}

      {/* Customer */}
      <div style={{background:"#f8fafc",borderRadius:10,padding:"12px 14px",marginBottom:14}}>
        <div style={{fontSize:12,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",
          letterSpacing:.5,marginBottom:6}}>Customer</div>
        <div style={{fontWeight:600,fontSize:14}}>{order.customer_name||"Guest"}</div>
        <div style={{fontSize:13,color:"#475569",marginTop:2}}>{order.customer_email}</div>
        {order.customer_phone&&<div style={{fontSize:13,color:"#475569"}}>{order.customer_phone}</div>}
        {addrLine&&<div style={{fontSize:12,color:"#64748b",marginTop:4}}>📍 {addrLine}</div>}
      </div>

      {/* Items */}
      <div style={{background:"#f8fafc",borderRadius:10,padding:"12px 14px",marginBottom:14}}>
        <div style={{fontSize:12,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",
          letterSpacing:.5,marginBottom:8}}>Order Items</div>
        {(order.items||[]).map((item,i)=>(
          <div key={i} style={{display:"flex",justifyContent:"space-between",
            fontSize:13,paddingBottom:6,marginBottom:6,
            borderBottom:i<(order.items.length-1)?"1px solid #e2e8f0":"none"}}>
            <span>🌿 {item.plant_name} <span style={{color:"#94a3b8"}}>× {item.quantity}</span></span>
            <span style={{fontWeight:600}}>{fmtINR(item.price*item.quantity)}</span>
          </div>
        ))}
        <div style={{display:"flex",justifyContent:"space-between",fontWeight:700,
          fontSize:14,paddingTop:6,borderTop:"1px solid #e2e8f0"}}>
          <span>Total</span><span style={{color:"var(--g8)"}}>{fmtINR(order.total_amount)}</span>
        </div>
      </div>

      {/* Update status */}
      <FG label="Update Status">
        <select value={status} onChange={e=>setStatus(e.target.value)} style={INP}>
          <option value="pending">⏳ Pending Confirmation</option>
          <option value="confirmed">✅ Confirmed</option>
          <option value="rejected">❌ Rejected</option>
          <option value="shipped">🚚 Shipped</option>
          <option value="delivered">🎉 Delivered</option>
          <option value="cancelled">🚫 Cancelled</option>
        </select>
      </FG>

      <div style={{display:"flex",gap:10,paddingTop:8,borderTop:"1px solid #f1f5f9"}}>
        <Btn onClick={save} disabled={saving}>{saving?"Updating…":"✅ Update Status"}</Btn>
        <Btn variant="outline" onClick={onClose}>Cancel</Btn>
      </div>
    </Modal>
  );
}

// ─── ORDERS PAGE ──────────────────────────────────────────────────────────────
function OrdersPage({showToast}){
  const [orders,setOrders]=useState([]);
  const [filtered,setFiltered]=useState([]);
  const [loading,setLoading]=useState(true);
  const [statusFilter,setStatusFilter]=useState("");
  const [search,setSearch]=useState("");
  const [editOrder,setEditOrder]=useState(null);
  const {confirm,dialog}=useConfirm();

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const res=await fetch("/api/admin/orders");
      const d=await res.json();
      const list=d.orders||[];
      setOrders(list);
      applyFilters(list,search,statusFilter);
    }catch{showToast("Failed to load orders","error");}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{load();},[load]);

  const applyFilters=(list,q,st)=>{
    let r=list;
    if(st) r=r.filter(o=>o.status===st);
    if(q){
      const lq=q.toLowerCase();
      r=r.filter(o=>
        (o.customer_name||"").toLowerCase().includes(lq)||
        (o.customer_email||"").toLowerCase().includes(lq)||
        String(o._id).includes(lq)
      );
    }
    setFiltered(r);
  };

  const handleSearch=v=>{setSearch(v);applyFilters(orders,v,statusFilter);};
  const handleStatus=v=>{setStatusFilter(v);applyFilters(orders,search,v);};

  const deleteOrder=async id=>{
    const ok=await confirm("Delete Order",`Delete order #${id}? This cannot be undone.`);
    if(!ok) return;
    try{
      const res=await fetch(`/api/admin/orders/${id}`,{method:"DELETE"});
      const d=await res.json();
      if(d.success){showToast("Order deleted","success");load();}
      else showToast(d.message||"Failed","error");
    }catch{showToast("Network error","error");}
  };

  const statusCounts=orders.reduce((acc,o)=>{acc[o.status]=(acc[o.status]||0)+1;return acc;},{});

  return(
    <div className="page-pad" style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",
        marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{fontSize:20,fontWeight:700,color:"#1e293b"}}>Orders</h2>
          <p style={{fontSize:13,color:"#64748b",marginTop:2}}>
            {filtered.length} of {orders.length} total orders
          </p>
        </div>
        <Btn variant="outline" size="sm" onClick={load}>↻ Refresh</Btn>
      </div>

      {/* Status pills summary */}
      {!loading&&orders.length>0&&(
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
          {Object.entries(STATUS_LABEL).map(([k,label])=>{
            const count=statusCounts[k]||0;
            if(count===0) return null;
            const badge=STATUS_BADGE[k];
            const active=statusFilter===k;
            return(
              <button key={k} onClick={()=>handleStatus(active?"":k)} style={{
                display:"inline-flex",alignItems:"center",gap:5,padding:"4px 12px",
                borderRadius:50,fontSize:12,fontWeight:600,cursor:"pointer",
                background:active?badge.color:badge.bg,
                color:active?"#fff":badge.color,
                border:`1.5px solid ${badge.color}`,transition:"all .15s"}}>
                {label} <span style={{fontSize:11,opacity:.8}}>({count})</span>
              </button>
            );
          })}
          {statusFilter&&(
            <button onClick={()=>handleStatus("")} style={{padding:"4px 12px",borderRadius:50,
              fontSize:12,fontWeight:600,cursor:"pointer",background:"#f1f5f9",
              color:"#475569",border:"1.5px solid #e2e8f0"}}>
              ✕ Clear
            </button>
          )}
        </div>
      )}

      {/* Search */}
      <div style={{marginBottom:16}}>
        <SearchBar value={search} onChange={handleSearch}
          placeholder="Search by customer name, email or order ID…"
          style={{maxWidth:400}}/>
      </div>

      <TableCard>
        <DataTable loading={loading} empty="No orders found."
          cols={["#","Customer","Items","Total","Status","Date","Actions"]}>
          {filtered.map(o=>{
            const badge=STATUS_BADGE[o.status]||STATUS_BADGE.cancelled;
            return(
              <tr key={o._id}>
                <td style={{...TD,fontWeight:800,color:"var(--g8)",fontSize:13}}>#{String(o._id).slice(-8)}</td>
                <td style={TD}>
                  <div style={{fontWeight:600,fontSize:13}}>{o.customer_name||"Guest"}</div>
                  <div style={{fontSize:11,color:"#64748b"}}>{o.customer_email||""}</div>
                  <div style={{fontSize:11,color:"#64748b"}}>{o.customer_phone||""}</div>
                </td>
                <td style={{...TD,maxWidth:160}}>
                  {(o.items||[]).map((item,i)=>(
                    <div key={i} style={{fontSize:12,whiteSpace:"nowrap",color:"#374151"}}>
                      {item.plant_name} <span style={{color:"#94a3b8"}}>×{item.quantity}</span>
                    </div>
                  ))}
                </td>
                <td style={{...TD,fontWeight:700,fontSize:14,color:"var(--g8)"}}>{fmtINR(o.total_amount)}</td>
                <td style={TD}>
                  <span style={{display:"inline-flex",alignItems:"center",padding:"3px 10px",
                    borderRadius:50,fontSize:11,fontWeight:700,
                    background:badge.bg,color:badge.color,whiteSpace:"nowrap"}}>
                    {STATUS_LABEL[o.status]||o.status}
                  </span>
                  {o.cancellation_requested && (
                    <div style={{marginTop:4}}>
                      <span style={{display:"inline-flex",alignItems:"center",padding:"2px 8px",
                        borderRadius:50,fontSize:10,fontWeight:700,whiteSpace:"nowrap",
                        background:"#fef3c7",color:"#d97706"}}>↩️ Cancel requested</span>
                    </div>
                  )}
                </td>
                <td style={{...TD,fontSize:12,color:"#64748b",whiteSpace:"nowrap"}}>
                  {fmtDate(o.created_at)}
                </td>
                <td style={TD}>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <Btn variant="outline" size="sm" onClick={()=>setEditOrder(o)}>✏️ Update</Btn>
                    <Btn variant="danger"  size="sm" onClick={()=>deleteOrder(o._id)}>🗑</Btn>
                  </div>
                </td>
              </tr>
            );
          })}
        </DataTable>
      </TableCard>

      <OrderDetailModal show={!!editOrder} onClose={()=>setEditOrder(null)}
        order={editOrder} onStatusSaved={load} showToast={showToast}/>
      {dialog}
    </div>
  );
}

// ─── USERS PAGE ───────────────────────────────────────────────────────────────
function UsersPage({showToast}){
  const [users,setUsers]=useState([]);
  const [filtered,setFiltered]=useState([]);
  const [loading,setLoading]=useState(true);
  const [search,setSearch]=useState("");
  const {confirm,dialog}=useConfirm();

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const res=await fetch("/api/admin/users");
      const d=await res.json();
      const list=d.users||[];
      setUsers(list);setFiltered(list);
    }catch{showToast("Failed to load users","error");}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{load();},[load]);

  const handleSearch=v=>{
    setSearch(v);
    const q=v.toLowerCase();
    setFiltered(q?users.filter(u=>
      (u.name||"").toLowerCase().includes(q)||
      (u.email||"").toLowerCase().includes(q)||
      (u.phone||"").toLowerCase().includes(q)
    ):users);
  };

  const deleteUser=async(id,name)=>{
    const ok=await confirm("Delete User",`Delete user "${name}"? All their data will be removed.`);
    if(!ok) return;
    try{
      const res=await fetch(`/api/admin/users/${id}`,{method:"DELETE"});
      const d=await res.json();
      if(d.success){showToast("User deleted","success");load();}
      else showToast(d.message||"Failed","error");
    }catch{showToast("Network error","error");}
  };

  const verified=users.filter(u=>u.is_verified).length;

  return(
    <div className="page-pad" style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",
        marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{fontSize:20,fontWeight:700,color:"#1e293b"}}>Registered Users</h2>
          <p style={{fontSize:13,color:"#64748b",marginTop:2}}>
            {users.length} total · {verified} verified
          </p>
        </div>
        <Btn variant="outline" size="sm" onClick={load}>↻ Refresh</Btn>
      </div>

      <div style={{marginBottom:16}}>
        <SearchBar value={search} onChange={handleSearch}
          placeholder="Search by name, email or phone…" style={{maxWidth:400}}/>
      </div>

      <TableCard>
        <DataTable cols={["#","User","Email","Phone","Verified","Joined","Actions"]}
          loading={loading} empty="No users registered yet.">
          {filtered.map((u,i)=>(
            <tr key={u._id}>
              <td style={{...TD,fontWeight:600,color:"#94a3b8",fontSize:13}}>{i+1}</td>
              <td style={TD}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:34,height:34,borderRadius:"50%",background:"var(--g1)",
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontWeight:700,fontSize:13,color:"var(--g8)",flexShrink:0}}>
                    {initials(u.name)}
                  </div>
                  <span style={{fontWeight:600,fontSize:14}}>{u.name||"–"}</span>
                </div>
              </td>
              <td style={{...TD,fontSize:13}}>{u.email}</td>
              <td style={{...TD,fontSize:13}}>{u.phone||"–"}</td>
              <td style={TD}>
                {u.is_verified
                  ?<Badge variant="green">✅ Verified</Badge>
                  :<Badge variant="gray">Unverified</Badge>}
              </td>
              <td style={{...TD,fontSize:12,color:"#64748b"}}>{fmtDate(u.created_at)}</td>
              <td style={TD}>
                <Btn variant="danger" size="sm"
                  onClick={()=>deleteUser(u._id,u.name||u.email)}>🗑 Delete</Btn>
              </td>
            </tr>
          ))}
        </DataTable>
      </TableCard>
      {dialog}
    </div>
  );
}

// ─── TOGGLE ───────────────────────────────────────────────────────────────────
function Toggle({checked,onChange,disabled}){
  return(
    <label style={{position:"relative",display:"inline-block",width:46,height:26,
      flexShrink:0,cursor:disabled?"not-allowed":"pointer",opacity:disabled?.5:1}}>
      <input type="checkbox" checked={checked} disabled={disabled}
        onChange={e=>!disabled&&onChange(e.target.checked)}
        style={{opacity:0,width:0,height:0,position:"absolute"}}/>
      <span style={{position:"absolute",inset:0,borderRadius:26,
        background:checked?"var(--g6)":"#cbd5e1",transition:"background .25s"}}>
        <span style={{position:"absolute",height:20,width:20,left:3,bottom:3,
          background:"#fff",borderRadius:"50%",transition:"transform .25s",
          transform:checked?"translateX(20px)":"translateX(0)",
          boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/>
      </span>
    </label>
  );
}

// ─── AI PAGE ──────────────────────────────────────────────────────────────────
function AIPage({showToast}){
  const [analytics,setAnalytics]=useState(null);
  const [settings,setSettings]=useState({
    ai_enabled:true,chatbot_enabled:true,plant_id_enabled:true,
    daily_chat_limit:10,daily_identify_limit:5
  });
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState({});

  useEffect(()=>{
    (async()=>{
      setLoading(true);
      try{
        const res=await fetch("/api/admin/ai/analytics");
        const d=await res.json();
        if(d.success){
          setAnalytics(d.analytics);
          const s=d.analytics.settings||{};
          setSettings({
            ai_enabled:         s.ai_enabled!=="false",
            chatbot_enabled:    s.chatbot_enabled!=="false",
            plant_id_enabled:   s.plant_id_enabled!=="false",
            daily_chat_limit:   Number(s.daily_chat_limit)||10,
            daily_identify_limit:Number(s.daily_identify_limit)||5,
          });
        }
      }catch{showToast("Failed to load AI analytics","error");}
      finally{setLoading(false);}
    })();
  },[]);

  const updateSetting=async(key,value)=>{
    setSettings(s=>({...s,[key]:value}));
    setSaving(s=>({...s,[key]:true}));
    try{
      const res=await fetch("/api/admin/ai/settings",{
        method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({key,value:value.toString()})
      });
      const d=await res.json();
      if(d.success) showToast("Setting saved","success");
      else showToast(d.message||"Failed","error");
    }catch{showToast("Network error","error");}
    finally{setSaving(s=>({...s,[key]:false}));}
  };

  if(loading) return <LoadingPage/>;

  const a=analytics||{};

  const SettingRow=({skey,label,desc,type="toggle"})=>(
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",
        gap:16,padding:"16px 0"}}>
        <div style={{flex:1}}>
          <div style={{fontWeight:600,fontSize:14,marginBottom:2}}>{label}</div>
          <div style={{color:"#64748b",fontSize:13}}>{desc}</div>
        </div>
        {type==="toggle"
          ?<Toggle checked={settings[skey]} onChange={v=>updateSetting(skey,v)}
              disabled={saving[skey]}/>
          :<div style={{display:"flex",alignItems:"center",gap:8}}>
            <input type="number" value={settings[skey]}
              min={1} max={type==="chat"?200:50}
              onChange={e=>updateSetting(skey,Number(e.target.value))}
              style={{width:80,padding:"7px 10px",border:"1.5px solid #e2e8f0",
                borderRadius:8,fontSize:14,textAlign:"center",outline:"none",fontFamily:"inherit"}}/>
            <span style={{fontSize:12,color:"#94a3b8"}}>per day</span>
          </div>}
      </div>
      <div style={{height:1,background:"#f1f5f9"}}/>
    </div>
  );

  return(
    <div className="page-pad" style={{padding:24}}>
      <h2 style={{fontSize:20,fontWeight:700,color:"#1e293b",marginBottom:24}}>
        AI Analytics & Settings
      </h2>

      <div className="stats-grid" style={{display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:16,marginBottom:24}}>
        <StatCard icon="💬" value={a.today_chats}       label="Chats Today"            accent="green"/>
        <StatCard icon="🔬" value={a.today_identifies}  label="Identifications Today"  accent="blue"/>
        <StatCard icon="📊" value={a.total_chats}       label="Total Chats"            accent="orange"/>
        <StatCard icon="📈" value={a.total_identifies}  label="Total Identifications"  accent="purple"/>
      </div>

      <TableCard title="⚙️ AI Feature Settings">
        <div style={{padding:"0 20px 4px"}}>
          <SettingRow skey="ai_enabled"          label="AI Features (Master Switch)"
            desc="Turn off all AI features across the store at once"/>
          <SettingRow skey="chatbot_enabled"      label="Plant Care Chatbot"
            desc="AI assistant for plant care questions"/>
          <SettingRow skey="plant_id_enabled"     label="Plant Identification"
            desc="AI-powered plant identification from photos"/>
          <SettingRow skey="daily_chat_limit"     label="Daily Chat Limit"
            desc="Maximum chat messages per user per day" type="chat"/>
          <SettingRow skey="daily_identify_limit" label="Daily Identify Limit"
            desc="Maximum plant identifications per user per day" type="identify"/>
        </div>
      </TableCard>

      {/* Usage info */}
      <div style={{background:"var(--g0)",borderRadius:12,padding:20,
        border:"1px solid var(--g1)"}}>
        <div style={{fontWeight:700,fontSize:14,color:"var(--g8)",marginBottom:8}}>
          🤖 About AI Usage
        </div>
        <p style={{fontSize:13,color:"#475569",lineHeight:1.7}}>
          The chatbot uses the Gemini AI model for plant care guidance.
          Plant identification uses the Plant.id API. Limits reset daily at midnight IST.
          The master switch overrides all individual feature settings when disabled.
        </p>
      </div>
    </div>
  );
}

// ─── PAGE TITLES ──────────────────────────────────────────────────────────────
const TITLES={dashboard:"Dashboard",plants:"Plants",orders:"Orders",users:"Users",ai:"AI Analytics"};

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function AdminApp(){
  const [authed,setAuthed]=useState(null); // null=loading
  const [page,setPage]=useState("dashboard");
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [addPlantTrigger,setAddPlantTrigger]=useState(false);
  const {toast,show:showToast}=useToast();

  // Inject CSS + responsive menu button
  useEffect(()=>{
    const style=document.createElement("style");
    style.textContent=ADMIN_CSS;
    document.head.appendChild(style);

    const updateMenuBtn=()=>{
      const btn=document.getElementById("menuToggleBtn");
      if(btn) btn.style.display=window.innerWidth<768?"block":"none";
    };
    updateMenuBtn();
    window.addEventListener("resize",updateMenuBtn);
    // Close sidebar on resize to desktop
    const closeSidebarOnDesktop=()=>{if(window.innerWidth>=768) setSidebarOpen(false);};
    window.addEventListener("resize",closeSidebarOnDesktop);

    return()=>{
      document.head.removeChild(style);
      window.removeEventListener("resize",updateMenuBtn);
      window.removeEventListener("resize",closeSidebarOnDesktop);
    };
  },[]);

  // Auth check
  useEffect(()=>{
    fetch("/api/admin/stats")
      .then(r=>{setAuthed(r.ok||r.status!==401&&r.status!==403);})
      .catch(()=>setAuthed(false));
  },[]);

  const logout=async()=>{
    await fetch("/api/admin/logout",{method:"POST"}).catch(()=>{});
    setAuthed(false);
  };

  const handleAddPlantFromDashboard=()=>{
    setPage("plants");
    // Small defer so PlantsPage mounts before the trigger fires
    setTimeout(()=>setAddPlantTrigger(true),60);
  };

  // ── Render states ──────────────────────────────────────────────────────────
  if(authed===null){
    return(
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",
        minHeight:"100vh",background:"#f8fafc",flexDirection:"column",gap:16}}>
        <Spinner size={44}/>
        <p style={{color:"#94a3b8",fontSize:14}}>Loading…</p>
      </div>
    );
  }

  if(!authed) return <LoginPage onLogin={()=>setAuthed(true)}/>;

  const renderPage=()=>{
    switch(page){
      case "dashboard": return(
        <DashboardPage
          onAddPlant={handleAddPlantFromDashboard}
          setPage={setPage}
          showToast={showToast}/>
      );
      case "plants": return(
        <PlantsPage
          showToast={showToast}
          openAddModal={addPlantTrigger}
          setOpenAddModal={setAddPlantTrigger}/>
      );
      case "orders":    return <OrdersPage showToast={showToast}/>;
      case "users":     return <UsersPage  showToast={showToast}/>;
      case "ai":        return <AIPage     showToast={showToast}/>;
      default:          return <DashboardPage onAddPlant={handleAddPlantFromDashboard} setPage={setPage} showToast={showToast}/>;
    }
  };

  return(
    <div style={{display:"flex",minHeight:"100vh",width:"100%"}}>
      <Sidebar page={page} setPage={setPage}
        open={sidebarOpen} setOpen={setSidebarOpen}
        onLogout={logout}/>

      <div className="admin-main" style={{
        marginLeft:"var(--sw)",flex:1,
        display:"flex",flexDirection:"column",
        minHeight:"100vh",minWidth:0,
        width:"calc(100% - var(--sw))"}}>
        <Topbar title={TITLES[page]||"Dashboard"}
          onMenuClick={()=>setSidebarOpen(o=>!o)}/>
        <main style={{flex:1,overflowY:"auto"}}>
          {renderPage()}
        </main>
      </div>

      <Toast toast={toast}/>
    </div>
  );
}
