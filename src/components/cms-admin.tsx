import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Activity as ActivityIcon, ArrowRight, BarChart3, Building2, ChevronDown, ExternalLink, FileText, Home, Image, Inbox as InboxIcon, Layers, LayoutPanelTop, ListChecks, LogOut, Megaphone, Menu, Newspaper, Plus, Search, Settings as SettingsIcon, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { documentGroup } from "@/lib/editorial-placements";
import type { ManagedDocument } from "@/lib/cms-model";
import { Editor, newDocument } from "./studio/editor";
import { Audit, Inbox, Media, PanelTitle, ResultState, Seo, Settings, Team } from "./studio/operations";
import { cms, date, message, setCsrfToken, StudioError, useStudioData, type OpenView, type Overview, type Staff, type StudioLocation, type Summary } from "./studio/api";

const groups = [
  { key: "homepage", label: "Homepage", Icon: LayoutPanelTop },
  { key: "pages", label: "Site pages", Icon: FileText },
  { key: "features", label: "POS features", Icon: Layers },
  { key: "solutions", label: "Industry solutions", Icon: Building2 },
  { key: "modules", label: "Platform modules", Icon: ListChecks },
  { key: "articles", label: "Articles", Icon: Newspaper },
  { key: "updates", label: "Product updates", Icon: Megaphone },
];
const operations = [
  { key: "seo", label: "SEO", Icon: BarChart3, permission: "seo.manage" },
  { key: "media", label: "Media library", Icon: Image, permission: "media.manage" },
  { key: "inbox", label: "Lead inbox", Icon: InboxIcon, permission: "leads.manage" },
  { key: "team", label: "Team & access", Icon: Users, permission: "users.manage" },
  { key: "activity", label: "Activity log", Icon: ActivityIcon, permission: "audit.read" },
  { key: "settings", label: "Settings", Icon: SettingsIcon, permission: "settings.manage" },
];
const labelFor = (path: string) => groups.find((group) => group.key === documentGroup(path))?.label ?? "Site pages";

function Brand() {
  return <a href="/" className="studio-brand"><span><img width={38} height={38} src="/favicon.png" alt="" /> SAIMS</span></a>;
}

export function CmsAdmin({ location, open }: { location: StudioLocation; open: OpenView }) {
  const [user, setUser] = useState<Staff | null>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function establish(account: Staff) { setCsrfToken(account.csrfToken); setUser(account); }
  useEffect(() => {
    cms<Staff>("session").then(establish).catch((failure: unknown) => {
      if (!(failure instanceof StudioError) || failure.status !== 401) setError(message(failure));
      setUser(null);
    });
  }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await cms("login", "POST", { email: String(fields.get("email")).trim(), password: fields.get("password") });
      establish(await cms<Staff>("session"));
    } catch (failure) { setError(message(failure)); }
    finally { setBusy(false); }
  }
  async function logout() {
    setError("");
    try { await cms("logout", "POST", {}); setCsrfToken(""); setUser(null); }
    catch (failure) { setError(message(failure)); }
  }
  if (user) return <Workspace location={location} open={open} staff={user} signOut={logout} error={error} />;
  return <main className="studio-login">
    <div className="studio-login-card">
      <Brand /><h1>Website administration</h1><p className="studio-muted">Sign in to manage SAIMS website content.</p>
      {user === undefined ? <p role="status">Checking your session…</p> : <form onSubmit={login} method="post" action="/api/cms/login" className="studio-form">
        <label>Email<input type="email" name="email" autoComplete="username" required /></label>
        <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="studio-error">{error}</p>}
        <Button className="studio-gold" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>}
    </div>
  </main>;
}

function Workspace({ staff, location, open, signOut, error }: {
  staff: Staff; location: StudioLocation; open: OpenView; signOut: () => void; error: string;
}) {
  const [sidebar, setSidebar] = useState(false);
  const [account, setAccount] = useState(false);
  const [search, setSearch] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const can = (key: string) => staff.permissions.includes(key);
  const editorial = groups.filter(({ key }) => can(key === "articles" || key === "updates" ? "blog.read" : "pages.read"));
  const allowed = operations.filter((item) => can(item.permission));
  const view = location.view ?? "overview";
  const documentList = useStudioData<ManagedDocument[]>("documents",
    view === "search" || editorial.some((item) => item.key === view));
  const overview = useStudioData<Overview>("overview", view === "overview");
  const group = editorial.find((item) => item.key === view);
  const activePath = location.page ?? (view === "homepage" && !location.new ? "/" : undefined);
  const current = documentList.data?.find((item) => item.path === activePath);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const initials = staff.displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");
  const focusPage = (path: string) => go({ view: documentGroup(path), page: path });
  function go(next: StudioLocation) { setSidebar(false); open(next); }
  function openGroup(key: string) {
    go(key === "homepage" ? { view: key, page: "/" } : { view: key });
  }
  function entrySaved(entry: ManagedDocument) {
    if (location.new) focusPage(entry.path);
    documentList.refresh();
    overview.refresh();
  }

  function content(): ReactNode {
    if (view === "overview") return <Dashboard data={overview.data} pending={overview.pending} error={overview.error} canWrite={can("blog.write")} go={go} focusPage={focusPage} />;
    if (group || view === "search") {
      if (location.new && can("blog.write") && (view === "articles" || view === "updates")) {
        const entry = { path: view === "updates" ? "/updates/" : "/blog/", revision: 0, draft: newDocument, published: null };
        return <Editor key={entry.path} entry={entry} staff={staff} origin={origin} onBack={() => openGroup(view)} onSaved={entrySaved} />;
      }
      if (current) return <Editor entry={current} key={current.path} staff={staff} origin={origin} onBack={() => openGroup(view)} onSaved={entrySaved} />;
      if (activePath) {
        return <><ResultState pending={documentList.pending} error={documentList.error} />
          {!documentList.pending && !documentList.error && <p>This page is unavailable.</p>}</>;
      }
      const docs = (documentList.data ?? []).filter((item) => view === "search" ? `${item.path} ${item.draft.heading}`.toLowerCase().includes(globalFilter) : documentGroup(item.path) === view);
      return <DocumentList docs={docs} title={group?.label ?? "Search content"} pending={documentList.pending} error={documentList.error}
        newArticle={(view === "articles" || view === "updates") && can("blog.write") ? () => go({ view, new: true }) : undefined} select={focusPage} />;
    }
    const selected = allowed.find((item) => item.key === view);
    if (!selected) return <p>This section is unavailable for your account.</p>;
    if (view === "seo") return <Seo openDocument={focusPage} />;
    if (view === "media") return <Media />;
    if (view === "inbox") return <Inbox kind={location.kind ?? "demo"} leadId={location.lead} open={go} />;
    if (view === "team") return <Team />;
    if (view === "activity") return <Audit />;
    return <Settings />;
  }

  return <div className="studio">
    <a className="studio-skip" href="#studio-main">Skip to content</a>
    <aside id="studio-sidebar" className={`studio-side${sidebar ? " is-open" : ""}`}>
      <Brand />
      <nav aria-label="CMS navigation">
        <button type="button" aria-current={view === "overview" ? "page" : undefined} onClick={() => openGroup("overview")}><Home aria-hidden /> Overview</button>
        {editorial.length > 0 && <p>Website content</p>}
        {editorial.map(({ key, label, Icon }) => <button type="button" key={key} aria-current={view === key ? "page" : undefined} onClick={() => openGroup(key)}><Icon aria-hidden /> {label}</button>)}
        {allowed.length > 0 && <p>Operations</p>}
        {allowed.map(({ key, label, Icon }) => <button type="button" key={key} aria-current={view === key ? "page" : undefined} onClick={() => openGroup(key)}><Icon aria-hidden /> {label}</button>)}
      </nav>
      <a href="/" target="_blank" rel="noreferrer" className="studio-live-link"><ExternalLink aria-hidden size={16} /> View public site</a>
    </aside>
    <div className="studio-content">
      <header className="studio-topbar">
        <div className="studio-top-title"><button className="studio-nav-toggle" type="button" aria-controls="studio-sidebar" aria-expanded={sidebar}
          aria-label={sidebar ? "Close navigation" : "Open navigation"} onClick={() => setSidebar(!sidebar)}>{sidebar ? <X /> : <Menu />}</button><strong>Website CMS</strong></div>
        <div className="studio-toolbar">
          {editorial.length > 0 && <form className="studio-global-search" role="search" onSubmit={(event) => {
            event.preventDefault(); setGlobalFilter(search.trim().toLowerCase()); go({ view: "search" });
          }}>
            <label><Search size={17} aria-hidden /><span className="sr-only">Search website content</span><input type="search" value={search} placeholder="Search content…" onChange={(event) => setSearch(event.target.value)} /></label>
          </form>}
          <div className="studio-account">
            <button type="button" aria-label={`${initials} · Account menu for ${staff.displayName}`} aria-expanded={account} onClick={() => setAccount(!account)}>
              <span aria-hidden="true">{initials}</span><ChevronDown size={14} aria-hidden />
            </button>
            {account && <div className="studio-account-menu"><strong>{staff.displayName}</strong><button type="button" onClick={() => void signOut()}><LogOut size={16} aria-hidden /> Sign out</button></div>}
          </div>
        </div>
      </header>
      <main id="studio-main" className="studio-main">{error && <p role="alert" className="studio-error">{error}</p>}{content()}</main>
    </div>
  </div>;
}

function StatePill({ item }: { item: { inReview?: boolean | undefined; published: boolean; changed?: boolean | undefined } }) {
  const state = item.inReview ? "In review" : item.published && !item.changed ? "Live" : "Draft";
  return <span className={`studio-pill ${state === "Live" ? "live" : state === "In review" ? "review" : "draft"}`}>{state}</span>;
}
function Dashboard({ data, pending, error, canWrite, go, focusPage }: {
  data?: Overview | undefined; pending: boolean; error?: string | undefined; canWrite: boolean; go: OpenView; focusPage: (path: string) => void;
}) {
  const [queue, setQueue] = useState<"review" | "draft">("review");
  const items = data?.documents ?? [];
  const matches = items.filter((item) => queue === "review" ? item.inReview : item.changed && !item.inReview).slice(0, 10);
  const homepage = items.find((item) => item.path === "/");
  return <>
    <PanelTitle title="Overview" note="Review drafts, publishing activity and new enquiries." action={canWrite ?
      <Button className="studio-gold" type="button" onClick={() => go({ view: "articles", new: true })}><Plus aria-hidden /> New article</Button> : undefined} />
    <ResultState pending={pending} error={error} />
    {data && <>
      <div className="studio-metrics">
        <Metric label="Awaiting review" value={items.filter((item) => item.inReview).length} />
        {data.newCount !== null && <Metric label="New enquiries" value={data.newCount} />}
        <Metric label="Live pages" value={items.filter((item) => item.published).length} />
      </div>
      <div className="studio-dashboard-grid">
        <section className="studio-panel">
          <div className="studio-row-heading"><h2>Publishing queue</h2><button type="button" className="studio-link" onClick={() => go({ view: "search" })}>View all content</button></div>
          <nav className="studio-tabs" aria-label="Publishing queue">
            <button type="button" aria-current={queue === "review" ? "page" : undefined} onClick={() => setQueue("review")}>Needs review</button>
            <button type="button" aria-current={queue === "draft" ? "page" : undefined} onClick={() => setQueue("draft")}>Drafts</button>
          </nav>
          {matches.length ? <SummaryTable items={matches} select={focusPage} /> :
            <p className="studio-empty">{queue === "review" ? "No pages are waiting for review." : "No unpublished edits in your queue."}</p>}
          {homepage && <div className="studio-homepage-shortcut">
            <img src="/images/restaurant-hero-760.webp" width={140} height={85} loading="lazy" alt="" />
            <div><h3>Homepage</h3><p>Manage homepage content and imagery.</p></div>
            <button type="button" className="studio-link" onClick={() => focusPage("/")}>Open editor <ArrowRight aria-hidden size={15} /></button>
          </div>}
        </section>
        <div className="studio-side-panels">
          {data.newCount !== null && <section className="studio-panel"><h2>Latest enquiries</h2>
            {data.enquiries.length ? data.enquiries.map((item) => <div className="studio-mini-row" key={item.id}>
              <button type="button" className="studio-link" onClick={() => go({ view: "inbox", kind: item.kind, lead: item.id })}>{item.subject}</button>
              <p>{item.kind === "demo" ? "Demo request" : "Contact message"} · {item.name}</p>
            </div>) : <p className="studio-empty">No enquiries yet.</p>}
            <button type="button" className="studio-link studio-inbox-link" onClick={() => go({ view: "inbox" })}>Open lead inbox <ArrowRight size={15} aria-hidden /></button>
          </section>}
          {data.activity.length > 0 && <section className="studio-panel"><h2>Recent activity</h2>
            {data.activity.map((item) => <div className="studio-mini-row" key={item.id}><strong>{item.action} · {item.details?.path ?? item.entity}</strong><p>{date(item.createdAt)}</p></div>)}
          </section>}
        </div>
      </div>
    </>}
  </>;
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div><strong>{value}</strong><span>{label}</span></div>;
}
function SummaryTable({ items, select }: { items: Summary[]; select: (path: string) => void }) {
  return <div className="studio-table-wrap"><table className="studio-table">
    <thead><tr><th scope="col">Content</th><th scope="col">Type</th><th scope="col">Status</th></tr></thead>
    <tbody>{items.map((item) => <tr key={item.path}><td><button type="button" className="studio-link" onClick={() => select(item.path)}>{item.heading}</button><small>{item.path}</small></td><td>{labelFor(item.path)}</td><td><StatePill item={item} /></td></tr>)}</tbody>
  </table></div>;
}
function DocumentList({ docs, title, pending, error, newArticle, select }: {
  docs: ManagedDocument[]; title: string; pending: boolean; error?: string | undefined; newArticle?: (() => void) | undefined; select: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  const visible = docs.filter((entry) => `${entry.path} ${entry.draft.heading}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <PanelTitle title={title} note="Open a document to edit its content, imagery, and search settings."
      action={newArticle && <Button type="button" className="studio-gold" onClick={newArticle}><Plus aria-hidden /> {title === "Product updates" ? "New product update" : "New article"}</Button>} />
    <div className="studio-panel">
      <label className="studio-filter">Filter content<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <ResultState pending={pending} error={error} />
      {!pending && !visible.length ? <p className="studio-empty">No matching documents.</p> :
        <SummaryTable items={visible.map((entry) => ({ path: entry.path, heading: entry.draft.heading, inReview: Boolean(entry.inReview),
          published: Boolean(entry.published), changed: JSON.stringify(entry.draft) !== JSON.stringify(entry.published) }))} select={select} />}
    </div>
  </>;
}
