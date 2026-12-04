import { z } from "zod";
import { listDocuments } from "./content-admin.server";
import { audit, HttpError, requirePermission, type AdminUser } from "./admin.server";
import { database, isIndexable, rows, siteOrigin, transaction } from "./db.server";
import { allPublicDocuments } from "./public.server";
import type { DocumentContent } from "../lib/cms-model";

type LeadSummary = { id: string; kind: "contact" | "demo"; name: string; subject: string; createdAt: string };
type Activity = { id: string; action: string; entity: string; details?: { path?: string }; actor: string; createdAt: string };

export async function studioActivity(user: AdminUser, filter: { action?: string; path?: string; actor?: string; offset?: number } = {}) {
  requirePermission(user, "audit.read");
  const clauses = [];
  const params: (string | number)[] = [];
  if (filter.action) { clauses.push("l.action=?"); params.push(filter.action); }
  if (filter.path) { clauses.push("JSON_UNQUOTE(JSON_EXTRACT(l.details,'$.path'))=?"); params.push(filter.path); }
  if (filter.actor) { clauses.push("LOCATE(?,a.display_name)>0"); params.push(filter.actor); }
  params.push(filter.offset ?? 0);
  return rows<Activity>(database(), `
    SELECT l.id,l.action,l.entity_type AS entity,l.details,l.created_at AS createdAt,a.display_name AS actor
    FROM audit_logs l LEFT JOIN admin_profiles a ON a.id=l.actor_id
    ${clauses.length ? "WHERE " + clauses.join(" AND ") : ""}
    ORDER BY l.created_at DESC,l.id DESC LIMIT 50 OFFSET ?
  `, params);
}

export async function studioOverview(user: AdminUser) {
  const canRead = user.permissions.some((key) => key === "pages.read" || key === "blog.read");
  const canLeads = user.permissions.includes("leads.manage");
  const [documents, enquiries, newCount, activity] = await Promise.all([
    canRead ? listDocuments(user) : [],
    canLeads ? rows<LeadSummary>(database(), `
      SELECT id,kind,name,subject,createdAt FROM (
        SELECT id,'contact' AS kind,name,subject,created_at AS createdAt FROM contact_messages
        UNION ALL
        SELECT id,'demo' AS kind,contact_name AS name,business_name AS subject,created_at AS createdAt FROM demo_requests
      ) leads ORDER BY createdAt DESC,id DESC LIMIT 5
    `) : [],
    canLeads ? rows<{ total: number }>(database(), `
      SELECT (SELECT COUNT(*) FROM contact_messages WHERE status='New') +
        (SELECT COUNT(*) FROM demo_requests WHERE status='New') AS total
    `) : undefined,
    user.permissions.includes("audit.read") ? studioActivity(user) : [],
  ]);
  return { documents: documents.map(({ path, draft, published, inReview }) => ({
    path, heading: draft.heading, inReview: Boolean(inReview),
    published: Boolean(published), changed: JSON.stringify(draft) !== JSON.stringify(published),
  })), enquiries, newCount: newCount ? Number(newCount[0]?.total ?? 0) : null, activity: activity.slice(0, 5) };
}

export function seoChecks(item: DocumentContent) {
  const findings: string[] = [];
  if (!item.title) findings.push("Missing SEO title");
  else if (item.title.length < 25 || item.title.length > 65) findings.push("Review search title length");
  if (!item.description) findings.push("Missing meta description");
  else if (item.description.length < 60 || item.description.length > 160) findings.push("Review meta description length");
  if (!item.cover && !item.image && !item.socialImage) findings.push("Uses the default social image");
  if (item.image && !item.alt && !item.cover?.alt) findings.push("Cover image needs alt text");
  return findings;
}

export async function studioSeo(user: AdminUser) {
  requirePermission(user, "seo.manage");
  const documents = await allPublicDocuments();
  const titles = new Map<string, number>();
  const descriptions = new Map<string, number>();
  for (const item of documents.filter((entry) => !entry.noindex)) {
    const title = item.title.toLowerCase();
    const description = item.description.toLowerCase();
    titles.set(title, (titles.get(title) ?? 0) + 1);
    descriptions.set(description, (descriptions.get(description) ?? 0) + 1);
  }
  return {
    origin: siteOrigin(), indexingEnabled: isIndexable(), checkedAt: new Date().toISOString(),
    pages: documents.map((item) => {
      const issues = seoChecks(item);
      if ((titles.get(item.title.toLowerCase()) ?? 0) > 1 && !item.noindex) issues.push("Duplicate SEO title");
      if ((descriptions.get(item.description.toLowerCase()) ?? 0) > 1 && !item.noindex) issues.push("Duplicate meta description");
      return { path: item.path, title: item.title, description: item.description, noindex: Boolean(item.noindex), issues };
    }),
  };
}

export async function studioTeam(user: AdminUser) {
  requirePermission(user, "users.manage");
  return rows(database(), `
    SELECT a.id,a.email,a.display_name AS name,a.active,
      (SELECT GROUP_CONCAT(r.name ORDER BY r.name SEPARATOR ', ') FROM admin_roles ar JOIN roles r ON r.id=ar.role_id WHERE ar.admin_id=a.id) AS roles,
      (SELECT COUNT(*) FROM admin_sessions s WHERE s.admin_id=a.id AND s.expires_at>UTC_TIMESTAMP()) AS sessions
    FROM admin_profiles a ORDER BY a.display_name LIMIT 200
  `);
}
export async function revokeTeamSessions(user: AdminUser, input: unknown) {
  requirePermission(user, "users.manage");
  const { id } = z.object({ id: z.uuid() }).parse(input);
  if (id === user.id) throw new HttpError(400, "Use Sign out to end your current session.");
  const [privilege] = await rows<{ owner: number; targetOwner: number }>(database(), `
    SELECT
      EXISTS(SELECT 1 FROM admin_roles ar JOIN roles r ON r.id=ar.role_id WHERE ar.admin_id=? AND r.name='Super Administrator') AS owner,
      EXISTS(SELECT 1 FROM admin_roles ar JOIN roles r ON r.id=ar.role_id WHERE ar.admin_id=? AND r.name='Super Administrator') AS targetOwner
  `, [user.id,id]);
  if (privilege?.targetOwner && !privilege.owner) throw new HttpError(403, "Only an owner can revoke an owner's sessions.");
  await transaction(async (db) => {
    await db.execute("DELETE FROM admin_sessions WHERE admin_id=?", [id]);
    await audit(db, user.id, "revoke-sessions", "account", id);
  });
  return { revoked: true };
}
