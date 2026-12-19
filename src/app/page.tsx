"use client";
import { useEffect, useState } from "react";
import { detectAllergyConflicts, detectRepeatedTests } from "@/lib/alerts";

type Visit = { _id: string; hospital: string; visitDate: string; reason?: string; diagnosis?: string; allergies?: string[]; medicines?: {name:string;dose?:string;status?:string}[]; tests?: {name:string;date?:string;result?:string}[]; notes?:string; followUpDate?:string|null; followUpNote?:string; followUpStatus?:"planned"|"completed" };
const blank = { hospital:"", visitDate:new Date().toISOString().slice(0,10), reason:"", diagnosis:"", allergies:"", medicines:"", tests:"", notes:"", followUpDate:"", followUpNote:"" };
const prepItems = [
  { id: "reason", label: "Write down what you want help with and when it began" },
  { id: "medicines", label: "Bring a list or packages of medicines you currently take" },
  { id: "allergies", label: "Note allergies and what happened when exposed" },
  { id: "records", label: "Bring relevant test results or previous visit records" },
  { id: "questions", label: "Write down questions you want to ask" }
];
export default function Home() {
  const [user,setUser] = useState<any>(null), [visits,setVisits] = useState<Visit[]>([]), [authMode,setAuthMode] = useState<"login"|"register">("register");
  const [auth,setAuth] = useState({name:"",email:"",password:""}), [form,setForm] = useState(blank);
  const [reason,setReason] = useState(""), [briefing,setBriefing] = useState<any>(null), [message,setMessage] = useState(""), [busy,setBusy] = useState(false), [language,setLanguage] = useState<"en"|"bn">("en");
  const [historyQuery,setHistoryQuery] = useState(""), [checkedPrep,setCheckedPrep] = useState<string[]>([]);
  const [editingFollowUp,setEditingFollowUp] = useState<{id:string;date:string;note:string}|null>(null);
  const [exportMessage,setExportMessage] = useState("");
  const [reminderPermission,setReminderPermission] = useState<NotificationPermission|"unsupported">("default");
  const t = (en:string,bn:string) => language==="en" ? en : bn;
  const allergyMap = new Map<string,string>();
  visits.forEach(v=>(v.allergies||[]).forEach(allergy=>{
    const name=allergy.trim();
    const key=name.toLocaleLowerCase();
    if(name&&!allergyMap.has(key)) allergyMap.set(key,name);
  }));
  const uniqueAllergies = Array.from(allergyMap.values());
  const locationCount = new Set(visits.map(v=>v.hospital.trim().toLocaleLowerCase()).filter(Boolean)).size;
  const localToday = new Date();
  localToday.setMinutes(localToday.getMinutes()-localToday.getTimezoneOffset());
  const todayKey = localToday.toISOString().slice(0,10);
  const followUpVisits = visits.filter(v=>v.followUpDate||v.followUpNote).sort((a,b)=>{
    if(a.followUpStatus==="completed"&&b.followUpStatus!=="completed") return 1;
    if(a.followUpStatus!=="completed"&&b.followUpStatus==="completed") return -1;
    return (a.followUpDate||"").localeCompare(b.followUpDate||"");
  });
  const recordAlerts = [...detectAllergyConflicts(visits),...detectRepeatedTests(visits)];
  const filteredVisits = visits.filter(v => {
    const query = historyQuery.trim().toLocaleLowerCase();
    if (!query) return true;
    const fields = [v.hospital, v.reason, v.diagnosis, v.followUpNote, ...(v.allergies||[]), ...(v.medicines||[]).map(m=>m.name), ...(v.tests||[]).map(test=>test.name)];
    return fields.some(field=>field?.toLocaleLowerCase().includes(query));
  });
  function formatDateOnly(value?:string|null) {
    if(!value) return "";
    const [year,month,day]=value.slice(0,10).split("-").map(Number);
    return new Date(year,month-1,day).toLocaleDateString();
  }
  function followUpLabel(visit:Visit) {
    if(visit.followUpStatus==="completed") return "Completed";
    const date=visit.followUpDate?.slice(0,10)||"";
    if(!date) return "No date";
    if(date<todayKey) return "Past date";
    if(date===todayKey) return "Today";
    return "Upcoming";
  }
  async function updateFollowUp(id:string, changes:{followUpDate?:string|null;followUpNote?:string;followUpStatus?:"planned"|"completed"}) {
    setBusy(true);
    setMessage("");
    try {
      const response=await fetch(`/api/visits/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(changes)});
      const data=await response.json();
      if(!response.ok) {
        setMessage(data.error||"Could not update the follow-up.");
        return;
      }
      setVisits(current=>current.map(visit=>visit._id===id?{...visit,...data.visit}:visit));
      setEditingFollowUp(null);
      setMessage("Follow-up updated.");
    } catch {
      setMessage("Could not reach the server. Your follow-up was not updated.");
    } finally {
      setBusy(false);
    }
  }
  function downloadPatientRecords() {
    const data={format:"CareBridge patient records",version:1,exportedAt:new Date().toISOString(),notice:"Patient-entered demo data; may be incomplete or out of date.",patient:{name:user.name},visits};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;
    link.download=`carebridge-records-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    setExportMessage("Download requested. Store this file securely; it contains sensitive health information.");
  }
  function togglePrepItem(id:string) {
    setCheckedPrep(items=>items.includes(id)?items.filter(item=>item!==id):[...items,id]);
  }
  async function load() { const r=await fetch("/api/auth/me"); const d=await r.json(); setUser(d.user); if(d.user) { const v=await fetch("/api/visits"); const x=await v.json(); setVisits(x.visits||[]); } }
  useEffect(()=>{load()},[]);
  useEffect(()=>{
    setReminderPermission(typeof window!=="undefined"&&"Notification" in window?Notification.permission:"unsupported");
  },[]);
  function notifyFollowUps(records:Visit[],permission:NotificationPermission|"unsupported"=reminderPermission) {
    if(permission!=="granted"||!("Notification" in window)) return;
    const today=new Date();
    today.setMinutes(today.getMinutes()-today.getTimezoneOffset());
    const todayKey=today.toISOString().slice(0,10);
    const due=records.filter(visit=>visit.followUpDate&&visit.followUpStatus!=="completed"&&visit.followUpDate.slice(0,10)<=todayKey);
    if(!due.length) return;
    const storageKey="carebridge-notified-followups";
    const notified=new Set<string>(JSON.parse(localStorage.getItem(storageKey)||"[]"));
    const pending=due.filter(visit=>!notified.has(`${visit._id}:${visit.followUpDate?.slice(0,10)}`));
    if(!pending.length) return;
    pending.forEach(visit=>notified.add(`${visit._id}:${visit.followUpDate?.slice(0,10)}`));
    localStorage.setItem(storageKey,JSON.stringify([...notified]));
    new Notification("CareBridge follow-up reminder",{
      body:"A care-team follow-up date is due or past. Open CareBridge to review your record.",
      tag:"carebridge-follow-up"
    });
  }
  useEffect(()=>{
    if(reminderPermission!=="granted") return;
    const check=()=>{
      try { notifyFollowUps(visits); }
      catch { setMessage("A browser reminder could not be shown. Check notification and site storage settings."); }
    };
    check();
    const interval=window.setInterval(check,60*60*1000);
    window.addEventListener("focus",check);
    document.addEventListener("visibilitychange",check);
    return ()=>{
      window.clearInterval(interval);
      window.removeEventListener("focus",check);
      document.removeEventListener("visibilitychange",check);
    };
  },[reminderPermission,visits]);
  async function enableReminders() {
    if(reminderPermission==="unsupported") {
      setMessage("Browser notifications are not supported here.");
      return;
    }
    try {
      const permission=await Notification.requestPermission();
      setReminderPermission(permission);
      if(permission==="granted") {
        notifyFollowUps(visits,permission);
        setMessage("Browser reminders enabled. They are checked while CareBridge is open.");
      } else {
        setMessage("Notifications were not enabled. You can change this in your browser's site settings.");
      }
    } catch {
      setMessage("Could not enable browser reminders. Check your browser's notification settings.");
    }
  }
  async function submitAuth(e:any) { e.preventDefault(); setBusy(true); setMessage(""); const r=await fetch(`/api/auth/${authMode==="register"?"register":"login"}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(auth)}); const d=await r.json(); setBusy(false); if(!r.ok) return setMessage(d.error); setUser(d.user); const v=await fetch("/api/visits"); setVisits((await v.json()).visits||[]); }
  async function saveVisit(e:any) {
    e.preventDefault(); setBusy(true); setMessage("");
    const data={...form, followUpDate:form.followUpDate||undefined, followUpNote:form.followUpNote.trim(),
      allergies:form.allergies.split(",").map(x=>x.trim()).filter(Boolean),
      medicines:form.medicines.split(",").map(x=>x.trim()).filter(Boolean).map(x=>({name:x,status:"active"})),
      tests:form.tests.split(",").map(x=>x.trim()).filter(Boolean).map(x=>({name:x}))};
    const r=await fetch("/api/visits",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}); const d=await r.json(); setBusy(false);
    if(!r.ok) return setMessage(d.error); setForm(blank); setMessage(t("Visit saved.","ভিজিট সংরক্ষণ করা হয়েছে।")); const v=await fetch("/api/visits"); setVisits((await v.json()).visits||[]);
  }
  async function getBriefing(e:any) { e.preventDefault(); setBusy(true); setBriefing(null); const r=await fetch("/api/briefing",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reason})}); const d=await r.json(); setBusy(false); if(!r.ok) return setMessage(d.error); setBriefing(d); }
  async function seed() { setBusy(true); const r=await fetch("/api/demo/seed",{method:"POST"}); const d=await r.json(); setBusy(false); setMessage(d.error||"Synthetic demo history added."); const v=await fetch("/api/visits"); setVisits((await v.json()).visits||[]); }
  async function removeVisit(id:string) { if(!confirm("Delete this visit record?")) return; await fetch(`/api/visits/${id}`,{method:"DELETE"}); setVisits(v=>v.filter(x=>x._id!==id)); }
  async function logout() { await fetch("/api/auth/logout",{method:"POST"}); setUser(null); setVisits([]); setBriefing(null); }
  async function deleteAccount() { if(!confirm("Permanently delete this demo account, its MongoDB visit records, and its Geniffy memory space?")) return; await fetch("/api/account",{method:"DELETE"}); setUser(null); setVisits([]); }
  if(!user) return <main className="auth"><section className="authcard"><div className="brand">✚ CareBridge</div><p className="eyebrow">CONTINUITY OF CARE · BUILDATHON PS-01</p><h1>{t("Your health history, connected.","আপনার স্বাস্থ্য ইতিহাস, একসাথে।")}</h1><p className="muted">{t("A patient-controlled demo for carrying visit information between hospitals.","হাসপাতালের মধ্যে স্বাস্থ্যতথ্য বহনের জন্য রোগী-নিয়ন্ত্রিত ডেমো।")}</p><form onSubmit={submitAuth} className="stack">{authMode==="register"&&<input placeholder="Full name" required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})}/>}<input type="email" placeholder="Email address" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/><input type="password" placeholder="Password (8+ characters)" required minLength={8} value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/><button disabled={busy}>{busy?"Please wait…":authMode==="register"?"Create demo account":"Sign in"}</button></form><p className="muted">{message}</p><button className="linkbtn" onClick={()=>setAuthMode(authMode==="register"?"login":"register")}>{authMode==="register"?"Already registered? Sign in":"New here? Create an account"}</button><p className="tiny">Demo only. Do not enter real patient information.</p></section></main>;
  return <main className="shell">
    <header className="top"><div><div className="brand">✚ CareBridge</div><span className="sub">Continuity of Care</span></div><div className="actions"><button className="light" onClick={()=>setLanguage(language==="en"?"bn":"en")}>{language==="en"?"বাংলা":"English"}</button><span className="user">Hi, {user.name}</span><button className="light" onClick={logout}>Sign out</button></div></header>
    <div className="notice"><strong>DEMO ENVIRONMENT</strong> Use synthetic data only. Alerts are illustrative and are not clinical decision support.</div>
    <section className="hero"><div><p className="eyebrow">PATIENT-CONTROLLED HEALTH HISTORY</p><h1>{t("One health story. Every hospital.","একটি স্বাস্থ্য ইতিহাস। প্রতিটি হাসপাতালের জন্য।")}</h1><p className="muted">{t("Keep diagnoses, medicines, allergies and tests together so your next clinician has context.","রোগ নির্ণয়, ওষুধ, অ্যালার্জি ও পরীক্ষার তথ্য এক জায়গায় রাখুন।")}</p></div><div className="heroicon">✚</div></section>
    <section className="snapshot" aria-label="Care history snapshot">
      <div className="snapshot-head"><div><p className="eyebrow">YOUR CARE SNAPSHOT</p><h2>A quick view of your recorded history</h2><p className="tiny">Based only on information you have entered. It may be incomplete or out of date.</p></div><div className="passport-actions"><button className="light" onClick={()=>window.print()} disabled={visits.length===0}>Print or save as PDF</button><button className="light" onClick={downloadPatientRecords} disabled={visits.length===0}>Download records</button></div></div>
      {exportMessage&&<p className="export-message" role="status">{exportMessage}</p>}
      <div className="snapshot-grid">
        <article className="stat"><span className="stat-icon">↗</span><strong>{visits.length}</strong><span>Visits recorded</span></article>
        <article className="stat"><span className="stat-icon">⌖</span><strong>{locationCount}</strong><span>Care locations</span></article>
        <article className="stat allergy-stat"><span className="stat-icon">!</span><strong>{uniqueAllergies.length?uniqueAllergies.length:"—"}</strong><span>Allergy entries</span><small>{uniqueAllergies.length?uniqueAllergies.join(", "):"None recorded"}</small></article>
        <article className="stat"><span className="stat-icon">◷</span><strong className="stat-date">{visits[0]?new Date(visits[0].visitDate).toLocaleDateString():"—"}</strong><span>Most recent visit</span></article>
      </div>
    </section>
    <section className="panel alerts-panel" aria-live="polite">
      <div className="panelhead"><div><p className="eyebrow">AUTOMATIC RECORD CHECKS</p><h2>Items to review</h2><p className="muted">Checks run automatically against the visit details you entered.</p></div><span className="pill">{recordAlerts.length} {recordAlerts.length===1?"item":"items"}</span></div>
      {recordAlerts.length===0?<p className="alert-clear">No matching allergy or recently repeated-test patterns found in the records.</p>:<div className="alerts">{recordAlerts.map((alert,index)=><p key={`${index}-${alert}`}>⚠ {alert}</p>)}</div>}
      <p className="tiny">Illustrative rules only; these checks can miss issues or flag records that are not clinically relevant. Confirm details with a qualified clinician.</p>
    </section>
    <section className="panel followup-panel">
      <div className="panelhead"><div><p className="eyebrow">CARE TEAM FOLLOW-UPS</p><h2>Keep track of next steps</h2><p className="muted">Record dates and instructions your care team has already given you. CareBridge does not recommend follow-up timing.</p></div><div className="reminder-control">{reminderPermission==="granted"?<span className="pill green">Browser reminders on</span>:<button className="light" onClick={enableReminders} disabled={reminderPermission==="unsupported"}>{reminderPermission==="unsupported"?"Reminders unavailable":"Enable browser reminders"}</button>}<span className="tiny">Checked while this dashboard is open; notification text is generic.</span></div></div>
      {followUpVisits.length===0?<p className="muted followup-empty">No follow-ups recorded. Add a date from your care team when saving a visit.</p>:<div className="followup-list">{followUpVisits.map(visit=>{
        const status=followUpLabel(visit);
        const dateValue=visit.followUpDate?.slice(0,10)||"";
        const isEditing=editingFollowUp?.id===visit._id;
        return <article className="followup-card" key={visit._id}>
          <div className="followup-card-head"><div><p className="eyebrow">{visit.hospital}</p><h3>{formatDateOnly(visit.followUpDate)||"Date not set"}</h3></div><span className={`followup-status ${status==="Past date"?"past":status==="Completed"?"done":""}`}>{status}</span></div>
          {visit.followUpNote&&<p className="followup-note">{visit.followUpNote}</p>}
          <p className="tiny">From visit on {new Date(visit.visitDate).toLocaleDateString()}{visit.reason?` · ${visit.reason}`:""}</p>
          {isEditing?<div className="followup-edit">
            <label>Follow-up date<input type="date" value={editingFollowUp?.date||""} onChange={event=>setEditingFollowUp(current=>current?{...current,date:event.target.value}:current)}/></label>
            <label>Care-team instructions<textarea maxLength={500} rows={2} value={editingFollowUp?.note||""} onChange={event=>setEditingFollowUp(current=>current?{...current,note:event.target.value}:current)}/></label>
            <div className="followup-actions"><button disabled={busy} onClick={()=>updateFollowUp(visit._id,{followUpDate:editingFollowUp?.date||null,followUpNote:editingFollowUp?.note||"",followUpStatus:visit.followUpStatus||"planned"})}>Save changes</button><button className="light" onClick={()=>setEditingFollowUp(null)}>Cancel</button></div>
          </div>:<div className="followup-actions">
            <button className="light" onClick={()=>setEditingFollowUp({id:visit._id,date:dateValue,note:visit.followUpNote||""})}>Edit</button>
            <button className="light" disabled={busy} onClick={()=>updateFollowUp(visit._id,{followUpStatus:visit.followUpStatus==="completed"?"planned":"completed"})}>{visit.followUpStatus==="completed"?"Reopen reminder":"Mark complete"}</button>
          </div>}
        </article>;
      })}</div>}
      <p className="tiny followup-disclaimer">A past date is only a reminder that the date has passed; confirm next steps with your care team.</p>
      {message&&<p className="status-message" role="status">{message}</p>}
    </section>
    <section className="panel prep-panel">
      <div className="prep-title"><div><p className="eyebrow">BEFORE YOUR NEXT VISIT</p><h2>Make the handoff easier</h2><p className="muted">A private checklist to help you bring useful context. Your progress stays in this browser session.</p></div><span className="prep-score">{checkedPrep.length}/{prepItems.length}<small>ready</small></span></div>
      <div className="prep-list">{prepItems.map(item=><label className="prep-item" key={item.id}><input type="checkbox" checked={checkedPrep.includes(item.id)} onChange={()=>togglePrepItem(item.id)}/><span>{item.label}</span></label>)}</div>
      <p className="tiny">This checklist is for preparation only and is not medical advice.</p>
    </section>
    <section className="grid">
      <article className="panel"><div className="panelhead"><div><p className="eyebrow">NEW RECORD</p><h2>{t("Add a hospital visit","হাসপাতালের ভিজিট যোগ করুন")}</h2></div><span className="pill">MongoDB record</span></div>
        <form onSubmit={saveVisit} className="stack">
          <label>Hospital / clinic<input required value={form.hospital} onChange={e=>setForm({...form,hospital:e.target.value})} placeholder="e.g. City Care Hospital"/></label>
          <label>Visit date<input type="date" value={form.visitDate} onChange={e=>setForm({...form,visitDate:e.target.value})}/></label>
          <label>Reason for visit<input value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})} placeholder="What brought you in?"/></label>
          <label>Diagnosis<input value={form.diagnosis} onChange={e=>setForm({...form,diagnosis:e.target.value})} placeholder="As recorded by clinician"/></label>
          <label>Allergies <span className="muted">(comma-separated)</span><input value={form.allergies} onChange={e=>setForm({...form,allergies:e.target.value})} placeholder="e.g. Penicillin, peanuts"/></label>
          <label>Medicines <span className="muted">(comma-separated names)</span><input value={form.medicines} onChange={e=>setForm({...form,medicines:e.target.value})} placeholder="e.g. Paracetamol 500 mg"/></label>
          <label>Tests <span className="muted">(comma-separated)</span><input value={form.tests} onChange={e=>setForm({...form,tests:e.target.value})} placeholder="e.g. CBC, blood glucose"/></label>
          <label>Notes<textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Additional patient-confirmed details"/></label>
          <label>Follow-up date <span className="muted">(only if your care team gave you one)</span><input type="date" value={form.followUpDate} onChange={e=>setForm({...form,followUpDate:e.target.value})}/></label>
          <label>Follow-up instructions <span className="muted">(from your care team)</span><textarea rows={2} maxLength={500} value={form.followUpNote} onChange={e=>setForm({...form,followUpNote:e.target.value})} placeholder="For example, bring a report or contact the clinic"/></label>
          <button disabled={busy}>{busy?"Saving…":t("Save visit","ভিজিট সংরক্ষণ করুন")}</button>
        </form>
      </article>
      <article className="panel"><div className="panelhead"><div><p className="eyebrow">DOCTOR HANDOFF</p><h2>{t("Prepare a visit briefing","ডাক্তারের জন্য সারাংশ তৈরি করুন")}</h2></div><span className="pill green">30-second view</span></div>
        <p className="muted">{t("Enter why the patient is here now. The app retrieves relevant context before preparing the handoff.","রোগী এখন কেন এসেছেন তা লিখুন। সারাংশের আগে পূর্বের প্রাসঙ্গিক তথ্য আনা হবে।")}</p>
        <form onSubmit={getBriefing} className="stack"><label>Current visit reason<input required minLength={3} value={reason} onChange={e=>setReason(e.target.value)} placeholder="e.g. Fever and new prescription"/></label><button disabled={busy}>{busy?"Preparing…":"Get patient briefing"}</button></form>
        {briefing&&<div className="brief"><h3>Patient context</h3><p className="tiny">Current reason: {reason}</p><pre>{typeof briefing.briefing==="string"?briefing.briefing:JSON.stringify(briefing.briefing,null,2)}</pre>
          {briefing.alerts?.length>0&&<div className="alerts"><h3>Safety checks to verify</h3>{briefing.alerts.map((a:string,i:number)=><p key={i}>⚠ {a}</p>)}</div>}
          <h3>Recent structured records</h3>{briefing.recentVisits?.slice(0,4).map((v:Visit)=><div className="brief-record" key={v._id}><p className="tiny">{new Date(v.visitDate).toLocaleDateString()} · {v.hospital} · {v.diagnosis||v.reason}</p>{v.followUpDate&&<p className="tiny">Care-team follow-up: {formatDateOnly(v.followUpDate)}{v.followUpNote?` · ${v.followUpNote}`:""}</p>}</div>)}
          <p className="tiny">This is a context aid, not a diagnosis or treatment recommendation. Clinician must verify all information.</p></div>}
      </article>
    </section>
    <section className="panel history"><div className="panelhead"><div><p className="eyebrow">YOUR RECORD</p><h2>{t("Visit history","ভিজিটের ইতিহাস")} <span className="count">{visits.length}</span></h2><p className="tiny">Search across hospitals, conditions, medicines and tests.</p></div><button className="light" onClick={seed} disabled={busy||visits.length>0}>Load demo scenario</button></div>
      {visits.length>0&&<label className="history-search"><span className="sr-only">Search visit history</span><input type="search" aria-label="Search visit history" placeholder="Search your history…" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/></label>}
      {visits.length===0?<p className="muted">No visits yet. Add a visit or load the synthetic demo scenario.</p>:filteredVisits.length===0?<p className="muted empty-results">No matching visits. Try another search term.</p>:<div className="visitlist">{filteredVisits.map(v=><article className="visit" key={v._id}><div className="visithead"><div><h3>{v.hospital}</h3><p className="tiny">{new Date(v.visitDate).toLocaleDateString()} · {v.reason}</p></div><button className="delete" onClick={()=>removeVisit(v._id)}>Delete</button></div>{v.diagnosis&&<p><b>Diagnosis:</b> {v.diagnosis}</p>}{Boolean(v.allergies?.length)&&<p><b>Allergies:</b> {v.allergies?.join(", ")}</p>}{Boolean(v.medicines?.length)&&<p><b>Medicines recorded:</b> {v.medicines?.map(m=>`${m.name}${m.dose?` (${m.dose})`:""} · ${m.status}`).join("; ")}</p>}{Boolean(v.tests?.length)&&<p><b>Tests:</b> {v.tests?.map(t=>t.name).join(", ")}</p>}</article>)}</div>}
    </section>
    <footer><span>CareBridge · Studio1 Buildathon 2026 · PS-01</span><button className="linkbtn danger" onClick={deleteAccount}>Delete my account and all history</button></footer>
    <section className="print-passport">
      <header className="passport-header"><div className="brand">✚ CareBridge</div><p className="eyebrow">PATIENT-CONTROLLED CARE PASSPORT</p><h1>Health history for your next visit</h1></header>
      <p><strong>Patient:</strong> {user.name} <span className="passport-separator">·</span> <strong>Prepared:</strong> {new Date().toLocaleDateString()}</p>
      <div className="passport-warning"><strong>Patient-entered information only.</strong> This record may be incomplete or out of date. Confirm allergies, medicines, dates, and details directly with the patient before making decisions.</div>
      <h2>Allergy entries across visit records</h2>
      <p>{uniqueAllergies.length?uniqueAllergies.join(", "):"No allergies recorded in this history."}</p>
      <p className="passport-note">Allergy information has not been independently verified.</p>
      <h2>Visit history <span className="count">{visits.length}</span></h2>
      {visits.map(v=><article className="passport-visit" key={v._id}>
        <h3>{v.hospital} <span>· {new Date(v.visitDate).toLocaleDateString()}</span></h3>
        {v.reason&&<p><strong>Reason:</strong> {v.reason}</p>}
        {v.diagnosis&&<p><strong>Diagnosis recorded:</strong> {v.diagnosis}</p>}
        {Boolean(v.allergies?.length)&&<p><strong>Allergies recorded:</strong> {v.allergies?.join(", ")}</p>}
        {Boolean(v.medicines?.length)&&<p><strong>Medicines recorded at this visit:</strong> {v.medicines?.map(m=>`${m.name}${m.dose?` (${m.dose})`:""}${m.status?` — ${m.status}`:""}`).join("; ")}</p>}
        {Boolean(v.tests?.length)&&<p><strong>Tests:</strong> {v.tests?.map(test=>`${test.name}${test.result?` — ${test.result}`:""}`).join("; ")}</p>}
        {v.notes&&<p><strong>Notes:</strong> {v.notes}</p>}
        {v.followUpDate&&<p><strong>Care-team follow-up date:</strong> {formatDateOnly(v.followUpDate)}{v.followUpStatus==="completed"?" (marked complete)":""}</p>}
        {v.followUpNote&&<p><strong>Care-team follow-up instructions:</strong> {v.followUpNote}</p>}
      </article>)}
      <p className="passport-footer">CareBridge demo · Use synthetic data only · This document is a patient-held summary, not a medical record or clinical recommendation.</p>
    </section>
  </main>;
}