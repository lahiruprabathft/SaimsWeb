import { createHash } from "node:crypto";
import { imageSize } from "image-size";
import { z } from "zod";
import { photography } from "../lib/public-photography";
import { marketingAssetList } from "../lib/marketing-assets";
import type { DocumentContent, StudioImage } from "../lib/cms-model";
import { audit, HttpError, requirePermission, type AdminUser } from "./admin.server";
import { database, rows, transaction, type SqlConnection } from "./db.server";

const bundled = [...Object.values(photography), ...marketingAssetList];
const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const dimensions = [480, 960];
const maxUpload = 6_291_456;
type MediaRow = { hash: string; mime: string; width: number; height: number; alt: string; responsive: number; bytes?: Buffer };

function mediaURL(hash: string, mime: string) {
  const ext = Object.keys(types).find((type) => types[type] === mime);
  return `/media/${hash}.${ext}`;
}

export async function validateDocumentMedia(db: SqlConnection, content: DocumentContent, allowedPlacements: string[]) {
  const fromCover = content.cover ?? (content.image && content.alt ? { image: content.image, alt: content.alt } : undefined);
  const placements = content.placements ?? {};
  if (Object.keys(placements).some((slot) => !allowedPlacements.includes(slot))) {
    throw new HttpError(400, "An image placement does not belong to this page.");
  }
  const chosen = [fromCover, content.socialImage, ...Object.values(placements).flat(),
    ...content.sections.flatMap((section) => section.images ?? [])].filter((item) => item !== undefined);
  const hashes = [...new Set(chosen.filter((item) => item.image.startsWith("/media/")).map((item) => item.image.slice(7, 71)))];
  const available = hashes.length ? await rows<MediaRow>(db, `
    SELECT m.hash,m.mime,m.width,m.height,
    EXISTS(SELECT 1 FROM cms_media_variants v WHERE v.hash=m.hash) AS responsive
    FROM cms_media_bytes m WHERE m.hash IN (${hashes.map(() => "?").join(",")})
  `, hashes) : [];
  const assets = new Map(available.map((m) => [mediaURL(m.hash, m.mime), m]));
  const validate = (item: StudioImage): StudioImage => {
    const media = assets.get(item.image);
    if (media) return { image: item.image, alt: item.alt, width: media.width, height: media.height, responsive: Boolean(media.responsive) };
    const asset = bundled.find((candidate) => candidate.image === item.image);
    if (asset) return { ...asset, alt: item.alt };
    throw new HttpError(400, "Choose images that exist in the media library.");
  };
  if (fromCover) {
    content.cover = validate(fromCover);
    content.image = content.cover.image;
    content.alt = content.cover.alt;
  }
  if (content.socialImage) content.socialImage = validate(content.socialImage);
  for (const slot of Object.keys(placements)) placements[slot] = placements[slot]!.map(validate);
  for (const section of content.sections) if (section.images) section.images = section.images.map(validate);
}

export async function listMedia(user: AdminUser) {
  if (!user.permissions.some((item) => ["media.manage", "pages.write", "blog.write"].includes(item))) throw new HttpError(403, "Your role cannot view the media library.");
  const media = await rows<MediaRow>(database(), `
    SELECT m.hash,m.mime,m.width,m.height,m.alt,
    EXISTS(SELECT 1 FROM cms_media_variants v WHERE v.hash=m.hash) AS responsive
    FROM cms_media_bytes m ORDER BY m.created_at DESC,m.hash LIMIT 150
  `);
  return [
    ...media.map((item) => ({ image: mediaURL(item.hash, item.mime), alt: item.alt, width: item.width, height: item.height, responsive: Boolean(item.responsive) })),
    ...bundled,
  ];
}
let uploads = 0;
export async function uploadMedia(user: AdminUser, payload: unknown) {
  requirePermission(user, "media.manage");
  const { alt, base64 } = z.object({
    alt: z.string().trim().min(1).max(200),
    base64: z.string().min(12).max(8_388_608).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  }).parse(payload);
  const bytes = Buffer.from(base64, "base64");
  let header;
  try {
    header = imageSize(bytes);
  } catch {
    throw new HttpError(400, "Upload a valid JPEG, PNG or WebP image.");
  }
  if (!header.type || !types[header.type] || !header.width || !header.height ||
      header.width > 5000 || header.height > 5000 || header.width * header.height > 16_000_000 ||
      bytes.length > maxUpload) {
    throw new HttpError(400, "Use JPEG, PNG or WebP up to 6 MB and 16 megapixels.");
  }
  if (uploads >= 2) throw new HttpError(429, "Image processing is busy. Try again in a moment.");
  uploads++;
  try {
    // Load native image processing only on upload, never on a page request.
    const { default: sharp } = await import("sharp");
    const input = sharp(bytes, { limitInputPixels: 16_000_000, failOn: "warning" });
    let output: Buffer;
    const variants: { width: number; bytes: Buffer }[] = [];
    let width = 0;
    let height = 0;
    try {
      const meta = await input.metadata();
      if ((meta.pages ?? 1) > 1) throw new Error("Animated image");
      const master = await input.clone().autoOrient().resize({
        width: 1600, height: 1600, fit: "inside", withoutEnlargement: true,
      }).webp({ quality: 82, effort: 4 }).toBuffer({ resolveWithObject: true });
      output = master.data;
      width = master.info.width;
      height = master.info.height;
      for (const target of dimensions.filter((size) => size < width)) {
        const data = await sharp(master.data).resize({ width: target }).webp({ quality: 80 }).toBuffer();
        variants.push({ width: target, bytes: data });
      }
    } catch {
      throw new HttpError(400, "This image could not be decoded. Use a valid static JPEG, PNG or WebP.");
    }
    const hash = createHash("sha256").update(output).digest("hex");
    const original = output;
    await transaction(async (db) => {
      await db.execute(
        "INSERT INTO cms_media_bytes (hash,mime,bytes,width,height,alt) VALUES (?,'image/webp',?,?,?,?) ON DUPLICATE KEY UPDATE alt=?",
        [hash, original, width, height, alt, alt],
      );
      for (const variant of variants) {
        await db.execute("INSERT IGNORE INTO cms_media_variants (hash,target_width,bytes) VALUES (?,?,?)",
          [hash, variant.width, variant.bytes]);
      }
      await audit(db, user.id, "upload", "media", null, { hash, width, height, bytes: original.length });
    });
    return { image: mediaURL(hash, "image/webp"), alt, width, height, responsive: variants.length > 0, bytes: original.length };
  } finally {
    uploads--;
  }
}

export async function serveMedia(path: string, request: Request) {
  const match = /^\/media\/([a-f0-9]{64})\.(jpg|png|webp)$/.exec(path);
  if (!match || !["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 404 });
  const hash = match[1]!;
  const mime = types[match[2]!]!;
  const requested = Number(new URL(request.url).searchParams.get("w"));
  const width = dimensions.includes(requested) && mime === "image/webp" ? requested : null;
  const etag = `"${hash}${width ? "-" + width : ""}"`;
  const headers = { "Content-Type": mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", ETag: etag };
  const db = database();
  const metadataOnly = request.method === "HEAD" || request.headers.get("If-None-Match") === etag;
  const [media] = width ? await rows<MediaRow>(db,
    `SELECT m.hash${metadataOnly ? "" : ",COALESCE(v.bytes,m.bytes) AS bytes"}
     FROM cms_media_bytes m LEFT JOIN cms_media_variants v ON v.hash=m.hash AND v.target_width=?
     WHERE m.hash=? AND m.mime=?`, [width, hash, mime])
    : await rows<MediaRow>(db, `SELECT hash${metadataOnly ? "" : ",bytes"} FROM cms_media_bytes WHERE hash=? AND mime=?`, [hash, mime]);
  if (!media) return new Response(null, { status: 404 });
  if (request.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers });
  return new Response(media.bytes ? new Uint8Array(media.bytes) : null, { headers });
}
