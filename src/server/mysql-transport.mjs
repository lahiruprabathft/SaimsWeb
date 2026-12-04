import { createPublicKey } from "node:crypto";
import { readFileSync } from "node:fs";

export function mysqlTransport(env) {
  const caFile = env.MYSQL_TLS_CA_FILE?.trim();
  if (env.MYSQL_TLS === "true") {
    const ssl = { rejectUnauthorized: true, verifyIdentity: true };
    if (!caFile) return { ssl };

    try {
      const ca = readFileSync(caFile, "utf8");
      if (!ca.includes("-----BEGIN CERTIFICATE-----")) {
        throw new Error("Expected a PEM certificate or CA bundle.");
      }
      return { ssl: { ...ssl, ca } };
    } catch (cause) {
      throw new Error("MYSQL_TLS_CA_FILE must point to a readable MySQL CA certificate or PEM bundle.", { cause });
    }
  }
  if (caFile) throw new Error("MYSQL_TLS_CA_FILE requires MYSQL_TLS=true.");

  const keyFile = env.MYSQL_SERVER_PUBLIC_KEY_FILE?.trim();
  if (!keyFile) return {};

  if (!["127.0.0.1", "localhost", "::1"].includes(env.MYSQL_HOST)) {
    throw new Error("MYSQL_SERVER_PUBLIC_KEY_FILE is for local MySQL only. Use verified TLS for remote MySQL.");
  }

  try {
    const pem = readFileSync(keyFile, "utf8");
    if (!/^-----BEGIN (?:RSA )?PUBLIC KEY-----/.test(pem.trim()) ||
        createPublicKey(pem).asymmetricKeyType !== "rsa") {
      throw new Error("Expected an RSA public key.");
    }
    return { serverPublicKey: pem };
  } catch (cause) {
    throw new Error("MYSQL_SERVER_PUBLIC_KEY_FILE must point to MySQL's readable RSA public key (public_key.pem).", { cause });
  }
}
