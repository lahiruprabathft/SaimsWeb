import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { PublicLayout, PageIntro, SiteLink, FinalCTA } from "@/components/saims-site";
import { MarketingPhoto, EditorialSections, usePublicContent } from "@/components/public-content";
import type { PublicDocument } from "@/lib/cms-model";

export function ArticleCards({ entries }: { entries: PublicDocument[] }) {
  return <div className="article-grid">
    {entries.map((entry) => <article className="article-card" key={entry.path}>
      <SiteLink to={entry.path}>
        {entry.image && <MarketingPhoto image={entry.image} alt={entry.alt ?? ""} sizes="(max-width: 600px) 92vw, (max-width: 900px) 45vw, 360px" />}
        <div className="article-card-body">
          <h3>{entry.heading}</h3>
          <p>{entry.description}</p>
          <span className="text-link">{entry.path.startsWith("/updates") ? "Read the update" : "Read the guide"}<ArrowRight aria-hidden /></span>
        </div>
      </SiteLink>
    </article>)}
  </div>;
}

export function ResourcesPage({ updates = false }: { updates?: boolean }) {
  const data = usePublicContent()!;
  const [search, setSearch] = useState("");
  const filtered = (data.entries ?? []).filter((entry) => `${entry.heading} ${entry.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <PublicLayout>
    <PageIntro title={data.document.heading} description={data.document.intro} eyebrow={updates ? "PRODUCT UPDATES" : "HOSPITALITY RESOURCES"} cta={false} />
    <section className="section">
      <div className="container">
        <div className="resource-heading">
          <h2>{updates ? "Latest updates" : "Browse hospitality guides"}</h2>
          <label className="resource-filter">
            <Search size={18} aria-hidden />
            <span className="sr-only">{updates ? "Search updates" : "Search guides"}</span>
            <input type="search" placeholder={updates ? "Search updates" : "Search guides"} value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        </div>
        {filtered.length ? <ArticleCards entries={filtered} /> : <p role="status" className="resource-empty">{search ? "No published entries match your search." : "There are no published entries yet."}</p>}
      </div>
    </section>
  </PublicLayout>;
}

export function ArticlePage() {
  const { document, path } = usePublicContent()!;
  const update = path.startsWith("/updates/");
  return <PublicLayout renderSections={false}>
    <article>
      <PageIntro title={document.heading} description={document.intro} eyebrow={update ? "PRODUCT UPDATE" : "HOSPITALITY GUIDE"} cta={false} />
      <EditorialSections sections={document.sections} />
      <div className="container article-links">
        <SiteLink to={update ? "/updates" : "/blog"} className="text-link">{update ? "All product updates" : "All hospitality guides"}<ArrowRight aria-hidden /></SiteLink>
        <SiteLink to="/products/pos" className="text-link">Explore SAIMS POS<ArrowRight aria-hidden /></SiteLink>
      </div>
    </article>
    <FinalCTA />
  </PublicLayout>;
}
