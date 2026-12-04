import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketingPhoto } from "@/components/public-content";
import type { SiteSettings, StudioImage } from "@/lib/cms-model";
import { cms, date, message, useStudioData, type Activity, type OpenView } from "./api";

export function PanelTitle({ title, note, action }: { title: string; note: string; action?: ReactNode }) {
  return <header className="studio-page-heading"><div><h1>{title}</h1><p>{note}</p></div>{action}</header>;
}
export function ResultState({ pending, error }: { pending: boolean; error?: string | undefined }) {
  return <>{pending && <p role="status" className="studio-muted">Loading…</p>}{error && <p role="alert" className="studio-error">{error}</p>}</>;
}
function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export function Media() {
  const data = useStudioData<StudioImage[]>("media");
  const [queue, setQueue] = useState<{ file: File; alt: string; state?: "saved" | undefined; error?: string | undefined }[]>([]);
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    for (const [index, row] of queue.entries()) {
      if (row.state === "saved") continue;
      try {
        if (row.file.size > 6_291_456) throw new Error("This image exceeds 6 MB.");
        await cms("media", "POST", { alt: row.alt, base64: await readImage(row.file) });
        setQueue((prev) => prev.map((item, i) => index === i ? { ...item, state: "saved", error: undefined } : item));
      } catch (error) {
        setQueue((prev) => prev.map((item, i) => index === i ? { ...item, error: message(error) } : item));
      }
    }
    setSending(false);
    data.refresh();
  }
  const filtered = data.data?.filter((item) => `${item.alt} ${item.image}`.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
  return <>
    <PanelTitle title="Media library" note="Upload photos, write alt text and reuse them in public pages." />
    <form onSubmit={upload} className="studio-panel studio-form">
      <label>Select images<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={sending}
        onChange={(event) => setQueue(Array.from(event.target.files ?? []).slice(0, 12).map((file) => ({ file, alt: "" })))} /></label>
      <p className="studio-muted">Up to 12 files per batch, 6 MB each. Uploads are converted to WebP and sized for public pages.</p>
      {queue.map((item, index) => <label key={index}>{item.file.name} · Alt text
        <input required maxLength={200} disabled={sending || item.state === "saved"} value={item.alt}
          onChange={(event) => setQueue((previous) => previous.map((candidate, i) => i === index ? { ...candidate, alt: event.target.value } : candidate))} />
        {item.state === "saved" && <small role="status">Optimized and saved</small>}{item.error && <small role="alert" className="studio-error">{item.error}</small>}
      </label>)}
      <div><Button className="studio-gold" disabled={sending || !queue.some((item) => item.state !== "saved")}><ImagePlus aria-hidden />{sending ? "Optimizing…" : "Upload images"}</Button></div>
    </form>
    <label className="studio-filter">Search library<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    <ResultState pending={data.pending} error={data.error} />
    <div className="studio-media-grid">{filtered.map((item) => <figure className="studio-panel" key={item.image}>
      <MarketingPhoto {...item} sizes="200px" />
      <figcaption>{item.alt}{item.width && item.height ? <small>{item.width} × {item.height}{item.image.endsWith(".webp") ? " · WebP" : ""}</small> : null}</figcaption>
    </figure>)}</div>
  </>;
}

type Kind = "contact" | "demo";
const statuses = { contact: ["New", "In Progress", "Responded", "Closed"], demo: ["New", "Contacted", "Qualified", "Converted", "Closed"] };
type Lead = { id: string; name: string; email: string; subject: string; message?: string; phone?: string; businessType?: string;
  outlets?: number; currentSystem?: string; interests?: string[]; notes?: string; status: string; createdAt: string; notification?: string };
type Reply = { id: string; subject: string; body: string; state: "sending" | "sent" | "failed" | "uncertain"; author?: string; createdAt: string };
export function Inbox({ kind, leadId, open }: { kind: Kind; leadId?: string | undefined; open: OpenView }) {
  const [offset, setOffset] = useState(0);
  const leads = useStudioData<Lead[]>(`leads?kind=${kind}&offset=${offset}`);
  const detail = useStudioData<Lead>(`leads/detail?kind=${kind}&id=${encodeURIComponent(leadId ?? "")}`, Boolean(leadId));
  function navigate(next: Kind, id?: string) {
    if (next !== kind) setOffset(0);
    open({ view: "inbox", kind: next, ...(id ? { lead: id } : {}) });
  }
  return <>
    <PanelTitle title="Lead inbox" note="Review enquiries and reply directly from SAIMS." />
    <nav className="studio-tabs" aria-label="Lead types">
      <button type="button" aria-current={kind === "demo" ? "page" : undefined} onClick={() => navigate("demo")}>Demo requests</button>
      <button type="button" aria-current={kind === "contact" ? "page" : undefined} onClick={() => navigate("contact")}>Contact messages</button>
    </nav>
    {leadId ? <>
      <div className="studio-back"><button type="button" onClick={() => navigate(kind)}><ArrowLeft size={16} aria-hidden /> Back to inbox</button></div>
      <ResultState pending={detail.pending} error={detail.error} />
      {detail.data && <LeadDetail key={`${kind}:${leadId}`} lead={detail.data} kind={kind} onChanged={() => { detail.refresh(); leads.refresh(); }} />}
    </> : <div className="studio-panel">
      <ResultState pending={leads.pending} error={leads.error} />
      {leads.data?.length ? <div className="studio-table-wrap"><table className="studio-table">
        <thead><tr><th scope="col">Enquiry</th><th scope="col">From</th><th scope="col">Status</th><th scope="col">Received</th></tr></thead>
        <tbody>{leads.data.map((lead) => <tr key={lead.id}>
          <td><button className="studio-link" type="button" onClick={() => navigate(kind, lead.id)}>{lead.subject}</button></td>
          <td>{lead.name}</td><td><span className="studio-pill">{lead.status}</span></td><td>{date(lead.createdAt)}</td>
        </tr>)}</tbody>
      </table></div> : !leads.pending && <p className="studio-muted">No enquiries on this page.</p>}
      <div className="studio-actions studio-pagination">
        <Button type="button" variant="outline" disabled={!offset || leads.pending} onClick={() => setOffset(offset - 25)}>Previous</Button>
        <Button type="button" variant="outline" disabled={leads.pending || leads.data?.length !== 25} onClick={() => setOffset(offset + 25)}>Next</Button>
      </div>
    </div>}
  </>;
}

function LeadDetail({ lead, kind, onChanged }: { lead: Lead; kind: Kind; onChanged: () => void }) {
  const history = useStudioData<Reply[]>(`leads/replies?kind=${kind}&id=${lead.id}`);
  const [replyId, setReplyId] = useState("");
  const [subject, setSubject] = useState(`Re: ${lead.subject}`.slice(0, 210));
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [leadStatus, setLeadStatus] = useState(lead.status);
  useEffect(() => setLeadStatus(lead.status), [lead.status]);
  async function mutate(operation: () => Promise<string>, refreshHistory = false) {
    setBusy(true); setError(""); setFeedback("");
    try { setFeedback(await operation()); onChanged(); }
    catch (failure) { setError(message(failure)); }
    finally { setBusy(false); if (refreshHistory) history.refresh(); }
  }
  function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = replyId || crypto.randomUUID();
    setReplyId(id);
    void mutate(async () => {
      await cms("leads/replies", "POST", { id, kind, leadId: lead.id, subject, body });
      setBody(""); setReplyId("");
      return "Reply accepted by the SMTP server.";
    }, true);
  }
  return <div className="studio-lead-layout">
    <div className="studio-panel studio-form">
      <div><h2>{lead.subject}</h2><p className="studio-muted">{lead.name} · {lead.email}{lead.phone ? ` · ${lead.phone}` : ""}</p><p className="studio-muted">{date(lead.createdAt)}</p></div>
      {lead.businessType && <p>{lead.businessType} · {lead.outlets} outlet(s){lead.currentSystem ? ` · ${lead.currentSystem}` : ""}</p>}
      {lead.interests?.length ? <p>Interested in {lead.interests.join(", ")}</p> : null}
      {lead.message && <p className="studio-lead-body">{lead.message}</p>}
      <form onSubmit={reply} className="studio-form">
        <h3>Reply to {lead.name}</h3>
        <p className="studio-muted">To {lead.email}</p>
        <label>Reply subject<input required maxLength={210} value={subject} onChange={(event) => setSubject(event.target.value)} /></label>
        <label>Reply message<textarea rows={7} required maxLength={8000} value={body} onChange={(event) => setBody(event.target.value)} /></label>
        <div><Button className="studio-gold" disabled={busy} type="submit"><Send aria-hidden /> Send reply</Button></div>
      </form>
      {feedback && <p role="status" className="studio-success">{feedback}</p>}
      {error && <p role="alert" className="studio-error">{error}</p>}
      <section className="studio-form"><h3>Reply history</h3>
        <ResultState pending={history.pending} error={history.error} />
        {history.data?.map((entry) => <article className="studio-structured-block" key={entry.id}>
          <div className="studio-row-heading"><strong>{entry.subject}</strong><span className="studio-pill">{entry.state}</span></div>
          <p className="studio-muted">{entry.author ?? "Former user"} · {date(entry.createdAt)}</p><p className="studio-lead-body">{entry.body}</p>
          {entry.state === "failed" && <button type="button" className="studio-link" onClick={() => { setReplyId(entry.id); setSubject(entry.subject); setBody(entry.body); }}>Load failed reply</button>}
        </article>)}
        {!history.pending && !history.data?.length && <p className="studio-muted">No replies sent from the CMS.</p>}
      </section>
    </div>
    <div className="studio-panel studio-form">
      <h2>Follow-up</h2>
      <form className="studio-form" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void mutate(async () => { await cms("leads", "PATCH", { id: lead.id, kind, status: leadStatus, notes: String(form.get("notes") ?? "") }); return "Lead updated."; });
      }}>
        <label>Lead status<select value={leadStatus} onChange={(event) => setLeadStatus(event.target.value)}>
          {statuses[kind].map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <label>Internal notes<textarea name="notes" defaultValue={lead.notes ?? ""} rows={5} maxLength={4000} /></label>
        <Button type="submit" disabled={busy} variant="outline">Save lead</Button>
      </form>
      {lead.notification && <p className="studio-muted">New-lead notification: {lead.notification}</p>}
      {lead.notification && lead.notification !== "sent" && <Button type="button" variant="outline" disabled={busy} onClick={() => void mutate(async () => {
        const result = await cms<{ result: string }>("notifications/retry", "POST", { id: lead.id });
        return result.result === "sent" ? "Notification accepted by SMTP." : `Notification status: ${result.result}.`;
      })}>Retry notification</Button>}
    </div>
  </div>;
}

type SeoData = { origin: string; indexingEnabled: boolean; checkedAt: string; pages: { path: string; title: string; description: string; noindex: boolean; issues: string[] }[] };
export function Seo({ openDocument }: { openDocument: (path: string) => void }) {
  const data = useStudioData<SeoData>("seo");
  const [issuesOnly, setIssuesOnly] = useState(false);
  const pages = data.data?.pages.filter((item) => !issuesOnly || item.issues.length) ?? [];
  return <>
    <PanelTitle title="SEO overview" note="Review the titles, descriptions, image tags and indexing settings of published pages."
      action={<Button type="button" variant="outline" onClick={data.refresh} disabled={data.pending}><RefreshCw aria-hidden /> Run checks</Button>} />
    <div className="studio-panel studio-form">
      {data.data && <div className="studio-row-heading">
        <p className="studio-muted">Last checked {date(data.data.checkedAt)}</p>
        <div className="studio-actions"><a href="/sitemap.xml" target="_blank" rel="noreferrer" className="studio-link">Sitemap <ExternalLink size={14} aria-hidden /></a>
        <a href="/robots.txt" target="_blank" rel="noreferrer" className="studio-link">Robots rules <ExternalLink size={14} aria-hidden /></a></div>
      </div>}
      <label className="studio-checkbox"><input type="checkbox" checked={issuesOnly} onChange={(event) => setIssuesOnly(event.target.checked)} /> Show pages needing review</label>
      <ResultState pending={data.pending} error={data.error} />
      <div className="studio-table-wrap"><table className="studio-table"><thead><tr><th scope="col">Published page</th><th scope="col">Indexing setting</th><th scope="col">Findings</th><th scope="col">Action</th></tr></thead>
        <tbody>{pages.map((item) => <tr key={item.path}>
          <td><strong>{item.title}</strong><small>{item.path}</small></td><td>{item.noindex ? "Noindex" : data.data?.indexingEnabled ? "Index eligible" : "Site indexing off"}</td>
          <td>{item.issues.length ? <ul className="studio-seo-findings">{item.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul> : "No issues in these checks"}</td>
          <td><button className="studio-link" type="button" onClick={() => openDocument(item.path)}>Edit page <ArrowRight size={14} aria-hidden /></button></td>
        </tr>)}</tbody></table></div>
    </div>
  </>;
}

export function Audit() {
  const [filters, setFilters] = useState({ action: "", path: "", actor: "", offset: "0" });
  const data = useStudioData<Activity[]>(`audit?${new URLSearchParams(filters)}`);
  return <>
    <PanelTitle title="Activity log" note="Find editorial, media, lead and account actions." />
    <div className="studio-panel">
      <form className="studio-inline-filters" onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        setFilters({ action: String(fields.get("action")), path: String(fields.get("path")).trim(), actor: String(fields.get("actor")).trim(), offset: "0" });
      }}>
        <label>Action<select name="action"><option value="">All actions</option>
          {["draft", "review", "publish", "unpublish", "upload", "update", "reply", "login", "login-failed", "logout", "revoke-sessions"].map((action) => <option key={action}>{action}</option>)}
        </select></label>
        <label>Page path<input name="path" maxLength={190} placeholder="/about" /></label>
        <label>Staff member<input name="actor" maxLength={150} /></label>
        <Button type="submit" variant="outline">Apply filters</Button>
      </form>
      <ResultState pending={data.pending} error={data.error} />
      {data.data?.length ? <div className="studio-table-wrap"><table className="studio-table">
        <thead><tr><th scope="col">Action</th><th scope="col">Content or record</th><th scope="col">Staff member</th><th scope="col">Time</th></tr></thead>
        <tbody>{data.data.map((item) => <tr key={item.id}><td>{item.action}</td><td>{item.details?.path ?? item.entity}</td><td>{item.actor ?? "System"}</td><td>{date(item.createdAt)}</td></tr>)}</tbody>
      </table></div> : !data.pending && <p className="studio-muted">No activity matches these filters.</p>}
    </div>
  </>;
}

export function Settings() {
  const data = useStudioData<SiteSettings>("settings");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setStatus(""); setError("");
    try { await cms("settings", "PUT", Object.fromEntries(new FormData(event.currentTarget))); setStatus("Settings saved."); }
    catch (failure) { setError(message(failure)); }
    finally { setBusy(false); }
  }
  return <>
    <PanelTitle title="Website settings" note="Manage the public brand copy and contact information." />
    {data.data && <form className="studio-panel studio-form" onSubmit={save}>
      <label>Header tagline<input name="tagline" maxLength={65} defaultValue={data.data.tagline} /></label>
      <label>Footer description<textarea name="footerDescription" maxLength={250} defaultValue={data.data.footerDescription} /></label>
      <label>Public email<input name="email" maxLength={254} type="email" defaultValue={data.data.email} /></label>
      <label>Public phone<input name="phone" maxLength={35} type="tel" defaultValue={data.data.phone} /></label>
      <div><Button className="studio-gold" disabled={busy} type="submit">Save settings</Button></div>
      {status && <p role="status" className="studio-success">{status}</p>}
    </form>}
    <ResultState pending={data.pending} error={data.error ?? error} />
  </>;
}

export function Team() {
  const data = useStudioData<{ id: string; name: string; email: string; roles: string; active: number; sessions: number }[]>("team");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  async function revoke(id: string, name: string) {
    if (!window.confirm(`Revoke all active CMS sessions for ${name}?`)) return;
    setStatus(""); setError(""); setBusy(id);
    try { await cms("team", "POST", { id }); setStatus("Sessions revoked."); data.refresh(); }
    catch (failure) { setError(message(failure)); }
    finally { setBusy(""); }
  }
  return <>
    <PanelTitle title="Team & access" note="Review CMS accounts, assigned roles and active sessions." />
    <div className="studio-panel">
      <ResultState pending={data.pending} error={data.error ?? error} />
      {status && <p role="status" className="studio-success">{status}</p>}
      <div className="studio-table-wrap"><table className="studio-table">
        <thead><tr><th scope="col">Account</th><th scope="col">Roles</th><th scope="col">Status</th><th scope="col">Sessions</th><th scope="col">Action</th></tr></thead>
        <tbody>{data.data?.map((entry) => <tr key={entry.id}>
          <td><strong>{entry.name}</strong><small>{entry.email}</small></td><td>{entry.roles ?? "—"}</td><td>{entry.active ? "Active" : "Disabled"}</td>
          <td>{entry.sessions}</td><td><Button type="button" variant="outline" size="sm" disabled={!entry.sessions || Boolean(busy)} onClick={() => void revoke(entry.id, entry.name)}>Revoke sessions</Button></td>
        </tr>)}</tbody>
      </table></div>
    </div>
  </>;
}
