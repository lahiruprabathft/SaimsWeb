import { initialSiteSettings, siteSettingsSchema, type SiteSettings } from "../lib/cms-model";
import { audit, requirePermission, type AdminUser } from "./admin.server";
import { database, databaseConfigured, rows, transaction } from "./db.server";

const keys = {
  tagline: "tagline", footerDescription: "footer_description", email: "contact_email", phone: "contact_phone",
} satisfies Record<keyof SiteSettings, string>;
let cache: { value: SiteSettings; expires: number } | undefined;
let inFlight: Promise<SiteSettings> | undefined;
let generation = 0;

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!databaseConfigured()) return initialSiteSettings;
  if (cache && cache.expires > Date.now()) return cache.value;
  if (inFlight) return inFlight;
  const current = generation;
  inFlight = rows<{ key: string; value: unknown }>(
    database(), "SELECT setting_key AS `key`, setting_value AS `value` FROM site_settings WHERE setting_key IN (?,?,?,?)",
    Object.values(keys),
  ).then((records) => {
    const value = { ...initialSiteSettings };
    for (const name of Object.keys(keys) as (keyof SiteSettings)[]) {
      const row = records.find((record) => record.key === keys[name]);
      if (row && typeof row.value === "string") value[name] = row.value;
    }
    if (generation !== current) return getSiteSettings();
    cache = { value, expires: Date.now() + 20_000 };
    return value;
  }).finally(() => {
    if (generation === current) inFlight = undefined;
  });
  return inFlight;
}

export async function saveSiteSettings(user: AdminUser, payload: unknown) {
  requirePermission(user, "settings.manage");
  const content = siteSettingsSchema.parse(payload);
  await transaction(async (db) => {
    for (const name of Object.keys(keys) as (keyof SiteSettings)[]) {
      const value = JSON.stringify(content[name]);
      await db.execute("INSERT INTO site_settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?",
        [keys[name], value, value]);
    }
    await audit(db, user.id, "update", "website settings", null);
  });
  generation++;
  inFlight = undefined;
  cache = undefined;
  return content;
}
