import type { ConnectionOptions } from "mysql2";

export function mysqlTransport(
  env: NodeJS.ProcessEnv,
): Pick<ConnectionOptions, "ssl" | "serverPublicKey">;
