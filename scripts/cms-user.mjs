import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { createConnection } from "mysql2/promise";
import { mysqlTransport } from "../src/server/mysql-transport.mjs";

const [action, email, displayName, roleName = "Super Administrator"] = process.argv.slice(2);
if (!["create", "reset", "disable"].includes(action) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email ?? "") || email.length > 254 ||
    (action === "create" && (!displayName || displayName.length > 150))) {
  throw new Error('Usage: npm run cms:user -- create email "Name" "Role", or reset email, or disable email');
}
const { MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD, CMS_ACCOUNT_PASSWORD } = process.env;
if (!MYSQL_HOST || !MYSQL_DATABASE || !MYSQL_USER) throw new Error("Set the MySQL connection in your local environment.");
if (action !== "disable" && (!CMS_ACCOUNT_PASSWORD || CMS_ACCOUNT_PASSWORD.length < 14 || CMS_ACCOUNT_PASSWORD.length > 256)) {
  throw new Error("Set CMS_ACCOUNT_PASSWORD in your local environment (14–256 characters).");
}

const db = await createConnection({
  host: MYSQL_HOST, port: Number(MYSQL_PORT || 3306), database: MYSQL_DATABASE, user: MYSQL_USER, password: MYSQL_PASSWORD,
  ...mysqlTransport(process.env),
});
try {
  await db.beginTransaction();
  if (action === "disable") {
    const [result] = await db.execute("UPDATE admin_profiles SET active=FALSE WHERE email=?", [email.toLowerCase()]);
    if (!result.affectedRows) throw new Error("CMS account was not found.");
  } else {
    const salt = randomBytes(24).toString("hex");
    const key = await promisify(scrypt)(CMS_ACCOUNT_PASSWORD, salt, 64);
    const hash = `scrypt:${salt}:${key.toString("hex")}`;
    if (action === "create") {
      const [[role]] = await db.execute("SELECT id FROM roles WHERE name=?", [roleName]);
      if (!role) throw new Error("CMS role was not found. Confirm the seed has been applied.");
      await db.execute("INSERT INTO admin_profiles(email,display_name,password_hash) VALUES (?,?,?)", [email.toLowerCase(), displayName, hash]);
      await db.execute("INSERT INTO admin_roles(admin_id,role_id) SELECT id,? FROM admin_profiles WHERE email=?", [role.id, email.toLowerCase()]);
    } else {
      const [result] = await db.execute("UPDATE admin_profiles SET password_hash=?,active=TRUE WHERE email=?", [hash, email.toLowerCase()]);
      if (!result.affectedRows) throw new Error("CMS account was not found.");
    }
  }
  await db.execute("DELETE s FROM admin_sessions s JOIN admin_profiles a ON a.id=s.admin_id WHERE a.email=?", [email.toLowerCase()]);
  await db.commit();
  console.log("Account action completed.");
} catch (error) {
  await db.rollback();
  throw error;
} finally {
  await db.end();
}
