import { createPool, type Pool, type PoolConnection, type RowDataPacket } from "mysql2/promise";

import { mysqlTransport } from "./mysql-transport.mjs";

let pool: Pool | undefined;
export const databaseConfigured = () => Boolean(process.env["MYSQL_HOST"] && process.env["MYSQL_DATABASE"] && process.env["MYSQL_USER"]);
export const siteOrigin = () => {
  const configured = process.env["PUBLIC_SITE_URL"] || "http://localhost:3000";
  const url = new URL(configured);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("PUBLIC_SITE_URL must contain only the site's HTTP(S) origin.");
  }
  return url.origin;
};
export const isIndexable = () => Boolean(process.env["PUBLIC_SITE_URL"]?.startsWith("https://") && process.env["SEARCH_INDEXING"] === "true");
export function database() {
  const { MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD, MYSQL_PORT } = process.env;
  if (!MYSQL_HOST || !MYSQL_DATABASE || !MYSQL_USER) throw new Error("The MySQL connection is not configured.");
  return pool ??= createPool({
    host: MYSQL_HOST,
    port: Number(MYSQL_PORT || 3306),
    database: MYSQL_DATABASE,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD ?? "",
    ...mysqlTransport(process.env),
    charset: "utf8mb4",
    timezone: "Z",
    connectionLimit: 6,
    queueLimit: 24,
    connectTimeout: 4500,
  });
}
export type SqlConnection = Pool | PoolConnection;
export async function rows<T>(db: SqlConnection, sql: string, params: (string | number | null)[] = []) {
  const [result] = await db.execute<RowDataPacket[]>(sql, params);
  return result as (RowDataPacket & T)[];
}
export async function transaction<T>(fn: (connection: PoolConnection) => Promise<T>) {
  const connection = await database().getConnection();
  try {
    await connection.beginTransaction();
    const result = await fn(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
