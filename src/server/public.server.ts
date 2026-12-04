import { isArticle, normalizePath, type DocumentContent, type PublicDocument, type PublicPageData, type StudioImage } from "../lib/cms-model";
import { getSiteSettings } from "./settings.server";
import { publicCatalog } from "../lib/public-catalog";
import { database, databaseConfigured, isIndexable, rows, siteOrigin } from "./db.server";

type CmsRow = { path: string; published: DocumentContent | null; publishedAt: Date | null };
let snapshot: { expires: number; entries: Map<string, CmsRow> } | undefined;
let inFlight: Promise<Map<string, CmsRow>> | undefined;
let generation = 0;

export function invalidateContent() {
  generation++;
  snapshot = undefined;
  inFlight = undefined;
}

function publishedRows(): Promise<Map<string, CmsRow>> {
  if (!databaseConfigured()) return Promise.resolve(new Map<string, CmsRow>());
  if (snapshot && snapshot.expires > Date.now()) return Promise.resolve(snapshot.entries);
  if (inFlight) return inFlight;
  const current = generation;
  inFlight = rows<CmsRow>(database(), "SELECT path, published, published_at AS publishedAt FROM cms_documents")
    .then((records) => {
      const entries = new Map(records.map((record) => [record.path, record]));
      if (generation !== current) return publishedRows();
      snapshot = { entries, expires: Date.now() + 20_000 };
      return entries;
    }).finally(() => {
      if (generation === current) inFlight = undefined;
    });
  return inFlight;
}

function effective(path: string, records: Map<string, CmsRow>): PublicDocument | undefined {
  const record = records.get(path);
  const content = record && isArticle(path) ? record.published : record?.published ?? publicCatalog[path];
  if (!content) return undefined;
  return { ...content, path, ...(record?.published && record.publishedAt ? { publishedAt: record.publishedAt.toISOString() } : {}) };
}

export async function allPublicDocuments() {
  const records = await publishedRows();
  return [...new Set([...Object.keys(publicCatalog), ...records.keys()])]
    .map((path) => effective(path, records)).filter((item) => item !== undefined);
}

export async function getPublicPage(path: string): Promise<PublicPageData | null> {
  path = normalizePath(path);
  const [records, settings] = await Promise.all([publishedRows(), getSiteSettings()]);
  const document = effective(path, records);
  if (!document) return null;
  let entries: PublicDocument[] | undefined;
  if (path === "/blog" || path === "/updates" || path === "/") {
    const prefix = path === "/" ? "/blog/" : path + "/";
    entries = [...new Set([...Object.keys(publicCatalog), ...records.keys()])]
      .filter((key) => key.startsWith(prefix))
      .map((key) => effective(key, records)).filter((entry) => entry !== undefined)
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    if (path === "/") entries = entries.slice(0, 3);
  }
  const cardImages: Record<string, StudioImage> = {};
  if (path === "/" || path === "/modules" || path.startsWith("/features/") || path.startsWith("/modules/") || path === "/products/pos") {
    for (const [key, record] of records) {
      if (!/^\/(features|modules|solutions)\//.test(key)) continue;
      const content = record.published;
      if (content?.cover) cardImages[key] = content.cover;
      else if (content?.image && content.alt) cardImages[key] = { image: content.image, alt: content.alt };
    }
  }
  return {
    path, document, ...(Object.keys(cardImages).length ? { cardImages } : {}), ...(entries ? { entries } : {}),
    origin: siteOrigin(),
    noindex: !isIndexable() || Boolean(document.noindex),
    settings,
    leadsEnabled: databaseConfigured() && process.env["LEADS_ENABLED"] === "true",
  };
}
