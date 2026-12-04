import { z, ZodError } from "zod";
import { currentUser, HttpError, login, logout, requirePermission } from "./admin.server";
import { documentHistory, listDocuments, saveDocument } from "./content-admin.server";
import { databaseConfigured, isIndexable, siteOrigin } from "./db.server";
import { deliverNotification, leadDetail, listLeads, submitLead, updateLead } from "./leads.server";
import { getSiteSettings, saveSiteSettings } from "./settings.server";
import { allPublicDocuments } from "./public.server";
import { listMedia, serveMedia, uploadMedia } from "./studio-media.server";
import { studioActivity, studioOverview, studioSeo, studioTeam, revokeTeamSessions } from "./studio-insights.server";
import { leadReplies, sendLeadReply } from "./studio-replies.server";
import { timingSafeEqual } from "node:crypto";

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
    if (!["GET", "HEAD"].includes(method)) {
      const csrf = request.headers.get("X-CSRF-Token") ?? "";
      if (!/^[0-9a-f]{64}$/.test(csrf) || !timingSafeEqual(Buffer.from(csrf), Buffer.from(user.csrfToken))) {
        throw new HttpError(403, "Your security token expired. Reload the CMS and try again.");
      }
    }
    if (path === "/api/cms/overview" && method === "GET") return json(await studioOverview(user));
    if (path === "/api/cms/seo" && method === "GET") return json(await studioSeo(user));
    if (path === "/api/cms/team") {
      if (method === "GET") return json(await studioTeam(user));
      if (method === "POST") return json(await revokeTeamSessions(user, await readJson(request)));
    }
    if (path === "/api/cms/documents/history" && method === "GET") {
      return json(await documentHistory(user, z.string().startsWith("/").max(190).parse(url.searchParams.get("path"))));
    }
    if (path === "/api/cms/leads/detail" && method === "GET") {
      return json(await leadDetail(user, url.searchParams.get("kind"), url.searchParams.get("id")));
    }
    if (path === "/api/cms/leads/replies") {
      if (method === "GET") return json(await leadReplies(user, url.searchParams.get("kind"), url.searchParams.get("id")));
      if (method === "POST") return json(await sendLeadReply(user, await readJson(request)));
    }
    if (path === "/api/cms/session" && method === "GET") return json(user);
    if (path === "/api/cms/logout" && method === "POST") {
      await readJson(request);
      return json({ signedOut: true }, 200, { "Set-Cookie": await logout(request, user.id) });
    }
    if (path === "/api/cms/documents") {
      if (method === "GET") return json(await listDocuments(user));
      if (method === "PUT") return json(await saveDocument(user, await readJson(request, 130_000)));
    }
    if (path === "/api/cms/media") {
      if (method === "GET") return json(await listMedia(user));
      if (method === "POST") return json(await uploadMedia(user, await readJson(request, 8_400_000)), 201);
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
      const values = z.object({
        action: z.string().max(50), path: z.string().max(190), actor: z.string().max(150), offset: z.coerce.number().int().min(0).max(10000),
      }).parse({ action: url.searchParams.get("action") ?? "", path: url.searchParams.get("path") ?? "",
        actor: url.searchParams.get("actor") ?? "", offset: url.searchParams.get("offset") ?? 0 });
      return json(await studioActivity(user, values));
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
  if (siteOrigin().startsWith("https://")) headers.set("Strict-Transport-Security", "max-age=31536000");
  if (path === "/admin" || path.startsWith("/admin/") || response.status >= 400 || !isIndexable()) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (path === "/admin" || path.startsWith("/admin/")) headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
