import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, FileText, ImagePlus, Inbox, ListChecks, LogOut, Plus, Settings } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { DocumentContent, ManagedDocument, SiteSettings } from "@/lib/cms-model";

type Staff = { displayName: string; permissions: string[] };
type MediaItem = { image: string; alt: string };
type InboxItem = {
  id: string; subject: string; email: string; name: string; message: string | null;
  notes: string | null; status: string; createdAt: string; notification: string | null;
  phone?: string; businessType?: string; outlets?: number; currentSystem?: string; interests?: string[];
};
const initial: DocumentContent = { title: "", description: "", heading: "", intro: "", sections: [], noindex: false };
const kinds = {
  contact: { title: "Contact messages", status: ["New", "In Progress", "Responded", "Closed"] },
  demo: { title: "Demo requests", status: ["New", "Contacted", "Qualified", "Converted", "Closed"] },
};

class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
async function request<T>(location: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/cms/${location}`, {
    method,
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new ApiError(response.status, data.fields?.[0] ? `${data.fields[0].field || "Content"}: ${data.fields[0].message}` : data.message);
  return data as T;
}
const errorText = (error: unknown) => error instanceof Error ? error.message : "The action could not be completed.";

export function CmsAdmin() {
  const [staff, setStaff] = useState<Staff | null>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    request<Staff>("session").then(setStaff).catch((error) => {
      if (error.status !== 401) setMessage(errorText(error));
      setStaff(null);
    });
  }, []);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await request("login", "POST", { email: String(form.get("email") || "").trim(), password: form.get("password") });
      setStaff(await request<Staff>("session"));
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setMessage("");
    try {
      await request("logout", "POST", {});
      setStaff(null);
    } catch (error) {
      setMessage(errorText(error));
    }
  }
  if (staff) return <Workspace staff={staff} signOut={signOut} signOutError={message} />;
  return <main className="cms-login">
    <div className="cms-login-card">
      <Link to="/" className="cms-logo"><img width={40} height={40} src="/favicon.png" alt="" /> SAIMS</Link>
      <h1>Website administration</h1>
      {staff === undefined ? <p role="status">Checking your session…</p> : <form onSubmit={signIn} method="post" action="/api/cms/login" className="cms-form">
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {message && <p role="alert" className="cms-error">{message}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>}
    </div>
  </main>;
}

function Workspace({ staff, signOut, signOutError }: { staff: Staff; signOut: () => void; signOutError: string }) {
  const permissions = staff.permissions;
  const panels = [
    { id: "content", name: "Content", Icon: FileText, can: permissions.includes("pages.read") || permissions.includes("blog.read") },
    { id: "media", name: "Media", Icon: ImagePlus, can: permissions.includes("media.manage") },
    { id: "leads", name: "Leads", Icon: Inbox, can: permissions.includes("leads.manage") },
    { id: "settings", name: "Settings", Icon: Settings, can: permissions.includes("settings.manage") },
    { id: "audit", name: "Activity", Icon: ListChecks, can: permissions.includes("audit.read") },
  ].filter((item) => item.can);
  const [panel, setPanel] = useState(panels[0]?.id);
  return <div className="cms-workspace">
    <header className="cms-top">
      <Link to="/" className="cms-logo"><img width={32} height={32} src="/favicon.png" alt="" /> SAIMS</Link>
      <div className="cms-account"><span>{staff.displayName}</span><Button variant="outline" onClick={signOut}><LogOut aria-hidden /> Sign out</Button></div>
    </header>
    <div className="cms-body">
      <aside><nav aria-label="CMS navigation">{panels.map(({ id, name, Icon }) =>
        <button key={id} type="button" aria-current={panel === id ? "page" : undefined} onClick={() => setPanel(id)}><Icon size={18} aria-hidden /> {name}</button>)}
      </nav></aside>
      <main className="cms-main">
        {signOutError && <p className="cms-error" role="alert">{signOutError}</p>}
        {panel === "content" && <ContentPanel permissions={permissions} />}
        {panel === "media" && <MediaPanel />}
        {panel === "leads" && <LeadsPanel />}
        {panel === "settings" && <SettingsPanel />}
        {panel === "audit" && <AuditPanel />}
        {!panel && <p>Your role has no website permissions.</p>}
      </main>
    </div>
  </div>;
}

function ContentPanel({ permissions }: { permissions: string[] }) {
  const [documents, setDocuments] = useState<ManagedDocument[]>([]);
  const [document, setDocument] = useState<ManagedDocument | null>(null);
  const [library, setLibrary] = useState<MediaItem[]>([]);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [dirty, setDirty] = useState(false);
  function refresh() {
    setError("");
    request<ManagedDocument[]>("documents").then(setDocuments).catch((error) => setError(errorText(error))).finally(() => setReady(true));
  }
  const canUseMedia = permissions.includes("media.manage");
  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    if (canUseMedia) request<MediaItem[]>("media").then(setLibrary).catch(() => setLibrary([]));
  }, [canUseMedia]);
  const draft = document?.draft;
  const article = /^\/(blog|updates)\//.test(document?.path ?? "");
  const canWrite = permissions.includes(article ? "blog.write" : "pages.write");
  const canPublish = permissions.includes("content.publish");
  function select(next: ManagedDocument) {
    if (dirty && !window.confirm("Discard unsaved edits to this document?")) return;
    setDocument(next);
    setError("");
    setStatus("");
    setDirty(false);
  }
  function change(partial: Partial<DocumentContent>) {
    if (!document) return;
    setDirty(true);
    setDocument({ ...document, draft: { ...document.draft, ...partial } });
  }
  async function save(action: "draft" | "publish" | "unpublish") {
    if (!document || busy) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const next = await request<ManagedDocument>("documents", "PUT", { path: document.path, revision: document.revision, content: document.draft, action });
      setDocument(next);
      setDirty(false);
      setDocuments((previous) => [...previous.filter((item) => item.path !== next.path), next].sort((a, b) => a.path.localeCompare(b.path)));
      setStatus(action === "publish" ? "Published. The public page now uses this version." : action === "unpublish" ? "Removed from the public site." : "Draft saved.");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  const visible = documents.filter((item) => `${item.path} ${item.draft.title}`.toLowerCase().includes(filter.toLowerCase()));
  return <>
    <div className="cms-heading"><div><h1>Website content</h1><p>Edit public pages and publish articles or product updates.</p></div>
      {permissions.includes("blog.write") && <Button variant="outline" onClick={() => select({ path: "/blog/", revision: 0, draft: initial, published: null })}><Plus aria-hidden /> New article</Button>}
    </div>
    <div className="cms-editor-grid">
      <div className="cms-document-list">
        <label>Find a page<input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
        {!ready && <p role="status">Loading pages…</p>}
        {visible.map((item) => <button key={item.path} type="button" aria-pressed={document?.path === item.path} onClick={() => select(item)}>
          <span>{item.draft.heading}</span><small>{item.path} · {item.published ? "Live" : "Draft"}</small>
        </button>)}
      </div>
      <div className="cms-panel">
        {error && <p role="alert" className="cms-error">{error} {error.includes("Reload") && <button type="button" onClick={() => { setDocument(null); setDirty(false); refresh(); }}>Reload documents</button>}</p>}
        {status && <p role="status" className="cms-success">{status}</p>}
        {document && draft ? <form className="cms-form" onSubmit={(event) => { event.preventDefault(); void save("draft"); }}>
          <div className="cms-panel-title">
            <h2>{draft.heading || "New article"}</h2>
            {document.published && <a href={document.path} target="_blank" rel="noreferrer">View live <ArrowUpRight size={15} aria-hidden /></a>}
          </div>
          <fieldset disabled={!canWrite || busy} className="cms-form">
            {document.revision === 0 && !document.published && <label>Article URL<input required value={document.path} maxLength={190} placeholder="/blog/article-title or /updates/article-title" onChange={(event) => { setDirty(true); setDocument({ ...document, path: event.target.value }); }} /></label>}
            <label>Page heading<input required maxLength={140} value={draft.heading} onChange={(event) => change({ heading: event.target.value })} /></label>
            <label>Intro<textarea required maxLength={600} value={draft.intro} onChange={(event) => change({ intro: event.target.value })} /></label>
            <div className="cms-editor-divider"><h3>Search & sharing</h3>
              <label>SEO title <small>{draft.title.length}/70</small><input required maxLength={70} value={draft.title} onChange={(event) => change({ title: event.target.value })} /></label>
              <label>Meta description <small>{draft.description.length}/180</small><textarea required maxLength={180} value={draft.description} onChange={(event) => change({ description: event.target.value })} /></label>
              <label className="cms-check"><input type="checkbox" checked={Boolean(draft.noindex)} onChange={(event) => change({ noindex: event.target.checked })} /> Ask search engines to exclude this page</label>
            </div>
            <div className="cms-editor-divider"><h3>Cover image</h3>
              {library.length > 0 && <label>Image library<select value={draft.image ?? ""} onChange={(event) => {
                const item = library.find((entry) => entry.image === event.target.value);
                change(item ? { image: item.image, alt: item.alt } : { image: undefined, alt: undefined });
              }}><option value="">No cover image</option>{draft.image && !library.some((item) => item.image === draft.image) && <option value={draft.image}>Current cover</option>}
                {library.map((item) => <option key={item.image} value={item.image}>{item.alt}</option>)}</select></label>}
              {draft.image && <><img width={200} height={110} className="cms-cover" src={draft.image} alt={draft.alt ?? ""} />
                <label>Image alt text<input maxLength={200} required value={draft.alt ?? ""} onChange={(event) => change({ alt: event.target.value })} /></label></>}
            </div>
            <div className="cms-editor-divider"><h3>Content sections</h3>
              {draft.sections.map((section, index) => <section className="cms-section-editor" key={index}>
                <div className="cms-panel-title"><h4>Section {index + 1}</h4><button type="button" onClick={() => change({ sections: draft.sections.filter((_, position) => position !== index) })}>Remove section</button></div>
                <label>Section heading<input required maxLength={120} value={section.heading} onChange={(event) => change({ sections: draft.sections.map((item, position) => position === index ? { ...item, heading: event.target.value } : item) })} /></label>
                <label>Section text<textarea required maxLength={4000} value={section.body} onChange={(event) => change({ sections: draft.sections.map((item, position) => position === index ? { ...item, body: event.target.value } : item) })} /></label>
              </section>)}
              {draft.sections.length < 24 && <Button type="button" variant="outline" onClick={() => change({ sections: [...draft.sections, { heading: "", body: "" }] })}><Plus aria-hidden /> Add section</Button>}
            </div>
            <div className="cms-actions">
              <Button type="submit" variant={canPublish ? "outline" : "default"} disabled={busy}>Save draft</Button>
              {canPublish && <Button type="button" disabled={busy} onClick={(event) => { if (event.currentTarget.form?.reportValidity()) void save("publish"); }}>Publish</Button>}
              {article && document.published && canPublish && <Button type="button" variant="ghost" onClick={() => void save("unpublish")}>Unpublish</Button>}
            </div>
          </fieldset>
        </form> : <p>Choose a page from the list to edit it, or create an article.</p>}
      </div>
    </div>
  </>;
}

function MediaPanel() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { request<MediaItem[]>("media").then(setMedia).catch((error) => setError(errorText(error))); }, []);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("image");
    if (!(file instanceof File) || file.size > 1_048_576) return setError("Choose a JPEG, PNG or WebP up to 1 MB.");
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const item = await request<MediaItem>("media", "POST", { alt: data.get("alt"), base64: source });
      setMedia((list) => [item, ...list.filter((entry) => entry.image !== item.image)]);
      setStatus("Image uploaded. Select it from the cover image field in the content editor.");
      form.reset();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return <>
    <div className="cms-heading"><div><h1>Media library</h1><p>Upload an image to use as a page or article cover.</p></div></div>
    <form onSubmit={upload} className="cms-panel cms-form">
      <label>Image file<input name="image" type="file" accept="image/webp,image/jpeg,image/png" required /><small>JPEG, PNG or WebP · maximum 1 MB</small></label>
      <label>Image alt text<input name="alt" required maxLength={200} /></label>
      <div><Button disabled={busy} type="submit"><ImagePlus aria-hidden /> {busy ? "Uploading…" : "Upload image"}</Button></div>
      {error && <p role="alert" className="cms-error">{error}</p>}
      {status && <p role="status" className="cms-success">{status}</p>}
    </form>
    <div className="cms-media-grid">{media.map((item) => <figure key={item.image}>
      <img width={260} height={160} src={item.image} alt={item.alt} loading="lazy" /><figcaption>{item.alt}</figcaption>
    </figure>)}</div>
  </>;
}

function LeadsPanel() {
  const [kind, setKind] = useState<keyof typeof kinds>("contact");
  const [leads, setLeads] = useState<InboxItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    request<InboxItem[]>(`leads?kind=${kind}&offset=${offset}`).then((rows) => { if (active) setLeads(rows); })
      .catch((error) => { if (active) setError(errorText(error)); });
    return () => { active = false; };
  }, [kind, offset]);
  async function update(event: FormEvent<HTMLFormElement>, lead: InboxItem) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const next = { status: String(data.get("status")), notes: String(data.get("notes")) };
      await request("leads", "PATCH", { ...next, id: lead.id, kind });
      setLeads((list) => list.map((item) => item.id === lead.id ? { ...item, ...next } : item));
      setStatus("Lead updated.");
    } catch (error) { setError(errorText(error)); } finally { setBusy(false); }
  }
  async function retry(lead: InboxItem) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const { result } = await request<{ result: string }>("notifications/retry", "POST", { id: lead.id });
      setStatus(result === "sent" ? "Notification sent." : result === "unconfigured" ? "SMTP is currently unconfigured." : "This notification is already sent or in progress.");
      if (result === "sent") setLeads((list) => list.map((item) => item.id === lead.id ? { ...item, notification: "sent" } : item));
    } catch (error) { setError(errorText(error)); } finally { setBusy(false); }
  }
  function switchKind(next: keyof typeof kinds) {
    if (kind === next) return;
    setLeads([]);
    setOffset(0);
    setKind(next);
    setStatus("");
    setError("");
  }
  return <>
    <div className="cms-heading"><div><h1>Lead inbox</h1><p>Follow up on messages and demo requests.</p></div></div>
    <div className="cms-actions">{Object.entries(kinds).map(([id, config]) => <Button type="button" key={id} disabled={busy} variant={kind === id ? "default" : "outline"} onClick={() => switchKind(id as keyof typeof kinds)}>{config.title}</Button>)}</div>
    {error && <p role="alert" className="cms-error">{error}</p>}
    {status && <p role="status" className="cms-success">{status}</p>}
    <div className="cms-inbox">{leads.length ? leads.map((lead) => <details key={lead.id} className="cms-panel">
      <summary>{lead.subject} <span>{lead.status}</span></summary>
      <div className="cms-lead-detail">
        <p>{lead.name} · <a href={`mailto:${lead.email}`}>{lead.email}</a>{lead.phone ? ` · ${lead.phone}` : ""}</p>
        <p><time dateTime={lead.createdAt}>{new Date(lead.createdAt).toLocaleString()}</time></p>
        {lead.businessType && <p>{lead.businessType} · {lead.outlets} outlet(s){lead.currentSystem ? ` · ${lead.currentSystem}` : ""}</p>}
        {Boolean(lead.interests?.length) && <p>Interests: {lead.interests?.join(", ")}</p>}
        {lead.message && <p className="cms-lead-message">{lead.message}</p>}
        <form className="cms-form" onSubmit={(event) => void update(event, lead)}>
          <label>Lead status<select name="status" defaultValue={lead.status}>{kinds[kind].status.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Internal notes<textarea name="notes" maxLength={4000} defaultValue={lead.notes ?? ""} /></label>
          <div><Button type="submit" disabled={busy}>Save lead</Button></div>
        </form>
        {lead.notification && <p>Email notification: {lead.notification}</p>}
        {lead.notification && lead.notification !== "sent" && <Button type="button" disabled={busy} variant="outline" onClick={() => void retry(lead)}>Retry notification</Button>}
      </div>
    </details>) : <p>No submissions on this page.</p>}</div>
    <div className="cms-actions"><Button variant="outline" type="button" disabled={!offset || busy} onClick={() => setOffset(offset - 25)}>Previous</Button>
      <Button variant="outline" type="button" disabled={leads.length !== 25 || busy} onClick={() => setOffset(offset + 25)}>Next</Button></div>
  </>;
}

function AuditPanel() {
  const [records, setRecords] = useState<{ id: string; action: string; entity: string; actor: string; createdAt: string; details?: { path?: string } }[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { request<typeof records>("audit").then(setRecords).catch((error) => setError(errorText(error))); }, []);
  return <>
    <div className="cms-heading"><div><h1>Activity</h1><p>Recent publication, media and lead changes.</p></div></div>
    {error && <p role="alert" className="cms-error">{error}</p>}
    <div className="cms-panel cms-activity">{records.length ? <ol>{records.map((item) => <li key={item.id}>
      <strong>{item.action} · {item.entity}</strong><span>{item.details?.path}{item.details?.path ? " · " : ""}{item.actor ?? "Former user"}</span>
      <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
    </li>)}</ol> : <p>No activity to show.</p>}</div>
  </>;
}

function SettingsPanel() {
  const [settings, setSettings] = useState<SiteSettings>();
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { request<SiteSettings>("settings").then(setSettings).catch((error) => setError(errorText(error))); }, []);
  function change(partial: Partial<SiteSettings>) {
    if (settings) setSettings({ ...settings, ...partial });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      setSettings(await request<SiteSettings>("settings", "PUT", settings));
      setStatus("Website settings saved.");
    } catch (error) { setError(errorText(error)); } finally { setBusy(false); }
  }
  return <>
    <div className="cms-heading"><div><h1>Website settings</h1><p>Update the brand tagline, footer description and public contact information.</p></div></div>
    {error && <p role="alert" className="cms-error">{error}</p>}
    {status && <p role="status" className="cms-success">{status}</p>}
    {settings && <form className="cms-panel cms-form" onSubmit={save}>
      <label>Header tagline<input maxLength={65} value={settings.tagline} onChange={(event) => change({ tagline: event.target.value })} /></label>
      <label>Footer description<textarea maxLength={250} value={settings.footerDescription} onChange={(event) => change({ footerDescription: event.target.value })} /></label>
      <label>Public email<input type="email" maxLength={254} value={settings.email} onChange={(event) => change({ email: event.target.value })} /></label>
      <label>Public phone<input type="tel" maxLength={35} value={settings.phone} onChange={(event) => change({ phone: event.target.value })} /></label>
      <div><Button type="submit" disabled={busy}>Save settings</Button></div>
    </form>}
  </>;
}
