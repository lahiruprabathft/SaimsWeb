import { z } from "zod";
import { documentSchema, isArticle, normalizePath, type DocumentContent, type ManagedDocument } from "../lib/cms-model";
import { publicCatalog, staticPagePaths } from "../lib/public-catalog";
import { placementsFor } from "../lib/editorial-placements";
import { validateDocumentMedia } from "./studio-media.server";
import { audit, HttpError, requirePermission, type AdminUser } from "./admin.server";
import { database, rows, transaction } from "./db.server";
import { invalidateContent } from "./public.server";

export async function listDocuments(user: AdminUser) {
  const canPages = user.permissions.includes("pages.read");
  const canPosts = user.permissions.includes("blog.read");
  if (!canPages && !canPosts) throw new HttpError(403, "Your role cannot view content.");
  const records = await rows<ManagedDocument>(database(), "SELECT d.path,d.revision,d.draft,d.published,(r.revision=d.revision) AS inReview FROM cms_documents d LEFT JOIN cms_document_reviews r ON r.path=d.path");
  const saved = new Map(records.map((record) => [record.path, record]));
  return [...new Set([...Object.keys(publicCatalog), ...saved.keys()])].sort()
    .filter((path) => isArticle(path) ? canPosts : canPages)
    .map((path): ManagedDocument => saved.get(path) ?? {
      path, revision: 0, draft: publicCatalog[path]!, published: publicCatalog[path]!,
    });
}

const writeDocumentSchema = z.object({
  path: z.string().max(190),
  revision: z.number().int().min(0).max(4294967294),
  action: z.enum(["draft", "review", "publish", "unpublish"]),
  content: documentSchema,
});

export async function saveDocument(user: AdminUser, payload: unknown) {
  const { path: rawPath, revision, action, content } = writeDocumentSchema.parse(payload);
  const path = normalizePath(rawPath);
  const article = isArticle(path);
  if (!article && !staticPagePaths.includes(path)) throw new HttpError(400, "Choose an existing page or enter a valid article URL.");
  requirePermission(user, article ? "blog.write" : "pages.write");
  if (action === "publish" || action === "unpublish") requirePermission(user, "content.publish");
  if (action === "unpublish" && !article) throw new HttpError(400, "Fixed website pages always have an address. Set noindex or update the published content.");
  const managed = await transaction(async (db) => {
    await validateDocumentMedia(db, content, placementsFor(path).map((item) => item.id));
    const draft = JSON.stringify(content);
    const [existing] = await rows<ManagedDocument>(db, "SELECT path, revision, draft, published FROM cms_documents WHERE path=? FOR UPDATE", [path]);
    if ((existing?.revision ?? 0) !== revision) throw new HttpError(409, "This page changed since you opened it. Reload before saving.");
    const published: DocumentContent | null = action === "publish" ? content : action === "unpublish" ? null : existing ? existing.published : publicCatalog[path] ?? null;
    const live = published ? JSON.stringify(published) : null;
    if (existing) {
      await db.execute(`
        UPDATE cms_documents SET revision=revision+1,draft=?,published=?,
          published_at=CASE WHEN ? = 'publish' THEN UTC_TIMESTAMP() WHEN ? = 'unpublish' THEN NULL ELSE published_at END
        WHERE path=?
      `, [draft, live, action, action, path]);
    } else {
      await db.execute(`
        INSERT INTO cms_documents (path,draft,published,published_at) VALUES (?,?,?,IF(?='publish',UTC_TIMESTAMP(),NULL))
      `, [path, draft, live, action]);
    }
    const nextRevision = revision + 1;
    if (action === "review") {
      await db.execute(
        "INSERT INTO cms_document_reviews (path,revision,actor_id) VALUES (?,?,?) ON DUPLICATE KEY UPDATE revision=?,actor_id=?,submitted_at=CURRENT_TIMESTAMP",
        [path, nextRevision, user.id, nextRevision, user.id],
      );
    } else await db.execute("DELETE FROM cms_document_reviews WHERE path=?", [path]);
    await db.execute("INSERT INTO cms_document_revisions (path,revision,content,action,actor_id) VALUES (?,?,?,?,?)",
      [path, nextRevision, draft, action, user.id]);
    await audit(db, user.id, action, article ? "article" : "page", null, { path, revision: revision + 1 });
    return { path, draft: content, published, revision: nextRevision, inReview: action === "review" };
  }).catch((error: unknown) => {
    if (["ER_DUP_ENTRY", "ER_LOCK_DEADLOCK"].includes((error as { code?: string }).code ?? "")) {
      throw new HttpError(409, "Another editor saved this page first. Reload before saving.");
    }
    throw error;
  });
  invalidateContent();
  return managed;
}

export async function documentHistory(user: AdminUser, rawPath: string) {
  const path = normalizePath(rawPath);
  requirePermission(user, isArticle(path) ? "blog.read" : "pages.read");
  return rows(database(), `
    SELECT r.revision,r.content,r.action,r.created_at AS createdAt,a.display_name AS actor
    FROM cms_document_revisions r LEFT JOIN admin_profiles a ON a.id=r.actor_id
    WHERE r.path=? ORDER BY r.revision DESC LIMIT 25
  `, [path]);
}
