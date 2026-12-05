import React, { useEffect, useMemo, useState } from "react";
import {
  AlarmClock, Plus, MoreVertical, ChevronLeft, ChevronRight, X, Check,
  Sparkles, Clock3, Timer, Settings2, ShieldCheck, AlertTriangle,
  Pause, Play, RotateCcw, Trash2, Pencil, Undo2, WifiOff, Info,
  Moon, Sun, CalendarDays, Bell, Zap
} from "lucide-react";

const initialAlarms = [
  { id: 1, hour: 7, minute: 0, period: "AM", label: "Wake up", days: ["Mon","Tue","Wed","Thu","Fri"], enabled: true, group: "Daily routine" },
  { id: 2, hour: 8, minute: 30, period: "AM", label: "Prepare for class", days: ["Mon","Wed","Fri"], enabled: true, group: "School" },
  { id: 3, hour: 9, minute: 0, period: "PM", label: "Review and study", days: ["Mon","Tue","Wed","Thu","Sun"], enabled: false, group: "Daily routine" }
];
const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const fmt = (h,m) => `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
const displayTime = (a) => `${String(a.hour).padStart(2,"0")}:${String(a.minute).padStart(2,"0")}`;
const readStore = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};

export default function App() {
  const [tab, setTab] = useState("alarms");
  const [alarms, setAlarms] = useState(() => readStore("vivo-clock-alarms", initialAlarms));
  const [timers, setTimers] = useState(() => readStore("vivo-clock-timers", [
    {id:1, label:"Study break", duration:300, remaining:300, running:false},
    {id:2, label:"Focus session", duration:1500, remaining:1500, running:false}
  ]));
  const [modal, setModal] = useState(null);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState("");
  const [smartText, setSmartText] = useState("");
  const [aiResult, setAiResult] = useState(null);
  const [offline, setOffline] = useState(false);
  const [dark, setDark] = useState(true);
  const [now, setNow] = useState(new Date());
  const [selected, setSelected] = useState([]);
  const [undoData, setUndoData] = useState(null);

  useEffect(() => { localStorage.setItem("vivo-clock-alarms", JSON.stringify(alarms)); }, [alarms]);
  useEffect(() => { localStorage.setItem("vivo-clock-timers", JSON.stringify(timers)); }, [timers]);
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  useEffect(() => {
    const id = setInterval(() => setTimers(ts => ts.map(t => t.running && t.remaining > 0 ? {...t, remaining:t.remaining-1, running:t.remaining-1 > 0} : t)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(id);
  }, [toast]);

  const timeText = now.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
  const dateText = now.toLocaleDateString([], {weekday:"long", month:"long", day:"numeric"});
  const groups = useMemo(() => [...new Set(alarms.map(a => a.group || "Other"))], [alarms]);

  function toggleAlarm(id) { setAlarms(a => a.map(x => x.id === id ? {...x, enabled:!x.enabled} : x)); }
  function removeAlarm(id) {
    const old = alarms.find(a => a.id === id);
    setUndoData(old);
    setAlarms(a => a.filter(x => x.id !== id));
    setToast("Alarm deleted");
  }
  function undoDelete() {
    if (undoData) { setAlarms(a => [...a, undoData]); setUndoData(null); setToast("Alarm restored"); }
  }
  function saveAlarm(data) {
    if (editing) setAlarms(a => a.map(x => x.id === editing.id ? {...data, id:editing.id} : x));
    else setAlarms(a => [...a, {...data, id:Date.now()}]);
    setModal(null); setEditing(null); setToast(editing ? "Alarm updated" : "Alarm added");
  }
  function openNew() { setEditing(null); setModal("alarm"); }
  function openEdit(a) { setEditing(a); setModal("alarm"); }

  function parseSmartSchedule() {
    const raw = smartText.trim();
    if (!raw) return;
    if (offline) { setAiResult({kind:"offline", message:"Smart Schedule is unavailable while offline. You can still add alarms manually."}); return; }
    const lower = raw.toLowerCase();
    const timeMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);
    if (!timeMatch) {
      setAiResult({kind:"clarify", message:"I couldn't identify an exact time. Please include AM or PM, for example: 7:00 AM."});
      return;
    }
    const hour = Number(timeMatch[1]), minute = Number(timeMatch[2] || 0), period = timeMatch[3].toUpperCase();
    if (hour < 1 || hour > 12 || minute > 59) {
      setAiResult({kind:"clarify", message:"That time does not look valid. Please check the hour and minutes."});
      return;
    }
    let days = [];
    if (lower.includes("weekday") || lower.includes("weekdays")) days = ["Mon","Tue","Wed","Thu","Fri"];
    else if (lower.includes("weekend")) days = ["Sat","Sun"];
    else if (lower.includes("every day") || lower.includes("daily")) days = dayNames;
    else {
      days = dayNames.filter(d => lower.includes(d.toLowerCase()));
      if (!days.length) days = [dayNames[new Date().getDay()]];
    }
    const label = lower.includes("wake") ? "Wake up" : lower.includes("class") ? "Prepare for class" : "Smart Schedule alarm";
    setAiResult({kind:"preview", data:{hour, minute, period, days, label, group:"Smart Schedule"}, message:"Review the proposed alarm before adding it."});
  }
  function acceptSmart() {
    if (aiResult?.data) { setAlarms(a => [...a, {...aiResult.data, id:Date.now(), enabled:true}]); setAiResult(null); setSmartText(""); setToast("Alarm added"); }
  }

  function addTimer(seconds, label) {
    setTimers(t => [...t, {id:Date.now(), label, duration:seconds, remaining:seconds, running:false}]);
  }
  function updateTimer(id, patch) { setTimers(t => t.map(x => x.id === id ? {...x,...patch} : x)); }
  function formatSeconds(s) { const n = Math.max(0,s); return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`; }

  return (
    <div className={`app ${dark ? "dark" : "light"}`}>
      <div className="phone-shell">
        <header className="topbar">
          <div className="statusline"><span>{now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span><span>● ● ▰</span></div>
          <div className="brandrow">
            <div><div className="eyebrow">VIVO CLOCK CONCEPT</div><h1>{tab === "alarms" ? "Alarms" : tab === "timers" ? "Timers" : "Reliability"}</h1></div>
            <button className="icon-btn" aria-label="Toggle theme" onClick={() => setDark(v => !v)}>{dark ? <Sun/> : <Moon/>}</button>
          </div>
        </header>

        {tab === "alarms" && <main className="content">
          <section className="reliability-banner">
            <div className="banner-icon"><ShieldCheck size={20}/></div>
            <div className="banner-copy"><b>Alarm reliability check</b><span>Review settings that may affect alarms.</span></div>
            <button className="text-btn" onClick={() => setTab("reliability")}>Check</button>
          </section>

          <section className="smart-card">
            <div className="smart-heading"><div className="smart-icon"><Sparkles size={17}/></div><div><b>Smart Schedule</b><small>Describe the alarm you need</small></div><span className="beta">BETA</span></div>
            <textarea value={smartText} onChange={e => setSmartText(e.target.value)} placeholder="Example: Wake me up at 7:00 AM on weekdays" rows="2"/>
            <div className="smart-actions"><span className="subtle"><Info size={13}/> Review before saving</span><button className="primary-btn compact" onClick={parseSmartSchedule}><Sparkles size={15}/> Create</button></div>
            {aiResult && <div className={`ai-result ${aiResult.kind}`}>
              <div className="result-title">{aiResult.kind === "preview" ? "Proposed alarm" : aiResult.kind === "offline" ? "Offline mode" : "Need clarification"}</div>
              <p>{aiResult.message}</p>
              {aiResult.data && <div className="proposal"><strong>{displayTime(aiResult.data)} {aiResult.data.period}</strong><span>{aiResult.data.label} · {aiResult.data.days.join(", ")}</span></div>}
              {aiResult.data && <button className="primary-btn full" onClick={acceptSmart}><Check size={15}/> Confirm and add</button>}
              <button className="quiet-btn" onClick={() => setAiResult(null)}>Dismiss</button>
            </div>}
            <div className="disclosure"><Info size={12}/> This demo uses a simple local parser. It does not send your text to an AI service.</div>
          </section>

          <div className="section-head"><div><h2>Your alarms</h2><p>{alarms.filter(a => a.enabled).length} active alarms</p></div><button className="filter-btn" onClick={() => setSelected(selected.length ? [] : alarms.map(a => a.id))}>{selected.length ? "Cancel" : "Select"}</button></div>
          {groups.length === 0 && <div className="empty"><AlarmClock size={30}/><b>No alarms yet</b><span>Add an alarm or try Smart Schedule.</span></div>}
          {groups.map(group => <section className="alarm-group" key={group}><div className="group-title">{group}</div>
            {alarms.filter(a => (a.group || "Other") === group).map(a => <article className={`alarm-row ${!a.enabled ? "disabled" : ""}`} key={a.id}>
              {selected.length > 0 && <input className="selectbox" type="checkbox" checked={selected.includes(a.id)} onChange={() => setSelected(s => s.includes(a.id) ? s.filter(x=>x!==a.id) : [...s,a.id])}/>}
              <button className="alarm-main" onClick={() => openEdit(a)}><div className="alarm-time">{displayTime(a)} <span>{a.period}</span></div><div className="alarm-meta">{a.label} <span>·</span> {a.days.length === 7 ? "Every day" : a.days.join(" ")}</div></button>
              <button className={`toggle ${a.enabled ? "on" : ""}`} aria-label="Toggle alarm" onClick={() => toggleAlarm(a.id)}><span/></button>
              <button className="more-btn" aria-label="Alarm options" onClick={() => openEdit(a)}><MoreVertical size={17}/></button>
            </article>)}
          </section>)}
          {selected.length > 0 && <button className="danger-btn full" onClick={() => {setAlarms(a=>a.filter(x=>!selected.includes(x.id)));setSelected([]);setToast("Selected alarms deleted");}}>Delete selected ({selected.length})</button>}
          <button className="fab" onClick={openNew}><Plus size={22}/> Add alarm</button>
        </main>}

        {tab === "timers" && <main className="content">
          <div className="timer-intro"><div className="round-icon"><Timer size={23}/></div><div><h2>Multiple timers</h2><p>Run more than one timer at a time.</p></div></div>
          <div className="preset-row">{[[60,"1 min"],[300,"5 min"],[600,"10 min"],[1500,"25 min"]].map(([s,l])=><button key={s} className="preset" onClick={()=>addTimer(s,l)}><Plus size={13}/>{l}</button>)}</div>
          {timers.map(t=><article className="timer-card" key={t.id}><div className="timer-card-top"><div><b>{t.label}</b><span>{t.running ? "Running" : t.remaining === 0 ? "Finished" : "Paused"}</span></div><button className="icon-btn small" onClick={()=>setTimers(ts=>ts.filter(x=>x.id!==t.id))}><Trash2 size={16}/></button></div><div className="timer-digits">{formatSeconds(t.remaining)}</div><div className="timer-controls"><button className="primary-btn" onClick={()=>updateTimer(t.id,{running:!t.running && t.remaining>0})}>{t.running?<Pause size={16}/>:<Play size={16}/>} {t.running?"Pause":"Start"}</button><button className="secondary-btn" onClick={()=>updateTimer(t.id,{remaining:t.duration,running:false})}><RotateCcw size={16}/> Reset</button><button className="secondary-btn" onClick={()=>updateTimer(t.id,{remaining:t.remaining+60})}>+1 min</button></div></article>)}
          <button className="outline-btn full" onClick={()=>addTimer(600,`Timer ${timers.length+1}`)}><Plus size={17}/> Add another timer</button>
          <p className="disclosure timer-note"><Info size={13}/> Timers run while this demo page remains open. Browser background limits may affect timing.</p>
        </main>}

        {tab === "reliability" && <main className="content">
          <div className="diagnostic-hero"><div className="diagnostic-check"><ShieldCheck size={28}/></div><h2>Alarm reliability</h2><p>These checks are guidance for the prototype. Actual settings depend on your Android device.</p></div>
          <div className="diagnostic-list">
            <div className="diagnostic-item"><div className="diag-icon good"><Check size={17}/></div><div><b>Alarm permissions</b><span>Concept check only. Verify exact-alarm permission in Android settings.</span></div><span className="status">Review</span></div>
            <div className="diagnostic-item"><div className="diag-icon warn"><AlertTriangle size={17}/></div><div><b>Battery restrictions</b><span>Battery optimization can affect background behavior on some devices.</span></div><span className="status warn-text">Check</span></div>
            <div className="diagnostic-item"><div className="diag-icon warn"><Bell size={17}/></div><div><b>Alarm volume</b><span>Check your system alarm volume and selected alarm sound.</span></div><span className="status warn-text">Check</span></div>
            <div className="diagnostic-item"><div className="diag-icon neutral"><WifiOff size={17}/></div><div><b>Offline availability</b><span>Saved alarms in this prototype stay in this browser on this device.</span></div><span className="status">Local</span></div>
          </div>
          <div className="note-card"><Info size={17}/><p><b>Important limitation</b><br/>This is a web prototype, not a native Android app. It cannot inspect Vivo system settings, schedule real OS alarms, or guarantee alerts when the browser is closed.</p></div>
          <button className="outline-btn full" onClick={()=>setOffline(v=>!v)}><WifiOff size={16}/>{offline?"Simulate online":"Simulate offline"}: {offline?"On":"Off"}</button>
          <p className="disclosure">Offline simulation affects Smart Schedule only. Manual alarm editing remains available.</p>
        </main>}

        <nav className="bottom-nav">
          <button className={tab==="alarms"?"active":""} onClick={()=>setTab("alarms")}><AlarmClock/><span>Alarms</span></button>
          <button className={tab==="timers"?"active":""} onClick={()=>setTab("timers")}><Timer/><span>Timers</span></button>
          <button className={tab==="reliability"?"active":""} onClick={()=>setTab("reliability")}><ShieldCheck/><span>Reliability</span></button>
        </nav>
        {toast && <div className="toast"><Check size={16}/>{toast}{undoData && toast==="Alarm deleted" && <button onClick={undoDelete}><Undo2 size={14}/> Undo</button>}</div>}
        {modal === "alarm" && <AlarmModal alarm={editing} onClose={()=>{setModal(null);setEditing(null);}} onSave={saveAlarm} onDelete={editing?()=>{removeAlarm(editing.id);setModal(null);setEditing(null);}:null}/>}
      </div>
    </div>
  );
}

function AlarmModal({alarm,onClose,onSave,onDelete}) {
  const [hour,setHour]=useState(alarm?.hour ?? 7);
  const [minute,setMinute]=useState(alarm?.minute ?? 0);
  const [period,setPeriod]=useState(alarm?.period ?? "AM");
  const [label,setLabel]=useState(alarm?.label ?? "");
  const [days,setDays]=useState(alarm?.days ?? ["Mon","Tue","Wed","Thu","Fri"]);
  const [group,setGroup]=useState(alarm?.group ?? "Daily routine");
  const [exception,setException]=useState(false);
  const [exceptionDate,setExceptionDate]=useState("");
  const [error,setError]=useState("");
  function save() {
    if (!label.trim()) {setError("Please enter an alarm label.");return;}
    if (hour<1||hour>12||minute<0||minute>59) {setError("Enter a valid time.");return;}
    if (!days.length) {setError("Choose at least one repeat day.");return;}
    onSave({hour:Number(hour),minute:Number(minute),period,label:label.trim(),days,group,exception:exception?exceptionDate:null,enabled:alarm?.enabled ?? true});
  }
  return <div className="modal-backdrop" onClick={onClose}><div className="modal-sheet" onClick={e=>e.stopPropagation()}>
    <div className="sheet-handle"/><div className="modal-head"><div><div className="eyebrow">{alarm?"EDIT ALARM":"NEW ALARM"}</div><h2>{alarm?"Edit alarm":"Set an alarm"}</h2></div><button className="icon-btn" onClick={onClose}><X/></button></div>
    <div className="time-editor"><input aria-label="Hour" type="number" min="1" max="12" value={hour} onChange={e=>setHour(e.target.value)}/><b>:</b><input aria-label="Minute" type="number" min="0" max="59" value={String(minute).padStart(2,"0")} onChange={e=>setMinute(e.target.value)}/><div className="period-picker"><button className={period==="AM"?"chosen":""} onClick={()=>setPeriod("AM")}>AM</button><button className={period==="PM"?"chosen":""} onClick={()=>setPeriod("PM")}>PM</button></div></div>
    <label className="field-label">Alarm label<input value={label} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Wake up"/></label>
    <label className="field-label">Routine group<select value={group} onChange={e=>setGroup(e.target.value)}><option>Daily routine</option><option>School</option><option>Work</option><option>Personal</option></select></label>
    <div className="field-label">Repeat days</div><div className="day-picker">{dayNames.map(d=><button key={d} className={days.includes(d)?"selected":""} onClick={()=>setDays(v=>v.includes(d)?v.filter(x=>x!==d):[...v,d])}>{d[0]}</button>)}</div>
    <div className="exception-box"><label><input type="checkbox" checked={exception} onChange={e=>setException(e.target.checked)}/> Add a one-day exception</label>{exception&&<input type="date" value={exceptionDate} onChange={e=>setExceptionDate(e.target.value)}/>}</div>
    {error&&<p className="form-error">{error}</p>}
    <button className="primary-btn full save-btn" onClick={save}><Check size={17}/> Save alarm</button>
    {onDelete&&<button className="delete-link" onClick={onDelete}><Trash2 size={15}/> Delete alarm</button>}
  </div></div>;
}
