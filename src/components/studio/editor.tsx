import { useEffect, useState } from "react";
import { ArrowLeft, ArrowDown, ArrowUp, ExternalLink, ImagePlus, Plus, Save, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentGallery, MarketingPhoto } from "@/components/public-content";
import { placementsFor } from "@/lib/editorial-placements";
import type { DocumentContent, ManagedDocument, StudioImage } from "@/lib/cms-model";
import { cms, date, message, useStudioData, type Staff } from "./api";

export const newDocument: DocumentContent = { title: "", description: "", heading: "", intro: "", sections: [] };
const assetText = (item: StudioImage) => item.alt || item.image;
type Action = "draft" | "review" | "publish" | "unpublish";
type Version = { revision: number; content: DocumentContent; action: string; actor?: string; createdAt: string };

export function ImageChoices({ label, images, onChange, library, max = 5 }: {
  label: string; images: StudioImage[]; onChange: (value: StudioImage[]) => void; library: StudioImage[]; max?: number;
}) {
  const [choice, setChoice] = useState("");
  function move(from: number, to: number) {
    const next = [...images];
    [next[from], next[to]] = [next[to]!, next[from]!];
    onChange(next);
  }
  return <fieldset className="studio-image-set">
    <legend>{label}</legend>
    {images.length > 0 && <div className="studio-chosen">
      {images.map((item, index) => <div className="studio-chosen-image" key={index}>
        <MarketingPhoto {...item} sizes="150px" />
        <label>Alt text<input value={item.alt} required maxLength={200} onChange={(event) => onChange(images.map((image, i) =>
          i === index ? { ...image, alt: event.target.value } : image))} /></label>
        <div className="studio-actions">
          {index > 0 && <button type="button" title="Move image earlier" aria-label="Move image earlier" onClick={() => move(index, index - 1)}><ArrowUp size={15} /></button>}
          {index + 1 < images.length && <button type="button" title="Move image later" aria-label="Move image later" onClick={() => move(index, index + 1)}><ArrowDown size={15} /></button>}
          <button type="button" title="Remove image" aria-label="Remove image" onClick={() => onChange(images.filter((_, i) => i !== index))}><X size={17} /></button>
        </div>
      </div>)}
    </div>}
    {library.length > 0 && images.length < max && <div className="studio-add-media">
      <label><span className="sr-only">{label} library selector</span><select value={choice} onChange={(event) => setChoice(event.target.value)}>
        <option value="">Choose an image from the library</option>
        {library.map((image) => <option key={image.image} value={image.image}>{assetText(image)}</option>)}
      </select></label>
      <Button type="button" size="sm" variant="outline" disabled={!choice} onClick={() => {
        const selected = library.find((image) => image.image === choice);
        if (selected) onChange([...images, selected]);
        setChoice("");
      }}><ImagePlus aria-hidden /> Add image</Button>
    </div>}
  </fieldset>;
}

export function Editor({ entry, staff, origin, onBack, onSaved }: {
  entry: ManagedDocument; staff: Staff; origin: string; onBack: () => void; onSaved: (entry: ManagedDocument) => void;
}) {
  const [draft, setDraft] = useState(entry.draft);
  const [path, setPath] = useState(entry.path);
  const [revision, setRevision] = useState(entry.revision);
  const [published, setPublished] = useState(entry.published);
  const [inReview, setInReview] = useState(entry.inReview);
  const [panel, setPanel] = useState("content");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const isNew = !entry.revision && !entry.published;
  const article = /^\/(blog|updates)\//.test(path);
  const writable = staff.permissions.includes(article ? "blog.write" : "pages.write");
  const canPublish = staff.permissions.includes("content.publish");
  const library = useStudioData<StudioImage[]>("media", writable);
  const versions = useStudioData<Version[]>(`documents/history?path=${encodeURIComponent(path)}`, panel === "history");
  const imageOptions = library.data ?? [];
  const cover = draft.cover ?? (draft.image && draft.alt ? { image: draft.image, alt: draft.alt } : undefined);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function edit(value: Partial<DocumentContent>) {
    setDirty(true);
    setDraft((previous) => ({ ...previous, ...value }));
  }
  async function save(action: Action) {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const next = await cms<ManagedDocument>("documents", "PUT", { path, revision, action, content: draft });
      setRevision(next.revision);
      setDraft(next.draft);
      setPublished(next.published);
      setInReview(next.inReview);
      setDirty(false);
      setFeedback({ draft: "Draft saved.", review: "Submitted for review.", publish: "Published to the public website.", unpublish: "Removed from the public website." }[action]);
      onSaved(next);
    } catch (failure) {
      setError(message(failure));
    } finally { setBusy(false); }
  }
  const tabs = [["content", "Content"], ["images", "Image placements"], ["seo", "SEO & sharing"], ["preview", "Preview"], ["history", "History"]];
  return <>
    <div className="studio-back"><button type="button" onClick={() => {
      if (!dirty || window.confirm("Leave the editor and discard unsaved changes?")) onBack();
    }}><ArrowLeft size={16} aria-hidden /> Back to list</button></div>
    <header className="studio-page-heading">
      <div><h1>{entry.draft.heading || (path.startsWith("/updates") ? "New product update" : "New article")}</h1><p>{path}</p></div>
      {published && <a className="studio-link" href={path} target="_blank" rel="noreferrer">Open live page <ExternalLink size={15} aria-hidden /></a>}
    </header>
    <div className="studio-editor-layout">
      <div className="studio-panel">
        <nav className="studio-tabs" aria-label="Editing view">
          {tabs.map(([key, label]) => <button type="button" key={key} aria-current={panel === key ? "page" : undefined} onClick={() => setPanel(key!)}>{label}</button>)}
        </nav>
        <div className="studio-form studio-editor-fields">
          {panel === "content" && <fieldset className="studio-fields" disabled={!writable || busy}>
            {isNew && <label>Article URL<input value={path} onChange={(event) => { setPath(event.target.value); setDirty(true); }} /></label>}
            <label>Page heading<input value={draft.heading} maxLength={140} onChange={(event) => edit({ heading: event.target.value })} /></label>
            <label>Intro<textarea value={draft.intro} maxLength={600} onChange={(event) => edit({ intro: event.target.value })} /></label>
            {draft.sections.map((section, index) => <section className="studio-structured-block" key={index}>
              <div className="studio-row-heading"><h3>Section {index + 1}</h3><button type="button" className="studio-link" onClick={() =>
                edit({ sections: draft.sections.filter((_, i) => index !== i) })}>Remove section</button></div>
              <label>Section heading<input value={section.heading} maxLength={120} onChange={(event) =>
                edit({ sections: draft.sections.map((item, i) => i === index ? { ...item, heading: event.target.value } : item) })} /></label>
              <label>Section text<textarea rows={4} value={section.body} maxLength={4000} onChange={(event) =>
                edit({ sections: draft.sections.map((item, i) => i === index ? { ...item, body: event.target.value } : item) })} /></label>
              <ImageChoices label="Section images" images={section.images ?? []} library={imageOptions} onChange={(images) =>
                edit({ sections: draft.sections.map((item, i) => i === index ? { ...item, images } : item) })} />
            </section>)}
            <div><Button type="button" variant="outline" disabled={draft.sections.length >= 24} onClick={() =>
              edit({ sections: [...draft.sections, { heading: "", body: "" }] })}><Plus aria-hidden /> Add section</Button></div>
          </fieldset>}
          {panel === "images" && <fieldset className="studio-fields" disabled={!writable || busy}>
            <p className="studio-muted">The cover appears at the top. Use a named placement to change a specific image or add a gallery alongside it. Additional page photos appear below the main page content.</p>
            {library.error && <p role="alert" className="studio-error">{library.error}</p>}
            <ImageChoices label="Page cover image" max={1} images={cover ? [cover] : []} library={imageOptions} onChange={([image]) =>
              edit({ cover: image, image: image?.image, alt: image?.alt })} />
            {placementsFor(path).map((placement) => <ImageChoices key={placement.id} label={placement.label}
              images={draft.placements?.[placement.id] ?? (placement.initial ? [placement.initial] : [])} library={imageOptions} onChange={(images) =>
                edit({ placements: { ...draft.placements, [placement.id]: images } })} />)}
          </fieldset>}
          {panel === "seo" && <fieldset className="studio-fields" disabled={!writable || busy}>
            <label>SEO title <small>{draft.title.length}/70</small><input required maxLength={70} value={draft.title} onChange={(event) => edit({ title: event.target.value })} /></label>
            <label>Meta description <small>{draft.description.length}/180</small><textarea required maxLength={180} value={draft.description} onChange={(event) => edit({ description: event.target.value })} /></label>
            <label className="studio-checkbox"><input type="checkbox" checked={Boolean(draft.noindex)} onChange={(event) => edit({ noindex: event.target.checked })} /> Ask search engines to exclude this page</label>
            <ImageChoices label="Social sharing image" max={1} images={draft.socialImage ? [draft.socialImage] : []} library={imageOptions} onChange={([socialImage]) => edit({ socialImage })} />
            <div className="studio-snippet"><p>{origin}{path}</p><h3>{draft.title || "Search title"}</h3><p>{draft.description || "Meta description"}</p></div>
          </fieldset>}
          {panel === "preview" && <div className="studio-preview">
            <p className="studio-muted">Private editorial preview</p><h2>{draft.heading || "Untitled"}</h2><p>{draft.intro}</p>
            <ContentGallery images={cover ? [cover] : []} />
            {Object.entries(draft.placements ?? {}).map(([key, images]) => <ContentGallery key={key} images={images} />)}
            {draft.sections.map((section, index) => <section key={index}><h3>{section.heading}</h3><p>{section.body}</p><ContentGallery images={section.images} /></section>)}
          </div>}
          {panel === "history" && <>
            {versions.error && <p role="alert" className="studio-error">{versions.error}</p>}
            {versions.pending && <p role="status">Loading revisions…</p>}
            {!versions.pending && !versions.data?.length && <p>No saved revisions yet.</p>}
            {versions.data?.map((version) => <div className="studio-history-row" key={version.revision}>
              <div><strong>Revision {version.revision} · {version.action}</strong><p>{version.actor ?? "Former user"} · {date(version.createdAt)}</p></div>
              {writable && <Button type="button" variant="outline" size="sm" onClick={() => {
                if (dirty && !window.confirm("Replace your unsaved edits with this revision?")) return;
                edit(version.content); setPanel("content");
                setFeedback("Revision loaded into the editor. Publish to make it live.");
              }}>Load revision</Button>}
            </div>)}
          </>}
        </div>
      </div>
      <aside className="studio-panel studio-publish">
        <h2>Publishing</h2><span className={`studio-pill ${inReview ? "review" : published ? "live" : "draft"}`}>{inReview ? "In review" : published ? "Live" : "Draft"}</span>
        <p className="studio-muted">{dirty ? "You have unsaved changes." : published ? "A published version is live." : "Only CMS users can see this draft."}</p>
        {writable && <div className="studio-publish-buttons">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void save("draft")}><Save aria-hidden /> Save draft</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => void save("review")}><Send aria-hidden /> Submit for review</Button>
          {canPublish && <Button type="button" className="studio-gold" disabled={busy} onClick={() => void save("publish")}>Publish</Button>}
          {article && published && canPublish && <Button type="button" variant="ghost" disabled={busy} onClick={() => void save("unpublish")}>Unpublish</Button>}
        </div>}
        {feedback && <p role="status" className="studio-success">{feedback}</p>}
        {error && <p role="alert" className="studio-error">{error}</p>}
      </aside>
    </div>
  </>;
}
