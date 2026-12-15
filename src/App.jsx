import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, ExternalLink, FilePlus2, Link2, LoaderCircle, LogOut, Plus, QrCode, Trash2, X } from "lucide-react";
import RayBurst from "./components/RayBurst.jsx";
import GroupCard from "./components/GroupCard.jsx";
import { groups as starterGroups, page } from "./data/groups.js";
import { busRoutes } from "./data/busRoutes.js";
import logo from "./assets/ymr-logo.png";
import busLogo from "./assets/ymr-logo-dark-text.png";
import { supabase, supabaseConfigured, toForm, toLink, toQr, toResponse } from "./lib/supabase.js";
import "./App.css";

const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const normalizeUrl = (value) => {
  const input = value.trim();
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  const parsed = new URL(candidate);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Enter a web address that starts with a domain name, http://, or https://.");
  return parsed.toString();
};
const qrImage = (value, size = 280) => `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(value)}`;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const blankData = { links: [], forms: [], submissions: [], qrCodes: [] };
async function fetchClickTotals() {
  return supabase.rpc("link_click_totals");
}

const departmentsPage = { kicker: "YMR GLOBAL · DEPARTMENTS", title: "VOLUNTEER", subtitle: "Join a department to serve.", footerNote: "One community, many ways to serve.", footerContact: page.footerContact };
const campusesPage = { kicker: "YMR GLOBAL · CAMPUSES", title: "Find your campus", subtitle: "Join your campus group and connect with the YMR community.", footerNote: "Can’t find your campus?", footerContact: page.footerContact };
function PublicPage({ links, kind = "main" }) {
  const content = kind === "departments" ? departmentsPage : kind === "campuses" ? campusesPage : page;
  useEffect(() => { document.title = `${content.title} — Join YMR`; }, [content.title]);
  const trackedLinks = links.map((link) => ({ ...link, destination: link.link, link: link.id.startsWith("starter-") ? link.link : `${window.location.origin}/l/${link.id}` })).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
  return <div className="page"><RayBurst /><header className="hero"><img src={logo} alt="YMR Global" className="hero__logo" /><p className="hero__kicker">{content.kicker}</p><h1 className="hero__title">{content.title}</h1><p className="hero__subtitle">{content.subtitle}</p></header><main className={`groups${kind === "campuses" ? " groups--campuses" : ""}`}>{trackedLinks.map((group, i) => <GroupCard key={group.id} group={group} index={i} />)}{!links.length && <p className="empty-state">{kind === "departments" ? "Department links will appear here soon." : kind === "campuses" ? "Campus links will appear here soon." : "Group links will appear here."}</p>}</main><footer className="footer"><div className="footer__rule" /><p className="footer__note">{content.footerNote}</p><a href={`mailto:${content.footerContact}`} className="footer__contact">{content.footerContact}</a></footer></div>;
}

function BusGroupsPage() {
  const [selected, setSelected] = useState(busRoutes[0]);
  const [query, setQuery] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const matches = busRoutes.filter((route) => `${route.name} ${route.state}`.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => { document.title = "YMR Global — Bus Groups"; }, []);
  return <main className="bus-page">
    <div className="bus-orbit bus-orbit--one" /><div className="bus-orbit bus-orbit--two" />
    <header className="bus-hero"><a className="bus-brand" href="/"><img src={busLogo} alt="YMR Global" /></a><p className="bus-eyebrow">YMR 2026 <span aria-hidden="true">·</span> BUS ROUTES</p><h1>Find your <span>route.</span></h1><p>Select route to see bus coordinator, pickup details, and WhatsApp group.</p><div className="bus-route-count">{String(busRoutes.length).padStart(2, "0")} <span>ROUTES AVAILABLE</span></div></header>
    <section className="bus-layout" aria-label="Bus routes and details">
      <nav className="bus-route-list" aria-label="Choose a bus route"><label className="bus-search"><span className="bus-search-label">Search</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type city name" aria-label="Type city name" autoComplete="off" /><kbd aria-hidden="true">⌕</kbd></label>{matches.length ? matches.map((route) => { const index = busRoutes.indexOf(route); return <button key={route.id} className="bus-route" onClick={() => { setSelected(route); setDetailsOpen(true); }} aria-label={`View ${route.name} route details`}><span className="bus-route-index">{String(index + 1).padStart(2, "0")}</span><span><strong>{route.name}</strong><small>{route.state.toLocaleUpperCase()}</small></span></button>; }) : <p className="bus-no-results">No routes match “{query}”. Try a city or state name.</p>}</nav>
    </section><footer className="bus-footer">YMR GLOBAL <span>·</span> TRAVEL TOGETHER</footer>
    {detailsOpen && <div className="bus-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailsOpen(false); }}><section className="bus-dialog" role="dialog" aria-modal="true" aria-labelledby="bus-dialog-title"><button className="bus-dialog-close" onClick={() => setDetailsOpen(false)} aria-label="Close route details">Back to routes <span aria-hidden="true">×</span></button><div className="bus-detail-top"><span className="bus-detail-label">ROUTE DETAILS</span><span className="bus-live"><i /> ROUTE INFO</span></div><p className="bus-detail-state">{selected.state}</p><h2 id="bus-dialog-title">{selected.name}</h2><div className="bus-coordinator"><span className="bus-detail-label">BUS COORDINATOR</span>{selected.coordinators.length ? <div className="bus-people-grid">{selected.coordinators.map((person) => { const name = person.name.trim().split(/\s+/)[0]; const phone = person.phone.trim().replace(/\s+/g, "").replace(/^\+234/, "0"); return <div className="bus-person" key={`${person.name}-${person.phone}`}><strong>{name}</strong><a href={`tel:${phone}`}>{phone}</a></div>; })}</div> : <p className="bus-no-data">Coordinator details will be shared soon.</p>}</div>{selected.pickups?.length > 0 && <div className="bus-pickups"><span className="bus-detail-label">PICKUP POINT{selected.pickups.length > 1 ? "S" : ""}</span><ul>{selected.pickups.map((point) => <li key={point}>{point}</li>)}</ul></div>}{selected.groups?.length > 0 && <div className="bus-groups"><span className="bus-detail-label">JOIN {selected.name.toUpperCase()} WHATSAPP GROUP</span><div className="bus-group-links">{selected.groups.map((group, index) => <a className="bus-join" key={group.label} href={group.url} target="_blank" rel="noopener noreferrer">Join Group{selected.groups.length > 1 ? ` ${index + 1}` : ""}</a>)}</div></div>}</section></div>}
  </main>;
}

function SharedForm({ form }) {
  const [state, setState] = useState("ready");
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault(); setState("saving"); setError("");
    try {
      const formElement = event.currentTarget;
      const data = new FormData(formElement);
      const answers = {};
      for (const field of form.fields) {
        if (field.required && field.type === "checkbox" && !data.getAll(field.id).length) throw new Error(`Choose at least one option for “${field.label}”.`);
        const value = data.getAll(field.id);
        if (field.type === "file") {
          const file = value[0];
          if (field.required && (!file || !file.size)) throw new Error(`Upload a file for “${field.label}”.`);
          if (!file || !file.size) continue;
          if (file.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is larger than the 5 MB limit.`);
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const path = `responses/${form.id}/${makeId()}-${safeName}`;
          const { error: uploadError } = await supabase.storage.from("form-response-files").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
          if (uploadError) throw uploadError;
          answers[field.id] = { type: "file", path, name: file.name };
        } else if (field.type === "checkbox") answers[field.id] = value;
        else answers[field.id] = value[0] || "";
      }
      const { error: saveError } = await supabase.from("form_responses").insert({ form_id: form.id, answers });
      if (saveError) throw saveError;
      setState("done");
    } catch (saveError) { setError(saveError.message || "Unable to submit. Check your connection and try again."); setState("ready"); }
  };
  const choices = (field) => (field.options || "").split(",").map((option) => option.trim()).filter(Boolean);
  const renderField = (field) => {
    const common = { id: field.id, name: field.id, required: field.required && !["checkbox", "file"].includes(field.type) };
    if (["radio", "checkbox"].includes(field.type)) return <fieldset className="choice-field" key={field.id}><legend>{field.label}{field.required && <b> *</b>}</legend>{choices(field).map((choice, index) => <label className="choice-option" key={`${field.id}-${choice}`}><input type={field.type} name={field.id} value={choice} required={field.type === "radio" && field.required && index === 0} />{choice}</label>)}</fieldset>;
    return <label className="field" key={field.id}><span>{field.label}{field.required && <b> *</b>}</span>{field.type === "textarea" ? <textarea {...common} rows="4" /> : field.type === "select" ? <select {...common} defaultValue=""><option value="" disabled>Select an option</option>{choices(field).map((option) => <option key={option}>{option}</option>)}</select> : <><input {...common} type={field.type || "text"} accept={field.type === "file" ? "*/*" : undefined} />{field.type === "file" && <small>Maximum file size: 5 MB</small>}</>}</label>;
  };
  return <div className="page page--standalone"><RayBurst /><main className="share-form">{form.headerImage && <img src={form.headerImage} alt="" className="form-header-image" />}<img src={logo} alt="YMR Global" className="hero__logo" /><p className="eyebrow">YMR GLOBAL · FORM</p><h1>{form.title}</h1>{form.description && <p className="share-form__intro">{form.description}</p>}{state === "done" ? <div className="success-panel"><Check size={20} /><div><strong>Response submitted</strong><p>{form.successMessage}</p></div></div> : <form className="form-stack" onSubmit={submit}>{form.fields.map(renderField)}{error && <p role="alert" className="form-error">{error}</p>}<button className="button button--primary" type="submit" disabled={state === "saving"}>{state === "saving" ? <><LoaderCircle size={16} /> Sending…</> : <>Submit response <ArrowUpRight size={16} /></>}</button></form>}</main></div>;
}

function AdminLogin({ onSignedIn }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) { setError("Unable to sign in. Check your email and password."); setBusy(false); return; }
    const { data: admin } = await supabase.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (!admin) { await supabase.auth.signOut(); setError("This account is not an administrator. Ask a project owner to grant access."); setBusy(false); return; }
    onSignedIn(data.session);
  };
  return <main className="login-wrap"><form className="login-card" onSubmit={submit}><img src={logo} alt="YMR Global" /><p className="eyebrow">ADMIN ACCESS</p><h1>Sign in</h1><p>Use your YMR Link Hub administrator account.</p><label className="field"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>{error && <p role="alert" className="form-error">{error}</p>}<button className="button button--primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form></main>;
}

function AdminWorkspace() {
  const [session, setSession] = useState(null); const [data, setData] = useState(blankData); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const loadData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true); setError("");
    const [linksRes, formsRes, responsesRes, qrRes, clickTotalsRes] = await Promise.all([
      supabase.from("links").select("*").order("position"),
      supabase.from("forms").select("*").order("created_at", { ascending: false }),
      supabase.from("form_responses").select("*").order("submitted_at", { ascending: false }),
      supabase.from("qr_codes").select("*").order("created_at", { ascending: false }),
      fetchClickTotals(),
    ]);
    const clickTotals = clickTotalsRes.data || [];
    const queryError = linksRes.error || formsRes.error || responsesRes.error || qrRes.error;
    if (queryError) { setError(`Unable to load Supabase data: ${queryError.message}`); if (!silent) setLoading(false); return false; }
    if (clickTotalsRes.error) setError(`Click totals are unavailable: ${clickTotalsRes.error.message}`);
    const clickCounts = {};
    for (const row of clickTotals) clickCounts[row.link_id] = (clickCounts[row.link_id] || 0) + Number(row.click_count || 0);
    setData({ links: (linksRes.data || []).map((row) => ({ ...toLink(row), clicks: clickCounts[row.id] || 0 })), forms: (formsRes.data || []).map(toForm), submissions: (responsesRes.data || []).map(toResponse), qrCodes: (qrRes.data || []).map(toQr) }); if (!silent) setLoading(false); return true;
  };
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(({ data: result }) => { if (live) { setSession(result.session); setLoading(false); } });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, value) => { if (live) { setSession(value); if (!value) setData(blankData); } });
    return () => { live = false; listener.subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (session) loadData(); }, [session?.user?.id]);
  const saveData = async (next, previous) => {
    setError("");
    const linkRows = next.links.map((link, position) => ({ id: link.id, name: link.name, description: link.desc || "", destination_url: link.link, members_label: link.isOpen === false ? "Closed Group" : "Open to all", is_open: link.isOpen !== false, page_key: link.pageKey || "main", position, is_active: true }));
    const formRows = next.forms.map((form) => ({ id: form.id, slug: form.slug, title: form.title, description: form.description || "", fields: form.fields, header_image: form.headerImage || null, success_message: form.successMessage || "Your response has been received.", is_published: true }));
    const jobs = [];
    if (linkRows.length) jobs.push(supabase.from("links").upsert(linkRows));
    if (formRows.length) jobs.push(supabase.from("forms").upsert(formRows));
    const removedLinks = previous.links.filter((item) => !next.links.some((candidate) => candidate.id === item.id)).map((item) => item.id);
    const removedForms = previous.forms.filter((item) => !next.forms.some((candidate) => candidate.id === item.id)).map((item) => item.id);
    if (removedLinks.length) jobs.push(supabase.from("links").delete().in("id", removedLinks));
    if (removedForms.length) jobs.push(supabase.from("forms").delete().in("id", removedForms));
    const results = await Promise.all(jobs); const failure = results.find((result) => result.error);
    if (failure) { const message = `Unable to save changes: ${failure.error.message}`; await loadData({ silent: true }); setError(message); return false; }
    await loadData({ silent: true });
    return true;
  };
  if (!supabaseConfigured) return <main className="login-wrap"><section className="login-card"><h1>Supabase is not configured</h1><p>Add the Supabase URL and publishable key to your Vercel environment variables and redeploy.</p></section></main>;
  if (loading && !session) return <main className="login-wrap"><LoaderCircle className="loading-spin" /></main>;
  if (!session) return <AdminLogin onSignedIn={setSession} />;
  if (loading) return <main className="login-wrap"><LoaderCircle className="loading-spin" /></main>;
  return <AdminPage data={data} saveData={saveData} refreshData={loadData} error={error} onSignOut={() => supabase.auth.signOut()} />;
}

function AdminPage({ data, saveData, refreshData, error: backendError, onSignOut }) {
  const [tab, setTab] = useState("links"); const [linkPage, setLinkPage] = useState("main"); const [editing, setEditing] = useState(null); const [viewingForm, setViewingForm] = useState(null); const [qrValue, setQrValue] = useState(""); const [qrName, setQrName] = useState(""); const [copied, setCopied] = useState(false); const [busy, setBusy] = useState(false); const [qrSaved, setQrSaved] = useState(false); const [pageError, setError] = useState("");
  const visibleLinks = data.links.filter((link) => (link.pageKey || "main") === linkPage).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
  const saveLink = async (event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); const item = { ...values, id: editing?.id || makeId(), isOpen: values.isOpen === "true", pageKey: editing?.pageKey || linkPage }; if (await saveData({ ...data, links: editing?.id ? data.links.map((link) => link.id === editing.id ? item : link) : [...data.links, item] }, data)) setEditing(null); };
  const newForm = () => setEditing({ id: makeId(), title: "New form", slug: "new-form", description: "", headerImage: "", successMessage: "Your response has been received.", fields: [{ id: makeId(), label: "Full name", type: "text", required: true }, { id: makeId(), label: "Email address", type: "email", required: true }] });
  const saveForm = async (form) => { if (!form.title.trim() || !form.slug.trim() || !form.fields.length) { window.alert("Add a form title, URL name, and at least one question."); return; } if (await saveData({ ...data, forms: data.forms.some((item) => item.id === form.id) ? data.forms.map((item) => item.id === form.id ? form : item) : [...data.forms, form] }, data)) setEditing(null); };
  const uploadHeader = async (file) => {
    if (file.size > MAX_UPLOAD_BYTES) throw new Error("Header images must be 5 MB or smaller.");
    if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
    const path = `headers/${editing.id}/${makeId()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from("form-header-images").upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;
    const { data: imageData } = supabase.storage.from("form-header-images").getPublicUrl(path);
    setEditing((current) => ({ ...current, headerImage: imageData.publicUrl }));
  };
  const formUrl = (form) => `${window.location.origin}/f/${form.slug}`;
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { setError("Unable to copy. Select and copy the link manually."); } };
  const deleteLink = (id) => saveData({ ...data, links: data.links.filter((link) => link.id !== id) }, data);
  const deleteForm = (id) => saveData({ ...data, forms: data.forms.filter((form) => form.id !== id) }, data);
  const createQr = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setQrSaved(false);
    try {
      const destination = normalizeUrl(qrValue);
      const controller = new AbortController();
      const insert = supabase.from("qr_codes").insert({ name: qrName.trim() || "Custom QR code", destination_url: destination }).select("id, slug").single().abortSignal(controller.signal);
      let timer;
      const request = Promise.race([
        insert,
        new Promise((_, reject) => { timer = window.setTimeout(() => { controller.abort(); reject(new Error("QR_SAVE_TIMEOUT")); }, 12000); }),
      ]);
      const { data: saved, error: saveError } = await request.finally(() => window.clearTimeout(timer));
      if (saveError) throw saveError;
      if (!saved?.id || !saved?.slug) throw new Error("Supabase did not confirm that it saved the QR code. Check the QR table permissions and schema.");
      setQrValue(""); setQrName(""); setQrSaved(true);
      void refreshData({ silent: true });
    } catch (requestError) {
      setError(requestError.message === "QR_SAVE_TIMEOUT"
        ? "Supabase took too long to respond. Check the connection and try again."
        : `Unable to create QR code: ${[requestError.message, requestError.details, requestError.hint, requestError.code].filter(Boolean).join(" · ") || "Check your connection and database permissions."}`);
    } finally { setBusy(false); }
  };
  const deleteQr = async (id) => { const { error: deleteError } = await supabase.from("qr_codes").delete().eq("id", id); if (deleteError) setError(`Unable to delete QR code: ${deleteError.message}`); else refreshData(); };
  const trackedQrUrl = (qr) => `${window.location.origin}/r/${qr.slug}`;
  useEffect(() => { document.title = "Admin — YMR Link Hub"; }, []);
  return <div className="admin-shell"><header className="admin-header"><a href="/" className="admin-brand"><img src={logo} alt="" /><span>YMR <small>LINK HUB</small></span></a><div className="header-actions"><a href="/" className="button button--quiet"><ExternalLink size={15} /> View site</a><button className="button button--quiet" onClick={onSignOut}><LogOut size={15} /> Sign out</button></div></header><main className="admin-main"><div className="admin-heading"><div><p className="eyebrow">CONTROL ROOM</p><h1>Manage your links</h1><p>Keep your community connected.</p></div><span className="admin-status"><i /> Connected to Supabase</span></div>{(pageError || backendError) && <div className="backend-error" role="alert">{pageError || backendError}</div>}<nav className="admin-tabs">{[["links", Link2, "Links"], ["forms", FilePlus2, "Forms"], ["qr", QrCode, "QR codes"]].map(([id, Icon, label]) => <button key={id} className={tab === id ? "is-active" : ""} onClick={() => { setTab(id); setEditing(null); setViewingForm(null); }}><Icon size={16} />{label}</button>)}</nav>
  {tab === "links" && <section className="admin-panel"><div className="panel-heading"><div><h2>{linkPage === "departments" ? "Department links" : linkPage === "campuses" ? "Campus links" : "Group links"}</h2><p>{linkPage === "departments" ? "These links appear at /departments." : linkPage === "campuses" ? "These links appear at /campuses." : "Public links and their tracked clicks."}</p></div><button className="button button--primary" onClick={() => setEditing({ name: "", desc: "", link: "", isOpen: true, pageKey: linkPage })}><Plus size={16} /> Add link</button></div><div className="link-page-switch" aria-label="Choose which landing page’s links to manage"><button className={linkPage === "main" ? "is-active" : ""} onClick={() => { setLinkPage("main"); setEditing(null); }}>Main links <span>{data.links.filter((link) => (link.pageKey || "main") === "main").length}</span></button><button className={linkPage === "departments" ? "is-active" : ""} onClick={() => { setLinkPage("departments"); setEditing(null); }}>Departments <span>{data.links.filter((link) => link.pageKey === "departments").length}</span></button><button className={linkPage === "campuses" ? "is-active" : ""} onClick={() => { setLinkPage("campuses"); setEditing(null); }}>Campuses <span>{data.links.filter((link) => link.pageKey === "campuses").length}</span></button></div>{editing && !editing.fields && <form className="editor-card" onSubmit={saveLink}><div className="editor-title"><strong>{editing.id ? "Edit link" : "Add a group link"}</strong><button type="button" className="icon-button" onClick={() => setEditing(null)}><X size={16} /></button></div><div className="form-grid"><label className="field"><span>Link name</span><input name="name" defaultValue={editing.name} required /></label><label className="field"><span>Destination URL</span><input name="link" type="url" defaultValue={editing.link} required placeholder="https://…" /></label><label className="field"><span>Description</span><input name="desc" defaultValue={editing.desc} /></label><label className="field"><span>Group access</span><select name="isOpen" defaultValue={editing.isOpen === false ? "false" : "true"}><option value="true">Open to all</option><option value="false">Closed Group</option></select></label></div><button className="button button--primary">Save link</button></form>}{visibleLinks.length ? <div className="managed-list">{visibleLinks.map((link) => <div className="managed-row" key={link.id}><div className="managed-icon"><Link2 size={17} /></div><div className="managed-copy"><strong>{link.name}</strong><span>{link.isOpen === false ? "Closed Group" : "Open to all"} · {link.link}</span></div><span className="metric-pill">{link.clicks} clicks</span><button className="icon-button" onClick={() => setEditing(link)}>Edit</button><button className="icon-button icon-button--danger" onClick={() => deleteLink(link.id)} aria-label={`Delete ${link.name}`}><Trash2 size={16} /></button></div>)}</div> : <div className="empty-admin">No links in this landing page yet. Add one above.</div>}</section>}
  {tab === "forms" && <section className="admin-panel"><div className="panel-heading"><div><h2>Custom forms</h2><p>Manage forms and review submissions.</p></div><button className="button button--primary" onClick={newForm}><Plus size={16} /> Create form</button></div>{editing?.fields && <FormEditor form={editing} onChange={setEditing} onSave={() => saveForm(editing)} onClose={() => setEditing(null)} onUploadHeader={uploadHeader} />}{viewingForm && <FormDetail form={viewingForm} data={data} onClose={() => setViewingForm(null)} />}{data.forms.length ? <div className="managed-list">{data.forms.map((form) => { const responses = data.submissions.filter((item) => item.formId === form.id); return <div className="managed-row" key={form.id}><div className="managed-icon managed-icon--form"><FilePlus2 size={17} /></div><div className="managed-copy"><strong>{form.title}</strong><span>{responses.length} responses · {form.fields.length} questions · /f/{form.slug}</span></div><button className="icon-button" onClick={() => setViewingForm(form)}>View responses</button><button className="icon-button" onClick={() => setEditing(form)}>Edit</button><button className="icon-button" onClick={() => copy(formUrl(form))}>{copied ? <Check size={16} /> : <Copy size={16} />}<span>{copied ? "Copied" : "Copy link"}</span></button><button className="icon-button icon-button--danger" onClick={() => deleteForm(form.id)} aria-label={`Delete ${form.title}`}><Trash2 size={16} /></button></div>; })}</div> : !editing && <div className="empty-admin">No forms yet. Create one to start collecting responses.</div>}</section>}
  {tab === "qr" && <section className="admin-panel"><div className="panel-heading"><div><h2>QR code maker</h2><p>Each code has a tracked redirect and scan count.</p></div></div>{qrSaved && <div className="backend-success" role="status">QR code saved. You can download it from the list below.</div>}<form className="editor-card qr-form" onSubmit={createQr}><div className="form-grid"><label className="field"><span>QR code name</span><input value={qrName} onChange={(e) => setQrName(e.target.value)} placeholder="e.g. Registration flyer" /></label><label className="field"><span>Destination URL</span><input type="text" inputMode="url" autoCapitalize="none" spellCheck="false" value={qrValue} onChange={(e) => setQrValue(e.target.value)} required placeholder="example.com or https://example.com" /></label></div><p className="url-hint">If you omit https://, we’ll add it for you.</p><button className="button button--primary" disabled={busy}>{busy ? "Creating…" : <><Plus size={16} /> Create tracked QR</>}</button></form>{data.qrCodes.length ? <div className="managed-list">{data.qrCodes.map((qr) => <div className="managed-row" key={qr.id}><div className="managed-icon managed-icon--form"><QrCode size={17} /></div><div className="managed-copy"><strong>{qr.name}</strong><span>{qr.destination}</span></div><span className="metric-pill">{qr.scans} scans</span><a className="icon-button" href={qrImage(trackedQrUrl(qr), 800)} download={`${slugify(qr.name)}.png`} target="_blank" rel="noreferrer"><Download size={16} /> Download</a><button className="icon-button icon-button--danger" onClick={() => deleteQr(qr.id)} aria-label={`Delete ${qr.name}`}><Trash2 size={16} /></button></div>)}</div> : <div className="empty-admin">Your tracked QR codes will appear here.</div>}<div className="notice"><strong>Tracking</strong><span>QR codes redirect through YMR before opening the destination. Each redirect increments the scan count.</span></div></section>}
  <footer className="admin-footer">{data.submissions.length} form responses · {data.qrCodes.reduce((total, item) => total + item.scans, 0)} tracked QR scans</footer></main></div>;
}

function FormEditor({ form, onChange, onSave, onClose, onUploadHeader }) {
  const change = (key, value) => onChange({ ...form, [key]: value });
  const updateField = (id, key, value) => change("fields", form.fields.map((field) => field.id === id ? { ...field, [key]: value } : field));
  const [uploading, setUploading] = useState(false); const [uploadError, setUploadError] = useState("");
  const upload = async (event) => { const file = event.target.files?.[0]; if (!file) return; setUploading(true); setUploadError(""); try { await onUploadHeader(file); } catch (error) { setUploadError(error.message || "Unable to upload this image."); } finally { setUploading(false); event.target.value = ""; } };
  const choiceTypes = ["select", "radio", "checkbox"];
  return <div className="editor-card form-editor"><div className="editor-title"><div><strong>Build your form</strong><span>Give it a title, then add the fields you need.</span></div><button type="button" className="icon-button" onClick={onClose}><X size={16} /></button></div><div className="form-grid"><label className="field"><span>Form title</span><input value={form.title} onChange={(e) => { const title = e.target.value; onChange({ ...form, title, slug: slugify(title) }); }} /></label><label className="field"><span>Form URL slug</span><input value={form.slug} onChange={(e) => change("slug", slugify(e.target.value))} /></label><label className="field field--wide"><span>Intro text</span><textarea rows="2" value={form.description} onChange={(e) => change("description", e.target.value)} /></label><label className="field field--wide"><span>Submission message</span><textarea rows="2" value={form.successMessage || ""} onChange={(e) => change("successMessage", e.target.value)} placeholder="Your response has been received." /></label><label className="field field--wide"><span>Custom header image (max 5 MB)</span><input type="file" accept="image/*" onChange={upload} disabled={uploading} />{uploading && <small>Uploading image…</small>}{uploadError && <small className="form-error">{uploadError}</small>}{form.headerImage && <><img src={form.headerImage} className="header-image-preview" alt="Form header preview" /><button type="button" className="icon-button" onClick={() => change("headerImage", "")}>Remove image</button></>}</label></div><div className="field-list">{form.fields.map((field) => <div className="field-builder" key={field.id}><input aria-label="Field label" value={field.label} onChange={(e) => updateField(field.id, "label", e.target.value)} /><select aria-label="Field type" value={field.type} onChange={(e) => updateField(field.id, "type", e.target.value)}><option value="text">Short answer</option><option value="email">Email</option><option value="tel">Phone</option><option value="textarea">Long answer</option><option value="select">Dropdown</option><option value="radio">Radio buttons</option><option value="checkbox">Checkboxes</option><option value="date">Date</option><option value="time">Time</option><option value="datetime-local">Date and time</option><option value="file">File upload</option></select><label className="required-toggle"><input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, "required", e.target.checked)} /> Required</label><button type="button" className="icon-button icon-button--danger" onClick={() => change("fields", form.fields.filter((item) => item.id !== field.id))} aria-label="Remove field"><Trash2 size={15} /></button>{choiceTypes.includes(field.type) && <input className="field-options" value={field.options || ""} onChange={(e) => updateField(field.id, "options", e.target.value)} placeholder="Options separated by commas" />}</div>)}</div><button type="button" className="button button--quiet add-field" onClick={() => change("fields", [...form.fields, { id: makeId(), label: "New question", type: "text", required: false }])}><Plus size={15} /> Add a field</button><div className="editor-actions"><button className="button button--quiet" onClick={onClose}>Cancel</button><button className="button button--primary" onClick={onSave}>Save form</button></div></div>;
}

function FormDetail({ form, data, onClose }) {
  const responses = data.submissions.filter((row) => row.formId === form.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [fileUrls, setFileUrls] = useState({});
  useEffect(() => { let active = true; const paths = [...new Set(responses.flatMap((row) => Object.values(row.values).filter((value) => value?.type === "file").map((value) => value.path)))]; if (!paths.length) return; supabase.storage.from("form-response-files").createSignedUrls(paths, 3600).then(({ data: signed, error }) => { if (active && !error) setFileUrls(Object.fromEntries((signed || []).map((item) => [item.path, item.signedUrl]))); }); return () => { active = false; }; }, [form.id, data.submissions]);
  const answerValue = (row, field) => { const value = row.values[field.id] ?? row.values[field.label]; if (value?.type === "file") return fileUrls[value.path] ? <a href={fileUrls[value.path]} target="_blank" rel="noreferrer">{value.name || "Download file"}</a> : (value.name || "File uploaded"); return Array.isArray(value) ? value.join(", ") : value || "—"; };
  const exportCsv = () => { const columns = ["Submitted at", ...form.fields.map((field) => field.label)]; const rows = responses.map((row) => [new Date(row.createdAt).toLocaleString(), ...form.fields.map((field) => { const value = row.values[field.id] ?? row.values[field.label]; return value?.type === "file" ? (fileUrls[value.path] || value.name || value.path) : Array.isArray(value) ? value.join(", ") : value || ""; })]); const csv = [columns, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n"); const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${slugify(form.title)}-responses.csv`; anchor.click(); URL.revokeObjectURL(url); };
  const activeDays = new Set(responses.map((row) => new Date(row.createdAt).toDateString())).size;
  return <section className="response-detail"><div className="panel-heading"><div><h3>{form.title} responses</h3><p>{responses.length} submissions · {activeDays} active days</p></div><div className="response-actions"><button className="button button--quiet" disabled={!responses.length} onClick={exportCsv}><Download size={15} /> Download CSV</button><button className="icon-button" onClick={onClose} aria-label="Close response viewer"><X size={17} /></button></div></div>{responses.length ? <div className="response-table-wrap"><table className="response-table"><thead><tr><th>Submitted</th>{form.fields.map((field) => <th key={field.id}>{field.label}</th>)}</tr></thead><tbody>{responses.map((row) => <tr key={row.id}><td>{new Date(row.createdAt).toLocaleString()}</td>{form.fields.map((field) => <td key={field.id}>{answerValue(row, field)}</td>)}</tr>)}</tbody></table></div> : <div className="empty-admin">No responses yet. Share this form to collect responses.</div>}</section>;
}

function Redirect({ kind, value }) {
  const [message, setMessage] = useState("Redirecting…");
  useEffect(() => { let active = true; const fn = kind === "qr" ? "track_qr_scan" : "track_link_click"; const args = kind === "qr" ? { code_slug: value } : { link_uuid: value }; supabase.rpc(fn, args).then(({ data, error }) => { if (!active) return; if (error || !data) setMessage("This tracked link is unavailable."); else window.location.replace(data); }); return () => { active = false; }; }, [kind, value]);
  return <main className="login-wrap"><p>{message}</p></main>;
}

export default function App() {
  const [route, setRoute] = useState({ pathname: window.location.pathname, search: window.location.search });
  const [links, setLinks] = useState(starterGroups.map((link, i) => ({ ...link, isOpen: !/^closed/i.test(link.members || ""), id: `starter-${i}` })));
  const [form, setForm] = useState(null); const [loading, setLoading] = useState(true); const [formLoading, setFormLoading] = useState(true);
  useEffect(() => { const update = () => setRoute({ pathname: window.location.pathname, search: window.location.search }); window.addEventListener("popstate", update); return () => window.removeEventListener("popstate", update); }, []);
  useEffect(() => { let active = true; if (!supabaseConfigured) { setLoading(false); return; } supabase.from("links").select("*").eq("is_active", true).order("position").then(({ data, error }) => { if (!active) return; if (!error && data) setLinks(data.map(toLink)); setLoading(false); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!route.pathname.startsWith("/form/") && !route.pathname.startsWith("/f/")) return;
    let active = true;
    const slug = decodeURIComponent(route.pathname.split("/").filter(Boolean)[1] || "");
    const loadForm = async (initial = false) => {
      if (initial) { setFormLoading(true); setForm(null); }
      if (!supabase) { setForm(null); setFormLoading(false); return; }
      const { data, error } = await supabase.from("forms").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
      if (active) { setForm(error ? null : data ? toForm(data) : null); setFormLoading(false); }
    };
    void loadForm(true);
    const refreshOnReturn = () => { if (document.visibilityState === "visible") void loadForm(); };
    document.addEventListener("visibilitychange", refreshOnReturn);
    return () => { active = false; document.removeEventListener("visibilitychange", refreshOnReturn); };
  }, [route.pathname]);
  if (route.pathname === "/admin" || route.pathname === "/admin/") return <AdminWorkspace />;
  if (route.pathname === "/bus-groups" || route.pathname === "/bus-groups/") return <BusGroupsPage />;
  if (route.pathname.startsWith("/r/")) return <Redirect kind="qr" value={decodeURIComponent(route.pathname.split("/").filter(Boolean)[1] || "")} />;
  if (route.pathname.startsWith("/l/")) return <Redirect kind="link" value={decodeURIComponent(route.pathname.split("/").filter(Boolean)[1] || "")} />;
  if (route.pathname.startsWith("/form/") || route.pathname.startsWith("/f/")) return formLoading || !form ? <main className="share-form"><h1>{formLoading ? "Loading form…" : "Form not found"}</h1><p>{!formLoading && "Check the form link or ask the administrator for a new one."}</p></main> : <SharedForm form={form} />;
  if (route.pathname === "/departments" || route.pathname === "/departments/") return <PublicPage links={links.filter((link) => link.pageKey === "departments")} kind="departments" />;
  if (route.pathname === "/campuses" || route.pathname === "/campuses/") return <PublicPage links={links.filter((link) => link.pageKey === "campuses")} kind="campuses" />;
  return <PublicPage links={links.filter((link) => (link.pageKey || "main") === "main")} />;
}
