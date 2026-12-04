import { z } from "zod";

export const mediaPath = /^\/(?:(?:images|marketing-assets)\/[a-z0-9-]+\.webp|media\/[a-f0-9]{64}\.(?:jpg|png|webp))$/;
const text = (max: number) => z.string().trim().min(1).max(max);
export const studioImageSchema = z.object({
  image: z.string().regex(mediaPath),
  alt: text(200),
  width: z.number().int().min(1).max(5000).optional(),
  height: z.number().int().min(1).max(5000).optional(),
  responsive: z.boolean().optional(),
});
export type StudioImage = z.infer<typeof studioImageSchema>;

export const sectionSchema = z.object({
  heading: text(120),
  body: text(4000),
  images: z.array(studioImageSchema).max(5).optional(),
});
export const documentSchema = z.object({
  title: text(70),
  description: text(180),
  heading: text(140),
  intro: text(600),
  image: z.string().regex(mediaPath).optional(),
  alt: z.string().trim().max(200).optional(),
  cover: studioImageSchema.optional(),
  socialImage: studioImageSchema.optional(),
  placements: z.record(z.string().regex(/^[a-z][a-z-]{0,30}$/), z.array(studioImageSchema).max(5)).optional(),
  sections: z.array(sectionSchema).max(24),
  noindex: z.boolean().optional(),
}).superRefine((value, ctx) => {
  if (value.image && !value.alt) ctx.addIssue({ code: "custom", path: ["alt"], message: "Describe the image for readers using assistive technology." });
});
export type DocumentContent = z.infer<typeof documentSchema>;
export type PublicDocument = DocumentContent & { path: string; publishedAt?: string };
export type PublicPageData = {
  origin: string;
  path: string;
  document: PublicDocument;
  entries?: PublicDocument[];
  cardImages?: Record<string, StudioImage>;
  noindex: boolean;
  leadsEnabled: boolean;
  settings: SiteSettings;
};
export type ManagedDocument = {
  path: string;
  revision: number;
  draft: DocumentContent;
  published: DocumentContent | null;
  inReview?: boolean;
};
export const contactSchema = z.object({
  id: z.uuid(),
  name: text(150),
  email: z.email().max(254),
  subject: text(255),
  message: text(4000),
});
export const demoSchema = z.object({
  id: z.uuid(),
  businessName: text(200),
  name: text(150),
  email: z.email().max(254),
  phone: z.string().trim().min(7).max(60).regex(/^[+\d .()-]+$/),
  businessType: z.enum(["Restaurant", "Café", "Hotel / Resort", "Other"]),
  outlets: z.coerce.number().int().min(1).max(999),
  currentSystem: z.string().trim().max(255).default(""),
  interests: z.array(z.enum(["POS demonstration", "Implementation", "Training & support"])).max(3),
  message: z.string().trim().max(4000).default(""),
});
export function normalizePath(path: string) {
  return path.replace(/\/+$/, "") || "/";
}
export function isArticle(path: string) {
  return /^\/(?:blog|updates)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path);
}

export const siteSettingsSchema = z.object({
  tagline: z.string().trim().max(65),
  footerDescription: z.string().trim().max(250),
  email: z.union([z.literal(""), z.email().max(254)]),
  phone: z.string().trim().max(35).regex(/^[+\d .()-]*$/),
});
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export const initialSiteSettings: SiteSettings = {
  tagline: "Hospitality. Connected.",
  footerDescription: "Cloud point of sale for restaurants, cafés and hospitality teams.",
  email: "",
  phone: "",
};
