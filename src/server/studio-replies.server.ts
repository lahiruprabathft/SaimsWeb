import nodemailer from "nodemailer";
import { z } from "zod";
import { audit, HttpError, requirePermission, type AdminUser } from "./admin.server";
import { database, rows, transaction } from "./db.server";

const kindSchema = z.enum(["contact", "demo"]);
type ReplyState = "sending" | "sent" | "failed" | "uncertain";
type Reply = { id: string; kind: "contact" | "demo"; leadId: string; subject: string; body: string; state: ReplyState; author?: string; createdAt: string };

export async function leadReplies(user: AdminUser, rawKind: unknown, rawId: unknown) {
  requirePermission(user, "leads.manage");
  const kind = kindSchema.parse(rawKind);
  const id = z.uuid().parse(rawId);
  return rows<Reply>(database(), `
    SELECT r.id,r.subject,r.body,r.state,r.created_at AS createdAt,r.sent_at AS sentAt,a.display_name AS author
    FROM cms_lead_replies r LEFT JOIN admin_profiles a ON a.id=r.actor_id
    WHERE r.kind=? AND r.lead_id=? ORDER BY r.created_at DESC,r.id LIMIT 50
  `, [kind,id]);
}

export async function sendLeadReply(user: AdminUser, raw: unknown) {
  requirePermission(user, "leads.manage");
  const { id, kind, leadId, subject, body } = z.object({
    id: z.uuid(), kind: kindSchema, leadId: z.uuid(), subject: z.string().trim().min(1).max(210).regex(/^[^\r\n]+$/),
    body: z.string().trim().min(1).max(8000),
  }).parse(raw);
  const { SMTP_HOST, SMTP_FROM, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD, SMTP_REPLY_TO } = process.env;
  if (!SMTP_HOST || !SMTP_FROM) throw new HttpError(503, "Configure SMTP before sending replies.");
  const table = kind === "demo" ? "demo_requests" : "contact_messages";
  const recipient = await transaction(async (db) => {
    const [lead] = await rows<{ email: string }>(db, `SELECT email FROM ${table} WHERE id=? FOR UPDATE`, [leadId]);
    if (!lead) throw new HttpError(404, "Lead not found.");
    const [reply] = await rows<Reply>(db, "SELECT kind,lead_id AS leadId,state,subject,body FROM cms_lead_replies WHERE id=? FOR UPDATE", [id]);
    if (reply && (reply.kind !== kind || reply.leadId !== leadId)) throw new HttpError(409, "The reply ID is already in use.");
    if (reply?.state === "sent") return null;
    if (reply && reply.state !== "failed") throw new HttpError(409, "Check the sent mailbox before sending again. This reply is in progress or delivery is uncertain.");
    if (reply) {
      await db.execute("UPDATE cms_lead_replies SET subject=?,body=?,state='sending',actor_id=? WHERE id=?",
        [subject,body,user.id,id]);
    } else {
      await db.execute(
        "INSERT INTO cms_lead_replies(id,kind,lead_id,actor_id,to_address,subject,body,state) VALUES (?,?,?,?,?,?,?,'sending')",
        [id,kind,leadId,user.id,lead.email,subject,body],
      );
    }
    return z.email().parse(lead.email);
  });
  if (!recipient) return { sent: true };
  const smtp = nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT || (SMTP_SECURE === "true" ? 465 : 587)), secure: SMTP_SECURE === "true",
    requireTLS: SMTP_SECURE !== "true" && process.env["SMTP_ALLOW_PLAINTEXT"] !== "true",
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
    connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10_000,
  });
  let messageId: string;
  try {
    const result = await smtp.sendMail({ from: SMTP_FROM, to: recipient, replyTo: SMTP_REPLY_TO || SMTP_FROM, subject, text: body });
    if (!result.accepted.length) throw Object.assign(new Error("Recipient was rejected"), { code: "EENVELOPE" });
    messageId = String(result.messageId ?? "").slice(0, 255);
  } catch (cause) {
    const code = (cause as { code?: string }).code ?? "";
    const rejected = ["EAUTH", "EENVELOPE", "EMESSAGE", "EDNS", "ETLS"].includes(code);
    await database().execute("UPDATE cms_lead_replies SET state=? WHERE id=?", [rejected ? "failed" : "uncertain",id]);
    throw new HttpError(502, rejected ? "SMTP rejected this reply. Your draft is still available." :
      "Delivery is uncertain. Check the sending mailbox before trying again.");
  }
  await transaction(async (db) => {
    await db.execute("UPDATE cms_lead_replies SET state='sent',message_id=?,sent_at=UTC_TIMESTAMP() WHERE id=?", [messageId,id]);
    if (kind === "demo") await db.execute("UPDATE demo_requests SET status='Contacted' WHERE id=? AND status='New'", [leadId]);
    else await db.execute("UPDATE contact_messages SET status='Responded' WHERE id=? AND status IN ('New','In Progress')", [leadId]);
    await audit(db,user.id,"reply",kind,leadId,{replyId:id});
  });
  return { sent: true };
}
