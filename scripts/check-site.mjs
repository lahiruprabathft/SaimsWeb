import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.CHECK_BASE || "http://127.0.0.1:4317";
const expectedOrigin = process.env.CHECK_ORIGIN || base;
const indexing = expectedOrigin.startsWith("https://");
const extract = (html, expression) => expression.exec(html)?.[1];
const sitemapResponse = await fetch(base + "/sitemap.xml");
assert.equal(sitemapResponse.status, 200);
const urls = [...(await sitemapResponse.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (entry) => new URL(entry[1]).pathname,
);
assert.ok(urls.length >= 33);
assert.equal(urls.length, new Set(urls).size);
assert.ok(
  !urls.includes("/admin") &&
    !urls.includes("/privacy-policy") &&
    !urls.includes("/terms-and-conditions"),
);
const robots = await (await fetch(base + "/robots.txt")).text();
assert.ok(robots.includes(indexing ? `Sitemap: ${expectedOrigin}/sitemap.xml` : "Disallow: /"));
assert.equal((await fetch(base + "/path-does-not-exist")).status, 404);
assert.equal((await fetch(base + "/blog/never-published")).status, 404);
assert.match((await fetch(base + "/admin")).headers.get("x-robots-tag"), /noindex/);

const paths = [...urls, "/privacy-policy", "/terms-and-conditions"];
const titles = new Set();
const descriptions = new Set();
const assets = new Set();
const internalLinks = new Set();
const results = [];
for (const path of paths) {
  const started = performance.now();
  const response = await fetch(base + path);
  const ttfb = performance.now() - started;
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const title = extract(html, /<title>(.*?)<\/title>/);
  const description = extract(html, /<meta name="description" content="([^"]+)"/);
  assert.ok(title && title.length <= 90, path + " title");
  assert.ok(description && description.length <= 200, path + " description");
  assert.ok(!titles.has(title), path + " duplicate title");
  assert.ok(!descriptions.has(description), path + " duplicate description");
  titles.add(title);
  descriptions.add(description);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, path + " heading");
  assert.match(html, /<html lang="en">/);
  assert.ok(html.includes(`rel="canonical" href="${expectedOrigin + path}"`), path + " canonical");
  assert.ok(html.includes('property="og:image"'), path + " social image");
  const jsonLd = extract(html, /<script type="application\/ld\+json">([^<]+)<\/script>/);
  assert.ok(jsonLd, path + " structured data");
  assert.ok(JSON.parse(jsonLd)["@graph"].length, path + " structured data graph");
  const directives = extract(html, /<meta name="robots" content="([^"]+)"/);
  assert.equal(
    directives?.startsWith("noindex"),
    !indexing || !urls.includes(path),
    path + " robots metadata",
  );
  for (const [, source] of html.matchAll(/<img[^>]*?\ssrc="([^"]+)"/g)) {
    if (source.startsWith("/")) assets.add(source);
  }
  for (const [, set] of html.matchAll(/<img[^>]*?\ssrcSet="([^"]+)"/gi)) {
    for (const item of set.split(",")) assets.add(item.trim().split(/\s+/)[0]);
  }
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="(\/[^"#?]*)"/g)) internalLinks.add(href);
  const social = extract(html, /<meta property="og:image" content="([^"]+)"/);
  assert.ok(social, path + " share image");
  assets.add(new URL(social).pathname);
  assert.ok(
    !html.includes("/__l5e/") && !html.includes("fonts.googleapis.com"),
    path + " external dependencies",
  );
  results.push({
    path,
    title,
    ttfbMs: Math.round(ttfb * 10) / 10,
    htmlBytes: Buffer.byteLength(html),
  });
}
for (const link of internalLinks) {
  assert.equal((await fetch(base + link)).status, 200, link + " internal link");
}
for (const item of assets) {
  const response = await fetch(base + item);
  assert.equal(response.status, 200, item);
  assert.match(response.headers.get("content-type"), /^image\//);
  assert.ok((await response.arrayBuffer()).byteLength < 250_000, item + " image budget");
}
console.log(
  `SSR audit passed for ${paths.length} public URLs, with ${assets.size} referenced images verified.`,
);

const auditDir = process.env.CHECK_OUTPUT || "test-results";
await mkdir(auditDir, { recursive: true });
if (process.env.CHECK_BROWSER === "false") {
  await writeFile(auditDir + "/site-audit.json", JSON.stringify({ routes: results }, null, 2));
  process.exit(0);
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const responsive = [];
const accessibility = [];
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.saimsVitals = { lcp: 0, cls: 0 };
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) window.saimsVitals.lcp = last.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.saimsVitals.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const errors = [];
  const videoLoads = [];
  page.on("request", (request) => {
    if (request.url().includes("saims-introduction-demo.mp4")) videoLoads.push(request.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of paths) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 391, `${path} overflows on mobile (${width}px)`);
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    for (const violation of scan.violations)
      accessibility.push({
        path,
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(" ").slice(0, 300)),
      });
  }
  assert.deepEqual(errors, [], "browser errors");
  assert.equal(videoLoads.length, 0, "the demo video must load only after activation");
  await page.goto(base + "/", { waitUntil: "networkidle" });
  assert.equal(await page.locator(".feature-gallery .photo-card img").count(), 10);
  assert.equal(await page.locator(".module-gallery .photo-card img").count(), 5);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByText("Features", { exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Kitchen order tickets" })
    .click();
  await page.waitForURL("**/features/kitchen-order-tickets");
  assert.equal(
    await page.getByRole("heading", { name: "Send clear order details to the kitchen." }).count(),
    1,
  );
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const mediaResponse = page.waitForResponse((response) =>
    response.url().includes("saims-introduction-demo.mp4"),
  );
  await page.getByRole("button", { name: "Play introduction to SAIMS POS" }).click();
  const media = await mediaResponse;
  assert.ok([200, 206].includes(media.status()), "the video response must be playable");
  await page.waitForFunction(() => {
    const player = document.querySelector("video");
    return player && player.currentTime > 0 && player.readyState >= 2;
  });
  assert.ok(videoLoads.length > 0, "video requested after activation");
  assert.equal(await page.locator('video track[kind="captions"]').count(), 1);
  if (process.env.CHECK_SCREENSHOTS !== "false") {
    await page.goto(base + "/about", { waitUntil: "networkidle" });
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      if (width === 390) {
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 150,
          downloadThroughput: 200_000,
          uploadThroughput: 93_750,
        });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      }
      for (const path of ["/", "/about", "/products/pos", "/request-demo"]) {
        await page.goto(base + path, { waitUntil: "networkidle" });
        const measured = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          lcpMs: Math.round(window.saimsVitals.lcp),
          cls: Math.round(window.saimsVitals.cls * 1000) / 1000,
          transferredBytes:
            performance
              .getEntriesByType("resource")
              .reduce((sum, entry) => sum + entry.transferSize, 0) +
            (performance.getEntriesByType("navigation")[0]?.transferSize ?? 0),
        }));
        assert.ok(measured.width <= width + 1, `${path} overflows at ${width}`);
        assert.ok(measured.lcpMs > 0, `${path} did not report an LCP sample`);
        responsive.push({ path, viewport: width, throttled: width === 390, ...measured });
        await page.screenshot({
          path: `${auditDir}/${width}-${path === "/" ? "home" : path.slice(1).replaceAll("/", "-")}.png`,
        });
      }
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 0,
        downloadThroughput: -1,
        uploadThroughput: -1,
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await cdp.detach();
    }
  }
} finally {
  await browser.close();
}
const p95 = [...results].sort((a, b) => a.ttfbMs - b.ttfbMs)[Math.ceil(results.length * 0.95) - 1]
  .ttfbMs;
await writeFile(
  auditDir + "/site-audit.json",
  JSON.stringify({ routes: results, p95LocalTtfbMs: p95, responsive, accessibility }, null, 2),
);
console.log(
  `Chromium audit checked ${paths.length} pages. Local HTTP p95 TTFB ${p95} ms. Axe issues: ${accessibility.length}.`,
);
assert.equal(accessibility.length, 0, JSON.stringify(accessibility.slice(0, 8), null, 2));
