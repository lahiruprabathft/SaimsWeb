import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import type { PublicPageData } from "./cms-model";

const retrievePage = createServerFn({ method: "GET" })
  .inputValidator(z.string().startsWith("/").max(190))
  .handler(async ({ data }) => {
    const { getPublicPage } = await import("../server/public.server");
    try {
      return await getPublicPage(data);
    } catch (error) {
      console.error("Could not load SAIMS website data", error);
      throw new Error("Website data is temporarily unavailable.");
    }
  });

export async function loadPublicPage(path: string) {
  if (path.length > 190) throw notFound();
  const data = await retrievePage({ data: path });
  if (!data) throw notFound();
  return data;
}

export function publicHead({ loaderData }: { loaderData?: PublicPageData | undefined }) {
  if (!loaderData) return { meta: [{ name: "robots", content: "noindex, follow" }] };
  const { origin, path, document, noindex } = loaderData;
  const canonical = origin + path;
  const article = /^\/(blog|updates)\//.test(path);
  const cover = document.cover?.image ?? document.image;
  const image = origin + (document.socialImage?.image ?? (!cover || cover === "/images/restaurant-hero.webp" ? "/images/social-saims.jpg" : cover));
  const structured: object[] = [
    { "@type": "Organization", "@id": origin + "/#organization", name: "SAIMS", url: origin, logo: origin + "/favicon.png" },
  ];
  if (path === "/") structured.push({ "@type": "WebSite", name: "SAIMS", url: canonical, inLanguage: "en", publisher: { "@id": origin + "/#organization" } });
  if (path !== "/") {
    const category = path.startsWith("/blog/") ? ["Blog", "/blog"] : path.startsWith("/updates/") ? ["Product updates", "/updates"] : undefined;
    const trail = [["Home", "/"], ...(category ? [category] : []), [document.heading, path]];
    structured.push({
      "@type": "BreadcrumbList",
      itemListElement: trail.map(([name, item], index) => ({ "@type": "ListItem", position: index + 1, name, item: origin + item })),
    });
  }
  if (["/products/pos", "/modules/pos"].includes(path)) {
    structured.push({ "@type": "SoftwareApplication", name: "SAIMS POS", applicationCategory: "BusinessApplication", operatingSystem: "Web", url: canonical, description: document.description, publisher: { "@id": origin + "/#organization" } });
  }
  if (article) structured.push({
    "@type": "Article", headline: document.heading, description: document.description, image,
    url: canonical, mainEntityOfPage: canonical, inLanguage: "en", ...(document.publishedAt ? { datePublished: document.publishedAt } : {}),
    author: { "@id": origin + "/#organization" }, publisher: { "@id": origin + "/#organization" },
  });
  return {
    meta: [
      { title: document.title }, { name: "description", content: document.description },
      { name: "robots", content: noindex ? "noindex, follow" : "index, follow, max-image-preview:large" },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:site_name", content: "SAIMS" }, { property: "og:locale", content: "en_LK" },
      { property: "og:title", content: document.title }, { property: "og:description", content: document.description },
      { property: "og:url", content: canonical }, { property: "og:image", content: image },
      { property: "og:image:alt", content: document.socialImage?.alt ?? document.cover?.alt ?? document.alt ?? "SAIMS hospitality software" },
      { name: "twitter:card", content: "summary_large_image" }, { name: "twitter:title", content: document.title },
      { name: "twitter:description", content: document.description }, { name: "twitter:image", content: image },
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@graph": structured }).replace(/</g, "\\u003c") }],
  };
}
