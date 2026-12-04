import nodemailer from "nodemailer";
import { z } from "zod";
import { contactSchema, demoSchema } from "../lib/cms-model";
import { allowAttempt, audit, HttpError, requirePermission, type AdminUser } from "./admin.server";
import { database, databaseConfigured, rows, siteOrigin, transaction } from "./db.server";

const statuses = {
  contact: ["New", "In Progress", "Responded", "Closed"],
  demo: ["New", "Contacted", "Qualified", "Converted", "Closed"],
};

export async function submitLead(request: Request, kind: "contact" | "demo", body: unknown) {
  if (!databaseConfigured() || process.env["LEADS_ENABLED"] !== "true") throw new HttpError(503, "Online submissions are currently unavailable.");
  const data = kind === "demo" ? demoSchema.parse(body) : contactSchema.parse(body);
  await allowAttempt(request, "lead-email", data.email.toLowerCase(), 8, 900);
  await allowAttempt(request, "lead-network", "", 120, 900);
  await transaction(async (db) => {
    if ("businessName" in data) {
      await db.execute(`
        INSERT INTO demo_requests (id,business_name,contact_name,email,phone,business_type,outlets,current_system,interests,message)
        VALUES (?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE id=id
      `, [data.id, data.businessName, data.name, data.email, data.phone, data.businessType, data.outlets,
        data.currentSystem || null, JSON.stringify(data.interests), data.message || null]);
    } else {
      await db.execute(`
        INSERT INTO contact_messages (id,name,email,subject,message) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE id=id
      `, [data.id, data.name, data.email, data.subject, data.message]);
    }
    await db.execute("INSERT INTO cms_notifications (lead_id,kind) VALUES (?,?) ON DUPLICATE KEY UPDATE lead_id=lead_id", [data.id, kind]);
  });
  // Submission succeeds after commit. SMTP can be retried from the inbox.
  void deliverNotification(data.id).catch((error: unknown) => console.error("SAIMS notification pending", (error as { code?: string }).code ?? "delivery error"));
  return { saved: true };
}

export async function deliverNotification(id: string) {
  const { SMTP_HOST, SMTP_FROM, SMTP_TO, SMTP_USER, SMTP_PASSWORD, SMTP_PORT, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_FROM || !SMTP_TO) return "unconfigured";
  const notification = await transaction(async (db) => {
    const [record] = await rows<{ kind: "contact" | "demo" }>(db, `
      SELECT kind FROM cms_notifications WHERE lead_id=? AND
      (state='pending' OR (state='sending' AND claimed_at < UTC_TIMESTAMP() - INTERVAL 5 MINUTE)) FOR UPDATE
    `, [id]);
    if (!record) return null;
    await db.execute("UPDATE cms_notifications SET state='sending',claimed_at=UTC_TIMESTAMP(),attempts=attempts+1 WHERE lead_id=?", [id]);
    return record;
  });
  if (!notification) return "already-processed";
  try {
    const smtp = nodemailer.createTransport({
      host: SMTP_HOST, port: Number(SMTP_PORT || (SMTP_SECURE === "true" ? 465 : 587)),
      secure: SMTP_SECURE === "true", requireTLS: process.env["SMTP_ALLOW_PLAINTEXT"] !== "true" && SMTP_SECURE !== "true",
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
      connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10_000,
    });
    await smtp.sendMail({
      from: SMTP_FROM, to: SMTP_TO,
      subject: notification.kind === "demo" ? "New SAIMS demo request" : "New SAIMS contact message",
      text: `A new submission is in the SAIMS CMS inbox.\n${siteOrigin()}/admin\nReference: ${id}`,
    });
    await database().execute("UPDATE cms_notifications SET state='sent',claimed_at=NULL WHERE lead_id=?", [id]);
    return "sent";
  } catch (error) {
    await database().execute("UPDATE cms_notifications SET state='pending',claimed_at=NULL WHERE lead_id=?", [id]);
    throw error;
  }
}

export async function listLeads(user: AdminUser, kind: "contact" | "demo", offset: number) {
  requirePermission(user, "leads.manage");
  const table = kind === "demo" ? "demo_requests" : "contact_messages";
  const columns = kind === "demo"
    ? "l.business_name AS subject,l.contact_name AS name,l.phone,l.business_type AS businessType,l.outlets,l.current_system AS currentSystem,l.interests"
    : "l.subject,l.name";
  return rows(database(), `
    SELECT l.id,l.email,l.message,l.status,l.internal_notes AS notes,l.created_at AS createdAt,
    n.state AS notification,${columns}
    FROM ${table} l LEFT JOIN cms_notifications n ON n.lead_id=l.id AND n.kind=?
    ORDER BY l.created_at DESC,l.id DESC LIMIT 25 OFFSET ?
  `, [kind, offset]);
}

export async function leadDetail(user: AdminUser, rawKind: unknown, rawId: unknown) {
  requirePermission(user, "leads.manage");
  const kind = z.enum(["contact", "demo"]).parse(rawKind);
  const id = z.uuid().parse(rawId);
  const table = kind === "demo" ? "demo_requests" : "contact_messages";
  const columns = kind === "demo"
    ? "l.business_name AS subject,l.contact_name AS name,l.phone,l.business_type AS businessType,l.outlets,l.current_system AS currentSystem,l.interests"
    : "l.subject,l.name";
  const [lead] = await rows(database(), `
    SELECT l.id,l.email,l.message,l.status,l.internal_notes AS notes,l.created_at AS createdAt,n.state AS notification,${columns}
    FROM ${table} l LEFT JOIN cms_notifications n ON n.lead_id=l.id AND n.kind=? WHERE l.id=?
  `, [kind,id]);
  if (!lead) throw new HttpError(404, "Lead not found.");
  return lead;
}

export async function updateLead(user: AdminUser, input: unknown) {
  requirePermission(user, "leads.manage");
  const { id, kind, status, notes } = z.object({
    id: z.uuid(), kind: z.enum(["contact", "demo"]), status: z.string(), notes: z.string().trim().max(4000),
  }).parse(input);
  if (!statuses[kind].includes(status)) throw new HttpError(400, "Choose a valid lead status.");
  const table = kind === "demo" ? "demo_requests" : "contact_messages";
  await transaction(async (db) => {
    const [record] = await rows(db, `SELECT id FROM ${table} WHERE id=? FOR UPDATE`, [id]);
    if (!record) throw new HttpError(404, "Submission not found.");
    await db.execute(`UPDATE ${table} SET status=?,internal_notes=? WHERE id=?`, [status, notes, id]);
    await audit(db, user.id, "update", kind, id, { status });
  });
  return { saved: true };
}
