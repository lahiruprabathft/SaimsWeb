import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { database, rows, siteOrigin, transaction, type SqlConnection } from "./db.server";

const scryptAsync = promisify(scrypt);
const sessionHours = 8;
const cookieName = "saims_admin";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export async function passwordHash(password: string, salt = randomBytes(24).toString("hex")) {
  const derived = await scryptAsync(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

type Person = { id: string; displayName: string; email: string };
export type AdminUser = Person & { permissions: string[]; csrfToken: string };
export async function currentUser(request: Request): Promise<AdminUser | null> {
  const token = request.headers.get("cookie")?.split(/; */).find((part) => part.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const result = await rows<Person & { permission: string | null }>(database(), `
    SELECT a.id, a.display_name AS displayName, a.email, p.name AS permission
    FROM admin_sessions s JOIN admin_profiles a ON a.id=s.admin_id
    LEFT JOIN admin_roles ar ON ar.admin_id=a.id
    LEFT JOIN role_permissions rp ON rp.role_id=ar.role_id
    LEFT JOIN permissions p ON p.id=rp.permission_id
    WHERE s.token_hash=? AND s.expires_at > UTC_TIMESTAMP() AND a.active=TRUE
  `, [digest(token)]);
  const user = result[0];
  return user ? {
    id: user.id, displayName: user.displayName, email: user.email,
    csrfToken: digest("csrf:" + token),
    permissions: [...new Set(result.flatMap((row) => row.permission ? [row.permission] : []))],
  } : null;
}

export function requirePermission(user: AdminUser, permission: string) {
  if (!user.permissions.includes(permission)) throw new HttpError(403, "Your role does not have access to this action.");
}

function cookie(token: string, seconds: number) {
  const secure = siteOrigin().startsWith("https://") ? "; Secure" : "";
  return `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/api/cms; Max-Age=${seconds}${secure}`;
}

export async function allowAttempt(request: Request, category: string, key: string, maximum: number, windowSeconds: number) {
  // Enable this only where the trusted reverse proxy supplies its forwarding header.
  const network = process.env["TRUST_PROXY_IP"] === "true"
    ? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown"
    : "shared";
  const bucket = digest(`${category}:${network}:${key}:${Math.floor(Date.now() / 1000 / windowSeconds)}`);
  await database().execute(
    "INSERT INTO cms_rate_limits (bucket, expires_at) VALUES (?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND)) ON DUPLICATE KEY UPDATE attempts=LEAST(attempts+1,65535)",
    [bucket, windowSeconds],
  );
  const [record] = await rows<{ attempts: number }>(database(), "SELECT attempts FROM cms_rate_limits WHERE bucket=?", [bucket]);
  if (!record || record.attempts > maximum) throw new HttpError(429, "Too many attempts. Please wait before trying again.");
}

export async function login(request: Request, email: string, password: string) {
  email = email.toLowerCase();
  await allowAttempt(request, "login-total", "", 120, 900);
  await allowAttempt(request, "login-account", email, 8, 900);
  const [user] = await rows<Person & { passwordHash: string }>(database(),
    "SELECT id, email, display_name AS displayName, password_hash AS passwordHash FROM admin_profiles WHERE email=? AND active=TRUE", [email]);
  const stored = user?.passwordHash ?? `scrypt:${"0".repeat(48)}:${"0".repeat(128)}`;
  const guess = await passwordHash(password, stored.split(":")[1] || "invalid");
  if (!user || guess.length !== stored.length || !timingSafeEqual(Buffer.from(guess), Buffer.from(stored))) {
    if (user) await audit(database(), user.id, "login-failed", "account", user.id);
    throw new HttpError(401, "The email or password is incorrect.");
  }
  const token = randomBytes(32).toString("hex");
  await transaction(async (db) => {
    await db.execute("INSERT INTO admin_sessions (admin_id, token_hash, expires_at) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR))",
      [user.id, digest(token), sessionHours]);
    await audit(db, user.id, "login", "account", user.id);
  });
  return cookie(token, sessionHours * 3600);
}

export async function logout(request: Request, userId: string) {
  const token = request.headers.get("cookie")?.split(/; */).find((part) => part.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  if (token && /^[a-f0-9]{64}$/.test(token)) await transaction(async (db) => {
    await db.execute("DELETE FROM admin_sessions WHERE token_hash=?", [digest(token)]);
    await audit(db, userId, "logout", "account", userId);
  });
  return cookie("", 0);
}

export async function audit(db: SqlConnection, actor: string, action: string, entityType: string, entityId: string | null, details: object = {}) {
  await db.execute("INSERT INTO audit_logs (actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)",
    [actor, action, entityType, entityId, JSON.stringify(details)]);
}
