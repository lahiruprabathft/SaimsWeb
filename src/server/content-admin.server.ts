import { createHash } from "node:crypto";
import { imageSize } from "image-size";
import { z } from "zod";
import { documentSchema, isArticle, normalizePath, type DocumentContent, type ManagedDocument } from "../lib/cms-model";
import { publicCatalog, staticPagePaths } from "../lib/public-catalog";
import { photography } from "../lib/public-photography";
import { marketingAssetList } from "../lib/marketing-assets";

const bundledMedia = [...Object.values(photography), ...marketingAssetList];
import { audit, HttpError, requirePermission, type AdminUser } from "./admin.server";
import { database, rows, transaction } from "./db.server";
import { invalidateContent } from "./public.server";

export async function listDocuments(user: AdminUser) {
  const canPages = user.permissions.includes("pages.read");
  const canPosts = user.permissions.includes("blog.read");
  if (!canPages && !canPosts) throw new HttpError(403, "Your role cannot view content.");
  const records = await rows<ManagedDocument>(database(), "SELECT path, revision, draft, published FROM cms_documents");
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
  action: z.enum(["draft", "publish", "unpublish"]),
  content: documentSchema,
});

export async function saveDocument(user: AdminUser, payload: unknown) {
  const { path: rawPath, revision, action, content } = writeDocumentSchema.parse(payload);
  const path = normalizePath(rawPath);
  const article = isArticle(path);
  if (!article && !staticPagePaths.includes(path)) throw new HttpError(400, "Choose an existing page or enter a valid article URL.");
  requirePermission(user, article ? "blog.write" : "pages.write");
  if (action !== "draft") requirePermission(user, "content.publish");
  if (action === "unpublish" && !article) throw new HttpError(400, "Fixed website pages always have an address. Set noindex or update the published content.");
  const draft = JSON.stringify(content);
  const managed = await transaction(async (db) => {
    if (content.image?.startsWith("/media/")) {
      const hash = content.image.split("/").at(-1)!.split(".")[0]!;
      const [media] = await rows<{ mime: string }>(db, "SELECT mime FROM cms_media_bytes WHERE hash=?", [hash]);
      if (!media || content.image !== mediaURL(hash, media.mime)) throw new HttpError(400, "Choose an existing image from the media library.");
    }
    if (content.image && !content.image.startsWith("/media/") && !bundledMedia.some((item) => item.image === content.image)) {
      throw new HttpError(400, "Choose a bundled website image or upload a replacement.");
    }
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
    await audit(db, user.id, action, article ? "article" : "page", null, { path, revision: revision + 1 });
    return { path, draft: content, published, revision: revision + 1 };
  }).catch((error: unknown) => {
    if (["ER_DUP_ENTRY", "ER_LOCK_DEADLOCK"].includes((error as { code?: string }).code ?? "")) {
      throw new HttpError(409, "Another editor saved this page first. Reload before saving.");
    }
    throw error;
  });
  invalidateContent();
  return managed;
}

const mediaTypes: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
function mediaURL(hash: string, mime: string) {
  const extension = Object.entries(mediaTypes).find(([, value]) => value === mime)?.[0];
  return `/media/${hash}.${extension}`;
}
type MediaRow = { hash: string; mime: string; width: number; height: number; alt: string; bytes?: Buffer };
export async function listMedia(user: AdminUser) {
  requirePermission(user, "media.manage");
  const media = await rows<MediaRow>(database(), "SELECT hash,mime,width,height,alt FROM cms_media_bytes ORDER BY created_at DESC LIMIT 150");
  return [
    ...bundledMedia,
    ...media.map((item) => ({ image: mediaURL(item.hash, item.mime), alt: item.alt, width: item.width, height: item.height })),
  ];
}
export async function uploadMedia(user: AdminUser, payload: unknown) {
  requirePermission(user, "media.manage");
  const { alt, base64 } = z.object({
    alt: z.string().trim().min(1).max(200),
    base64: z.string().min(12).max(1_400_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  }).parse(payload);
  const bytes = Buffer.from(base64, "base64");
  let meta;
  try {
    meta = imageSize(bytes);
  } catch {
    throw new HttpError(400, "Upload a valid JPEG, PNG or WebP image.");
  }
  const mime = meta.type && mediaTypes[meta.type];
  if (!mime || !meta.width || !meta.height || meta.width > 3200 || meta.height > 3200 || bytes.length > 1_048_576) {
    throw new HttpError(400, "Use JPEG, PNG or WebP, up to 1 MB and 3200 pixels on either side.");
  }
  const hash = createHash("sha256").update(bytes).digest("hex");
  await transaction(async (db) => {
    await db.execute("INSERT INTO cms_media_bytes (hash,mime,bytes,width,height,alt) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE alt=?",
      [hash, mime, bytes, meta.width!, meta.height!, alt, alt]);
    await audit(db, user.id, "upload", "media", null, { hash });
  });
  return { image: mediaURL(hash, mime), alt, width: meta.width, height: meta.height };
}

export async function serveMedia(path: string, request: Request) {
  const match = /^\/media\/([a-f0-9]{64})\.(jpg|png|webp)$/.exec(path);
  if (!match || !["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 404 });
  const hash = match[1]!;
  const mime = mediaTypes[match[2]!]!;
  const [media] = await rows<MediaRow>(database(), "SELECT mime,bytes FROM cms_media_bytes WHERE hash=? AND mime=?", [hash, mime]);
  if (!media?.bytes) return new Response(null, { status: 404 });
  const headers = { "Content-Type": mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", ETag: `"${hash}"` };
  if (request.headers.get("If-None-Match") === headers.ETag) return new Response(null, { status: 304, headers });
  return new Response(request.method === "HEAD" ? null : new Uint8Array(media.bytes), { headers });
}
