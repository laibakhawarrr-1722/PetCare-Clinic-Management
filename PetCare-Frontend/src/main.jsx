import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, CalendarDays, Cat, Dog, Heart, LayoutDashboard, PawPrint,
  Stethoscope, Syringe, Users, Search, Plus, Bell, Menu, X, ChevronRight,
  Clock3, CheckCircle2, AlertCircle, RefreshCw, Trash2, Edit3, Sparkles,
  UserRound, Settings, KeyRound, LogOut, CalendarCheck
} from "lucide-react";
import "./style.css";
import Login from "./Login";
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const nav = [
  ["Dashboard", LayoutDashboard], ["Owners", Users], ["Pets", PawPrint],
  ["Doctors", Stethoscope], ["Appointments", CalendarDays],
  ["Medical Records", Activity], ["Vaccinations", Syringe]
];
const routes = {
  Owners: "/api/owners", Pets: "/api/pets", Doctors: "/api/doctors",
  Appointments: "/api/appointments", "Medical Records": "/api/medical-records",
  Vaccinations: "/api/vaccinations"
};
const emptyForms = {
  Owners: {name:"",phone:"",email:"",address:""},
  Pets: {name:"",species:"Dog",custom_species:"",breed:"",age:"",gender:"Female",owner_id:""},
  Doctors: {name:"",specialization:"",phone:"",email:""},
  Appointments: {pet_id:"",doctor_id:"",appointment_date:"",reason:"",status:"Scheduled"},
  "Medical Records": {pet_id:"",doctor_id:"",diagnosis:"",treatment:"",record_date:new Date().toISOString().slice(0,10)},
  Vaccinations: {pet_id:"",vaccine_name:"",vaccination_date:new Date().toISOString().slice(0,10),next_due_date:""}
};
const prettyDate = v => v ? new Date(v).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}) : "—";
function App(){
  const [loggedIn, setLoggedIn] = useState(false);
  const [page,setPage]=useState("Dashboard"), [data,setData]=useState({}), [loading,setLoading]=useState(false);
  const [error,setError]=useState(""), [notice,setNotice]=useState(""), [search,setSearch]=useState("");
  const [modal,setModal]=useState(false), [form,setForm]=useState({}), [editId,setEditId]=useState(null);
  const [mobile,setMobile]=useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [readNotifications, setReadNotifications] = useState([]);
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("petcare_user") || "null"); }
    catch { return null; }
  });
  const [accountModal, setAccountModal] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [accountForm, setAccountForm] = useState({ full_name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({
    current_password: "", new_password: "", confirm_password: ""
  });
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const notifications = useMemo(() => {
    const items = [];

    (data.Appointments || []).slice(0, 5).forEach((appointment, index) => {
      items.push({
        id: `appointment-${appointment.appointment_id ?? index}`,
        title: "Appointment update",
        message: `${appointment.pet_name || "Pet"} — ${prettyDate(appointment.appointment_date)}`,
        page: "Appointments",
        type: "appointment"
      });
    });

    (data.Vaccinations || []).filter(vaccine => vaccine.next_due_date).slice(0, 5).forEach((vaccine, index) => {
      items.push({
        id: `vaccination-${vaccine.vaccine_id ?? index}`,
        title: "Vaccination reminder",
        message: `${vaccine.pet_name || "Pet"} — Due ${prettyDate(vaccine.next_due_date)}`,
        page: "Vaccinations",
        type: "vaccination"
      });
    });

    return items;
  }, [data]);

  const unreadCount = notifications.filter(item => !readNotifications.includes(item.id)).length;

  const openAccountSettings = async () => {
    setProfileOpen(false);
    try {
      const r = await fetch(`${API}/api/account/profile`, { credentials: "include" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not load profile");
      setCurrentUser(j.user);
      localStorage.setItem("petcare_user", JSON.stringify(j.user));
      setAccountForm({
        full_name: j.user.full_name || "",
        email: j.user.email || ""
      });
      setAccountModal(true);
    } catch (e) {
      notify(e.message + ". Check that you are logged in and Flask is running.");
    }
  };

  const saveAccountSettings = async e => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const r = await fetch(`${API}/api/account/profile`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(accountForm)
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not update profile");
      const updatedUser = j.user || { ...currentUser, ...accountForm };
      setCurrentUser(updatedUser);
      localStorage.setItem("petcare_user", JSON.stringify(updatedUser));
      setAccountModal(false);
      notify(j.message || "Profile updated successfully.");
    } catch (e) {
      notify(e.message);
    } finally {
      setSavingAccount(false);
    }
  };

  const openPasswordSettings = () => {
    setProfileOpen(false);
    setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
    setPasswordModal(true);
  };

  const saveNewPassword = async e => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const r = await fetch(`${API}/api/account/change-password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordForm)
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not change password");
      setPasswordModal(false);
      setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
      notify(j.message || "Password changed successfully.");
    } catch (e) {
      notify(e.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API}/api/logout`, { method: "POST", credentials: "include" });
    } catch (e) {
      // Local logout still proceeds if the server cannot be reached.
    }
    localStorage.removeItem("petcare_user");
    setCurrentUser(null);
    setLoggedIn(false);
    setProfileOpen(false);
    setNotificationsOpen(false);
    setAccountModal(false);
    setPasswordModal(false);
  };
  const load = async (p=page) => {
    if(p==="Dashboard"){ await Promise.all(["Owners","Pets","Doctors","Appointments","Medical Records","Vaccinations"].map(x=>loadOne(x))); return; }
    await loadOne(p);
  };
  const loadOne = async p => {
    try { setLoading(true); const r=await fetch(API+routes[p]); if(!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      const j=await r.json(); setData(d=>({...d,[p]:Array.isArray(j)?j:[]})); setError("");
    } catch(e){setError(`Could not load ${p}. Make sure Flask is running at ${API}. ${e.message}`); setData(d=>({...d,[p]:[]}));}
    finally{setLoading(false);}
  };
  useEffect(()=>{load(page);},[page]);

  useEffect(() => {
    if (!loggedIn) return;
    fetch(`${API}/api/account/profile`, { credentials: "include" })
      .then(async r => {
        const j = await r.json();
        if (r.ok && j.user) {
          setCurrentUser(j.user);
          localStorage.setItem("petcare_user", JSON.stringify(j.user));
        }
      })
      .catch(() => {});
  }, [loggedIn]);
  const notify = msg => {setNotice(msg); setTimeout(()=>setNotice(""),3500);};
  const openAdd = () => {setEditId(null);setForm({...emptyForms[page]});setModal(true);};
  const submit = async e => {
    e.preventDefault(); const body={...form};
    if (page === "Pets") {
      if (body.species === "Other") body.species = (body.custom_species || "").trim();
      delete body.custom_species;
    }
    ["age","owner_id","pet_id","doctor_id"].forEach(k=>{if(body[k]!==undefined && body[k]!=="") body[k]=Number(body[k]);});
    if(body.age==="") body.age=null;
    try {
      const url=API+(page==="Pets" && editId ? `/api/pets/${editId}` : routes[page]);
      const r=await fetch(url,{method:page==="Pets"&&editId?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const j=await r.json(); if(!r.ok) throw new Error(j.error||"Request failed");
      setModal(false);notify(j.message||"Saved successfully");load(page);
    } catch(e){notify("Could not save: "+e.message);}
  };
  const removePet = async id => {
    if(!confirm("Delete this pet record?")) return;
    try{const r=await fetch(`${API}/api/pets/${id}`,{method:"DELETE"});const j=await r.json();if(!r.ok)throw new Error(j.error||"Delete failed");notify(j.message);load("Pets");}
    catch(e){notify(e.message);}
  };
  const filtered = (data[page]||[]).filter(row=>JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
  const all = p=>data[p]||[];
  const stats=[["Total pets",all("Pets").length,"paw"],["Pet owners",all("Owners").length,"users"],["Our doctors",all("Doctors").length,"doctor"],["Appointments",all("Appointments").length,"calendar"]];
  const title = page==="Dashboard"?"A little more love, a lot more care.":page;
  if (!loggedIn) {
  return (
    <Login
      onLogin={(data) => {
        localStorage.setItem("petcare_user", JSON.stringify(data.user));
        setCurrentUser(data.user);
        setLoggedIn(true);
      }}
    />
  );
}
  return <div className="app-shell">
    <aside className={`sidebar ${mobile?"show":""}`}>
      <div className="brand"><div className="brand-mark"><PawPrint size={23}/></div><div><b>petcare<span>.</span></b><small>VETERINARY CLINIC</small></div><button className="mobile-close" onClick={()=>setMobile(false)}><X/></button></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([n,I])=><button key={n} className={`nav-item ${page===n?"active":""}`} onClick={()=>{setPage(n);setSearch("");setMobile(false)}}><I size={18}/><span>{n}</span>{n==="Appointments"&&<i>{all(n).length}</i>}</button>)}
      <div className="sidebar-note"><div className="note-icon"><Heart size={17}/></div><b>Care starts here</b><p>Every paw deserves a healthy, happy life.</p><span>Made with love ♡</span></div>
      <div className="profile-wrap">
        <button
          type="button"
          className="profile profile-trigger"
          onClick={() => {
            setProfileOpen(open => !open);
            setNotificationsOpen(false);
          }}
          aria-expanded={profileOpen}
        >
          <div className="avatar">PC</div>
          <div><b>Clinic Admin</b><small>Administrator</small></div>
          <ChevronRight size={16}/>
        </button>

        {profileOpen && (
          <div className="profile-dropdown">
            <div className="dropdown-heading">
              <b>{currentUser?.full_name || "Clinic Admin"}</b>
              <small>{currentUser?.email || "Administrator account"}</small>
            </div>
            <button type="button" onClick={openAccountSettings}>
              <UserRound size={16}/> My Profile
            </button>
            <button type="button" onClick={openAccountSettings}>
              <Settings size={16}/> Account Settings
            </button>
            <button type="button" onClick={openPasswordSettings}>
              <KeyRound size={16}/> Change Password
            </button>
            <div className="dropdown-divider"/>
            <button type="button" className="logout-option" onClick={logout}>
              <LogOut size={16}/> Logout
            </button>
          </div>
        )}
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">PetCare <ChevronRight size={14}/> <b>{page}</b></div><div className="top-actions"><span className="today">{new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}</span><button className="icon-btn" title="Refresh" onClick={()=>load(page)}><RefreshCw size={17}/></button><div className="notification-wrap">
          <button
            type="button"
            className="bell"
            title="Notifications"
            onClick={() => {
              setNotificationsOpen(open => !open);
              setProfileOpen(false);
            }}
            aria-expanded={notificationsOpen}
          >
            <Bell size={18}/>
            {unreadCount > 0 && <i/>}
          </button>

          {notificationsOpen && (
            <div className="notification-dropdown">
              <div className="dropdown-heading notification-heading">
                <div>
                  <b>Notifications</b>
                  <small>{unreadCount} unread</small>
                </div>
                <button
                  type="button"
                  onClick={() => setReadNotifications(notifications.map(item => item.id))}
                >Mark all read</button>
              </div>

              {notifications.length > 0 ? notifications.map(item => (
                <button
                  type="button"
                  className="notification-item"
                  key={item.id}
                  onClick={() => {
                    setReadNotifications(current => [...new Set([...current, item.id])]);
                    setPage(item.page);
                    setNotificationsOpen(false);
                  }}
                >
                  {item.type === "appointment" ? <CalendarCheck size={19}/> : <Syringe size={19}/>}
                  <span>
                    <b>{item.title}</b>
                    <small>{item.message}</small>
                  </span>
                  {!readNotifications.includes(item.id) && <i/>}
                </button>
              )) : (
                <div className="no-notifications">You are all caught up. No notifications yet.</div>
              )}
            </div>
          )}
        </div>
        <div className="top-profile-wrap" style={{ position: "relative" }}>
          <button
            type="button"
            className="avatar small-avatar"
            title="Open profile menu"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen(open => !open);
              setNotificationsOpen(false);
            }}
            style={{ cursor: "pointer", border: 0, font: "inherit" }}
          >PC</button>
          {profileOpen && (
            <div className="profile-dropdown top-profile-dropdown" style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, bottom: "auto", zIndex: 50 }}>
              <div className="dropdown-heading">
                <b>{currentUser?.full_name || "Clinic Admin"}</b>
                <small>{currentUser?.email || "Administrator account"}</small>
              </div>
              <button type="button" onClick={openAccountSettings}><UserRound size={16}/> My Profile</button>
              <button type="button" onClick={openAccountSettings}><Settings size={16}/> Account Settings</button>
              <button type="button" onClick={openPasswordSettings}><KeyRound size={16}/> Change Password</button>
              <div className="dropdown-divider"/>
              <button type="button" className="logout-option" onClick={logout}><LogOut size={16}/> Logout</button>
            </div>
          )}
        </div>
      </div></header>
      <section className="content">
        <div className="hero-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR CLINIC, YOUR CARE</div><h1>{page==="Dashboard"?<>Hello, <em>PetCare!</em></>:title}</h1><p>{page==="Dashboard"?"Making every little paw healthier and happier.":"Everything you need to keep your clinic running smoothly."}</p></div>{page!=="Dashboard"&&routes[page]&&<button className="primary" onClick={openAdd}><Plus size={17}/> Add {page==="Medical Records"?"Record":page==="Appointments"?"Appointment":page==="Vaccinations"?"Vaccination":page.slice(0,-1)}</button>}</div>
        {error&&<div className="alert"><AlertCircle size={17}/><span>{error}</span><button onClick={()=>load(page)}>Retry</button></div>}
        {page==="Dashboard"? <Dashboard stats={stats} data={data} setPage={setPage} loading={loading}/> :
          <><div className="toolbar"><div className="search"><Search size={17}/><input placeholder={`Search ${page.toLowerCase()}...`} value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="count">{filtered.length} records</span></div>
          <DataTable page={page} rows={filtered} loading={loading} onDelete={removePet} onEdit={row=>{const standardSpecies=["Dog","Cat","Bird","Rabbit","Hamster","Snake"];setEditId(row.pet_id);setForm({...row,species:standardSpecies.includes(row.species)?row.species:"Other",custom_species:standardSpecies.includes(row.species)?"":(row.species||"")});setModal(true)}}/></>}
        <footer>© 2026 PetCare Clinic <span>Compassion in every little detail <Heart size={13}/></span></footer>
      </section>
    </main>
    {modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="modal" onSubmit={submit}><div className="modal-head"><div><span className="eyebrow">PETCARE WORKSPACE</span><h2>{editId?"Update":"Add"} {page==="Medical Records"?"Medical Record":page==="Appointments"?"Appointment":page==="Vaccinations"?"Vaccination":page.slice(0,-1)}</h2></div><button type="button" className="icon-btn" onClick={()=>setModal(false)}><X/></button></div>
      <div className="form-grid">{Object.entries(form).map(([key,val])=>{
        if (key === "custom_species" && form.species !== "Other") return null;
        return <label key={key} className={["address","treatment","reason"].includes(key)?"wide":""}><span>{key==="custom_species"?"Enter species name":key.replaceAll("_"," ")}</span>
        {key==="species"?<select value={val} onChange={e=>setForm(f=>({...f,species:e.target.value,custom_species:e.target.value==="Other"?f.custom_species:""}))}><option>Dog</option><option>Cat</option><option>Bird</option><option>Rabbit</option><option>Hamster</option><option>Snake</option><option>Other</option></select>:
        key==="custom_species"?<input required type="text" value={val??""} onChange={e=>setForm(f=>({...f,custom_species:e.target.value}))} placeholder="e.g. Turtle, Guinea Pig, Lizard"/>:
        key==="gender"?<select value={val} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}><option>Female</option><option>Male</option></select>:
        key==="status"?<select value={val} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}><option>Scheduled</option><option>Confirmed</option><option>In Progress</option><option>Completed</option><option>Cancelled</option><option>No Show</option></select>:
        ["owner_id","pet_id","doctor_id"].includes(key)?<select required value={val} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}><option value="">Select {key.replace("_id","")}</option>{(key==="owner_id"?all("Owners"):key==="pet_id"?all("Pets"):all("Doctors")).map(x=><option key={x[`${key.replace("_id","")}_id`]} value={x[`${key.replace("_id","")}_id`]}>{x.name}</option>)}</select>:
        <input required={["name","vaccine_name","appointment_date","record_date","vaccination_date"].includes(key)} type={key==="appointment_date"?"datetime-local":key.includes("date")?"date":key==="age"?"number":key==="email"?"email":"text"} value={val??""} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))} placeholder={`Enter ${key.replaceAll("_"," ")}`}/>}
      </label>})}</div><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancel</button><button className="primary" type="submit"><Plus size={16}/> Save record</button></div></form></div>}
    {accountModal && (
      <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setAccountModal(false); }}>
        <form className="modal" onSubmit={saveAccountSettings}>
          <div className="modal-head">
            <div><span className="eyebrow">YOUR ACCOUNT</span><h2>Account Settings</h2></div>
            <button type="button" className="icon-btn" onClick={() => setAccountModal(false)}><X/></button>
          </div>
          <div className="form-grid">
            <label><span>Full name</span><input required value={accountForm.full_name} onChange={e => setAccountForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Enter your full name"/></label>
            <label><span>Email address</span><input required type="email" value={accountForm.email} onChange={e => setAccountForm(f => ({ ...f, email: e.target.value }))} placeholder="Enter your email"/></label>
            <label><span>Role</span><input value={currentUser?.role || "Administrator"} disabled readOnly/></label>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={() => setAccountModal(false)}>Cancel</button>
            <button className="primary" type="submit" disabled={savingAccount}>{savingAccount ? "Saving..." : "Save Changes"}</button>
          </div>
        </form>
      </div>
    )}
    {passwordModal && (
      <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setPasswordModal(false); }}>
        <form className="modal" onSubmit={saveNewPassword}>
          <div className="modal-head">
            <div><span className="eyebrow">ACCOUNT SECURITY</span><h2>Change Password</h2></div>
            <button type="button" className="icon-btn" onClick={() => setPasswordModal(false)}><X/></button>
          </div>
          <div className="form-grid">
            <label className="wide"><span>Current password</span><input required type="password" autoComplete="current-password" value={passwordForm.current_password} onChange={e => setPasswordForm(f => ({ ...f, current_password: e.target.value }))} placeholder="Enter current password"/></label>
            <label className="wide"><span>New password (at least 8 characters)</span><input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.new_password} onChange={e => setPasswordForm(f => ({ ...f, new_password: e.target.value }))} placeholder="Enter new password"/></label>
            <label className="wide"><span>Confirm new password</span><input required minLength={8} type="password" autoComplete="new-password" value={passwordForm.confirm_password} onChange={e => setPasswordForm(f => ({ ...f, confirm_password: e.target.value }))} placeholder="Re-enter new password"/></label>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={() => setPasswordModal(false)}>Cancel</button>
            <button className="primary" type="submit" disabled={savingPassword}>{savingPassword ? "Updating..." : "Update Password"}</button>
          </div>
        </form>
      </div>
    )}
    {notice&&<div className="toast"><CheckCircle2 size={18}/>{notice}</div>}
  </div>;
}
function Dashboard({stats,data,setPage,loading}){
 const recent=(data.Appointments||[]).slice(0,4);
 return <><div className="welcome-card"><div><span className="welcome-pill"><Heart size={13}/> A HEALTHIER TOMORROW</span><h2>Big love for<br/><em>little paws.</em></h2><p>All your clinic essentials, in one happy place.</p><button onClick={()=>setPage("Appointments")}>View appointments <ChevronRight size={16}/></button></div><div className="pet-art"><div className="sun"/><div className="paw paw-one">🐾</div><div className="pet-emoji">🐶</div><div className="pet-caption">Happy pets, happy hearts</div><span className="flower">✿</span></div></div>
 <div className="section-heading"><div><h2>Your clinic at a glance</h2><p>A little snapshot of the good work you do.</p></div><span className="live"><i/> LIVE OVERVIEW</span></div>
 <div className="stats">{stats.map(([name,value,type],i)=><div className={`stat stat-${i}`} key={name}><div className="stat-top"><span>{name}</span><span className="stat-icon">{type==="paw"?<PawPrint/>:type==="users"?<Users/>:type==="doctor"?<Stethoscope/>:<CalendarDays/>}</span></div><strong>{loading?"—":value}</strong><small>From your clinic records</small></div>)}</div>
 <div className="lower-grid"><div className="panel"><div className="panel-head"><div><h3>Recent appointments</h3><p>Your clinic's latest visits</p></div><button onClick={()=>setPage("Appointments")}>View all <ChevronRight size={15}/></button></div>{recent.length?recent.map((a,i)=><div className="appointment-row" key={a.appointment_id||i}><div className="date-icon"><CalendarDays size={18}/></div><div className="appointment-info"><b>{a.pet_name||"Pet"} <span>with {a.doctor_name||"Doctor"}</span></b><small>{a.reason||"Clinic visit"} · {prettyDate(a.appointment_date)}</small></div><span className="status">{a.status||"Scheduled"}</span></div>):<div className="empty-inline">No appointments yet. Your next happy visit will show here.</div>}</div>
 <div className="panel quick"><div className="panel-head"><div><h3>Quick actions</h3><p>What would you like to do?</p></div></div>{[["Add a pet","Pets",PawPrint],["Book an appointment","Appointments",CalendarDays],["Add a medical record","Medical Records",Activity],["Record a vaccination","Vaccinations",Syringe]].map(([label,p,I])=><button className="quick-row" key={p} onClick={()=>setPage(p)}><span><I size={17}/></span>{label}<ChevronRight size={16}/></button>)}</div></div>
 </>;
}
function DataTable({page,rows,loading,onDelete,onEdit}){
 const columns=({
 Owners:["name","phone","email","address"],Pets:["name","species","breed","age","gender","owner_name"],Doctors:["name","specialization","phone","email"],
 Appointments:["pet_name","doctor_name","appointment_date","reason","status"],
 "Medical Records":["pet_name","doctor_name","diagnosis","treatment","record_date"],
 Vaccinations:["pet_name","vaccine_name","vaccination_date","next_due_date"]
 })[page]||[];
 const label=k=>k.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
 if(loading)return <div className="empty"><RefreshCw className="spin"/><b>Loading your clinic records...</b></div>;
 if(!rows.length)return <div className="empty"><div className="empty-paw"><PawPrint size={28}/></div><h3>No {page.toLowerCase()} found</h3><p>Your records will appear here once you add them.</p></div>;
 return <div className="table-wrap"><table><thead><tr>{columns.map(c=><th key={c}>{label(c)}</th>)}{page==="Pets"&&<th>Actions</th>}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.pet_id||r.owner_id||r.doctor_id||r.appointment_id||r.record_id||r.vaccine_id||i}>{columns.map(c=><td key={c}>{c==="appointment_date" && r[c] ? new Date(String(r[c]).replace(" ","T")).toLocaleString([], {dateStyle:"medium",timeStyle:"short"}) : c.includes("date")?prettyDate(r[c]):c==="status"?<span className="status">{r[c]}</span>:r[c]??"—"}</td>)}{page==="Pets"&&<td><button className="table-action" onClick={()=>onEdit(r)} title="Edit"><Edit3 size={15}/></button><button className="table-action danger" onClick={()=>onDelete(r.pet_id)} title="Delete"><Trash2 size={15}/></button></td>}</tr>)}</tbody></table></div>;
}
createRoot(document.getElementById("root")).render(<App/>);