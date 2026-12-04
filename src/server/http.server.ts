import { z, ZodError } from "zod";
import { currentUser, HttpError, login, logout, requirePermission } from "./admin.server";
import { listDocuments, listMedia, saveDocument, serveMedia, uploadMedia } from "./content-admin.server";
import { database, databaseConfigured, isIndexable, rows, siteOrigin } from "./db.server";
import { deliverNotification, listLeads, submitLead, updateLead } from "./leads.server";
import { getSiteSettings, saveSiteSettings } from "./settings.server";
import { allPublicDocuments } from "./public.server";

const privateHeaders = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(body, { status, headers: { ...privateHeaders, ...headers } });
}
async function readJson(request: Request, max = 32_768) {
  if (request.headers.get("origin") !== siteOrigin()) throw new HttpError(403, "Open the website at its configured address before submitting.");
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") throw new HttpError(415, "Send JSON.");
  if (Number(request.headers.get("content-length") || 0) > max) throw new HttpError(413, "The request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "The request body is required.");
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        throw new HttpError(413, "The request is too large.");
      }
      parts.push(value);
    }
    return JSON.parse(Buffer.concat(parts).toString("utf8")) as unknown;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "The request body is invalid.");
  } finally {
    reader.releaseLock();
  }
}

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[char]!
));
async function crawlerResponse(path: string, request: Request) {
  if (!["GET", "HEAD"].includes(request.method)) throw new HttpError(405, "Method not allowed.");
  const origin = siteOrigin();
  const cache = { "Cache-Control": "public, max-age=30" };
  if (path === "/robots.txt") {
    const content = isIndexable() ? `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
    return new Response(request.method === "HEAD" ? null : content, { headers: { "Content-Type": "text/plain; charset=utf-8", ...cache } });
  }
  const documents = (await allPublicDocuments()).filter((item) => !item.noindex);
  const urls = documents.map((item) => `<url><loc>${escapeXml(origin + item.path)}</loc>${item.publishedAt ? `<lastmod>${item.publishedAt}</lastmod>` : ""}</url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
  return new Response(request.method === "HEAD" ? null : xml, { headers: { "Content-Type": "application/xml; charset=utf-8", ...cache } });
}

export async function interceptRequest(request: Request): Promise<Response | undefined> {
  const url = new URL(request.url);
  const { pathname: path } = url;
  const method = request.method;
  try {
    if (path === "/robots.txt" || path === "/sitemap.xml") return await crawlerResponse(path, request);
    if (path.startsWith("/media/")) return databaseConfigured() ? await serveMedia(path, request) : new Response(null, { status: 404 });
    if (path === "/api/leads/contact" || path === "/api/leads/demo") {
      if (method !== "POST") throw new HttpError(405, "Method not allowed.");
      return json(await submitLead(request, path.endsWith("demo") ? "demo" : "contact", await readJson(request)), 201);
    }
    if (!path.startsWith("/api/cms/")) return;
    if (!databaseConfigured()) throw new HttpError(503, "Configure MySQL and apply the CMS schema to sign in.");
    if (path === "/api/cms/login" && method === "POST") {
      const { email, password } = z.object({ email: z.email().max(254), password: z.string().min(1).max(256) }).parse(await readJson(request));
      const setCookie = await login(request, email, password);
      return json({ signedIn: true }, 200, { "Set-Cookie": setCookie });
    }
    const user = await currentUser(request);
    if (!user) throw new HttpError(401, "Sign in to continue.");
    if (path === "/api/cms/session" && method === "GET") return json(user);
    if (path === "/api/cms/logout" && method === "POST") {
      await readJson(request);
      return json({ signedOut: true }, 200, { "Set-Cookie": await logout(request) });
    }
    if (path === "/api/cms/documents") {
      if (method === "GET") return json(await listDocuments(user));
      if (method === "PUT") return json(await saveDocument(user, await readJson(request, 130_000)));
    }
    if (path === "/api/cms/media") {
      if (method === "GET") return json(await listMedia(user));
      if (method === "POST") return json(await uploadMedia(user, await readJson(request, 1_450_000)), 201);
    }
    if (path === "/api/cms/leads") {
      if (method === "GET") {
        const kind = z.enum(["contact", "demo"]).parse(url.searchParams.get("kind"));
        const offset = z.coerce.number().int().min(0).max(100000).parse(url.searchParams.get("offset") || 0);
        return json(await listLeads(user, kind, offset));
      }
      if (method === "PATCH") return json(await updateLead(user, await readJson(request)));
    }
    if (path === "/api/cms/notifications/retry" && method === "POST") {
      requirePermission(user, "leads.manage");
      const { id } = z.object({ id: z.uuid() }).parse(await readJson(request));
      return json({ result: await deliverNotification(id) });
    }
    if (path === "/api/cms/settings") {
      requirePermission(user, "settings.manage");
      if (method === "GET") return json(await getSiteSettings());
      if (method === "PUT") return json(await saveSiteSettings(user, await readJson(request)));
    }
    if (path === "/api/cms/audit" && method === "GET") {
      requirePermission(user, "audit.read");
      return json(await rows(database(), `
        SELECT l.id,l.action,l.entity_type AS entity,l.details,l.created_at AS createdAt,a.display_name AS actor
        FROM audit_logs l LEFT JOIN admin_profiles a ON a.id=l.actor_id
        ORDER BY l.created_at DESC,l.id DESC LIMIT 50
      `));
    }
    throw new HttpError(404, "Endpoint not found.");
  } catch (error) {
    if (error instanceof HttpError) return json({ message: error.message }, error.status);
    if (error instanceof ZodError) return json({ message: "Check the submitted fields.", fields: error.issues.map((item) => ({
      field: item.path.join("."), message: item.message,
    })) }, 400);
    console.error("SAIMS request could not finish", path, (error as { code?: string }).code ?? (error as Error).name);
    return json({ message: "The service could not complete this request. Try again shortly." }, 503);
  }
}
export function protectPage(response: Response, request: Request) {
  const path = new URL(request.url).pathname;
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  if (path === "/admin" || path.startsWith("/admin/") || response.status >= 400 || !isIndexable()) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (path === "/admin" || path.startsWith("/admin/")) headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
