const { loadEnvFile } = require("node:process");
const { existsSync } = require("node:fs");
const { join } = require("node:path");

const config = join(__dirname, "App_Data", "site.env");
if (!existsSync(config)) throw new Error("Create App_Data/site.env from the deployment example.");
loadEnvFile(config);
if (process.env.PORT === undefined) throw new Error("IIS did not provide the application port.");
import("./.output/server/index.mjs").catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
