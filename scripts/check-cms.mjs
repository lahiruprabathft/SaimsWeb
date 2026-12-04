import assert from "node:assert/strict";
import { createConnection } from "mysql2/promise";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { randomUUID } from "node:crypto";

const base = process.env.CHECK_BASE || "http://127.0.0.1:4317";
const email = process.env.CHECK_ADMIN_EMAIL;
const password = process.env.CHECK_ADMIN_PASSWORD;
const editor = process.env.CHECK_EDITOR_EMAIL;
assert.ok(email && password && editor && process.env.MYSQL_DATABASE?.startsWith("saims_test"), "Use a disposable saims_test database and test accounts.");
const db = await createConnection({
  host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT), database: process.env.MYSQL_DATABASE,
  user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD,
});
const tokens = new Map();
async function call(path, expected, method = "GET", body, cookie, origin = base, includeToken = true) {
  if (cookie && body !== undefined && includeToken && !tokens.has(cookie)) {
    const session = await (await call("/api/cms/session", 200, "GET", undefined, cookie)).json();
    tokens.set(cookie, session.csrfToken);
  }
  const response = await fetch(base + path, {
    method,
    headers: { ...(body === undefined ? {} : { "Content-Type": "application/json", Origin: origin }), ...(cookie ? { Cookie: cookie, ...(includeToken && tokens.has(cookie) ? { "X-CSRF-Token": tokens.get(cookie) } : {}) } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.equal(response.status, expected, `${method} ${path} returned ${response.status}: ${response.status !== expected ? await response.text() : ""}`);
  return response;
}
const scratchPath = "/blog/workflow-test-" + randomUUID().slice(0,8);
const doc = {
  title: "CMS test article", description: "CMS workflow integration results.", heading: "An editorial draft stays private", intro: "Temporary verification content.",
  sections: [{ heading: "First section", body: "Published content should render as HTML." }],
};
let browser;
try {
  await call("/api/cms/documents", 401);
  await call("/api/cms/login", 403, "POST", { email,password }, undefined, "https://example.net");
  await call("/api/cms/login", 401, "POST", { email,password: "incorrect" });
  const valid = await call("/api/cms/login", 200, "POST", { email,password });
  const flag = valid.headers.get("set-cookie");
  assert.match(flag, /HttpOnly; SameSite=Strict; Path=\/api\/cms/);
  const cookie = flag.split(";")[0];
  const editorResult = await call("/api/cms/login", 200, "POST", { email:editor,password });
  const editorCookie = editorResult.headers.get("set-cookie").split(";")[0];
  const documents = await (await call("/api/cms/documents", 200, "GET", undefined, cookie)).json();
  assert.ok(documents.length >= 35);
  await call("/api/cms/documents", 403, "PUT", { path:scratchPath, revision:0, action:"draft", content:doc }, editorCookie, base, false);
  const draft = await (await call("/api/cms/documents", 200, "PUT", { path:scratchPath, revision:0, action:"draft", content:doc }, editorCookie)).json();
  await call(scratchPath, 404);
  assert.ok(!(await (await call("/sitemap.xml", 200)).text()).includes(scratchPath));
  await call("/api/cms/documents", 403, "PUT", { path:scratchPath, revision:draft.revision, action:"publish", content:doc }, editorCookie);
  const reviewed = await (await call("/api/cms/documents", 200, "PUT", { path:scratchPath, revision:draft.revision, action:"review", content:doc }, editorCookie)).json();
  assert.equal(reviewed.inReview, true);
  await call(scratchPath, 404);
  await call("/api/cms/leads?kind=contact", 403, "GET", undefined, editorCookie);
  await call("/api/cms/settings", 403, "GET", undefined, editorCookie);
  const settings = { tagline:"SAIMS on the floor", footerDescription:"Dedicated hospitality software", email:"website@example.com", phone:"+94 77 012 3456" };
  await call("/api/cms/settings", 200, "PUT", settings, cookie);
  assert.deepEqual(await (await call("/api/cms/settings", 200, "GET", undefined, cookie)).json(), settings);
  assert.match(await (await call("/contact", 200)).text(), /mailto:website@example.com/);

  await call("/api/cms/documents", 409, "PUT", { path:scratchPath, revision:0, action:"publish", content:doc }, cookie);
  const bytes = await sharp({ create: { width:1800, height:1200, channels:3, background:"#315080" } }).jpeg().toBuffer();
  await call("/api/cms/media", 400, "POST", { alt:"Invalid upload",base64: Buffer.from("<script>alert(1)</script>").toString("base64") }, cookie);
  const upload = await (await call("/api/cms/media", 201, "POST", { alt:"Café service", base64:bytes.toString("base64") }, cookie)).json();
  assert.equal(upload.width, 1600);
  assert.equal(upload.responsive, true);
  assert.equal((await call(upload.image, 200, "HEAD")).headers.get("content-type"), "image/webp");
  const variant = await call(upload.image + "?w=480", 200);
  assert.match(variant.headers.get("cache-control"), /immutable/);
  const metadata = await sharp(Buffer.from(await variant.arrayBuffer())).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.width, 480);
  const secondBytes = await sharp({ create: { width:1200, height:800, channels:3, background:"#b08a50" } }).png().toBuffer();
  const second = await (await call("/api/cms/media", 201, "POST", { alt:"Kitchen workflow", base64:secondBytes.toString("base64") }, cookie)).json();
  const content = {...doc, cover:upload, socialImage:second, sections:[{ ...doc.sections[0], images:[upload,second] }]};
  const home = documents.find((entry) => entry.path === "/");
  assert.ok(home);
  const homeContent = { ...home.draft, placements: { "feature-table-management": [upload, second] } };
  await call("/api/cms/documents", 200, "PUT", { path:"/", revision:home.revision, action:"publish", content:homeContent }, cookie);
  const homeMarkup = await (await call("/", 200)).text();
  assert.match(homeMarkup, /class="cms-public-gallery"/);
  assert.match(homeMarkup, /alt="Kitchen workflow"/);
  const published = await (await call("/api/cms/documents", 200, "PUT", { path:scratchPath, revision:reviewed.revision, action:"publish", content }, cookie)).json();
  const markup = await (await call(scratchPath, 200)).text();
  assert.match(markup, /An editorial draft stays private/);
  assert.match(markup, /class="cms-public-gallery"/);
  assert.match(markup, /alt="Kitchen workflow"/);
  assert.ok(markup.includes(upload.image + "?w=480"));
  const seo = await (await call("/api/cms/seo", 200, "GET", undefined, cookie)).json();
  assert.ok(seo.pages.some((page) => page.path === scratchPath));
  assert.ok((await (await call("/api/cms/documents/history?path=" + encodeURIComponent(scratchPath), 200, "GET", undefined, cookie)).json()).length >= 3);
  assert.ok((await (await call("/sitemap.xml", 200)).text()).includes(scratchPath));
  assert.match(await (await call("/blog", 200)).text(), /An editorial draft stays private/);
  await call("/api/cms/documents", 200, "PUT", { path:scratchPath, revision:published.revision, action:"unpublish", content:doc }, cookie);
  await call(scratchPath, 404);

  const contactId = randomUUID();
  const contact = { id:contactId,name:"Test restaurant",email:"contact-test@example.com",subject:"Integration test contact",message:"Contact workflow check" };
  await call("/api/leads/contact", 400, "POST", {...contact,email:"invalid"});
  await call("/api/leads/contact", 201, "POST", contact);
  await call("/api/leads/contact", 201, "POST", contact);
  const [[counter]] = await db.execute("SELECT COUNT(*) AS count FROM contact_messages WHERE id=?", [contactId]);
  assert.equal(counter.count, 1);
  await call("/api/cms/leads", 200, "PATCH", { id:contactId, kind:"contact", status:"Responded", notes:"Test note" }, cookie);
  const [list] = await (await call("/api/cms/leads?kind=contact", 200, "GET", undefined, cookie)).json();
  assert.equal(list.status, "Responded");
  assert.equal(list.notes, "Test note");
  assert.ok((await (await call("/api/cms/audit", 200, "GET", undefined, cookie)).json()).length >= 4);
  await call("/api/cms/logout", 200, "POST", {}, cookie);
  await call("/api/cms/session", 401, "GET", undefined, cookie);

  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport:{width:390,height:844} });
  const page = await context.newPage();
  await page.goto(base + "/request-demo");
  const accessibility = async (label) => {
    const scan = await new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]).analyze();
    assert.deepEqual(scan.violations.map((item) => ({ id:item.id, nodes:item.nodes.map((entry) => entry.target) })), [], label);
  };
  await accessibility("Demo form");
  await page.getByLabel("Business name").fill("CMS browser test café");
  await page.getByLabel("Contact person").fill("Test operator");
  await page.getByLabel("Email address").fill("demo-test@example.com");
  await page.getByLabel("Telephone / WhatsApp").fill("+94 77 123 4567");
  await page.getByLabel("Business type").selectOption("Café");
  await page.getByRole("main").getByRole("button", {name:"Request a Demo"}).click();
  await expect(page.getByRole("status")).toContainText("Your demo request was received.");
  const [[demo]] = await db.execute("SELECT business_name FROM demo_requests WHERE email=?", ["demo-test@example.com"]);
  assert.equal(demo.business_name, "CMS browser test café");

  await page.goto(base + "/admin");
  await expect(page.getByLabel("Email")).toBeVisible();
  await accessibility("CMS login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", {name:"Sign in"}).click();
  await expect(page.getByRole("heading", {name:"Overview"})).toBeVisible();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Mobile overview must fit the viewport.");
  await accessibility("CMS overview");
  const out = process.env.CHECK_OUTPUT || "test-results";
  await mkdir(out,{recursive:true});
  await page.screenshot({path:out + "/cms-mobile.png"});
  await page.setViewportSize({width:1440,height:950});
  await page.screenshot({path:out + "/cms-desktop.png"});
  await page.getByRole("button", {name:"Industry solutions",exact:true}).click();
  await page.getByRole("button", {name:/Restaurant POS built for dine-in service/}).click();
  await page.getByLabel("Page heading").fill("Restaurant POS with a published custom heading");
  await page.getByRole("button", {name:"Save draft"}).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  assert.ok(!(await (await call("/solutions/restaurants", 200)).text()).includes("with a published custom heading"));
  await page.getByRole("button", {name:"Publish",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("Published to the public website.");
  assert.match(await (await call("/solutions/restaurants", 200)).text(), /with a published custom heading/);
  await accessibility("CMS content editor");
  await page.getByRole("button", {name:"Lead inbox",exact:true}).click();
  await page.getByRole("button", {name:"Demo requests"}).click();
  await page.getByRole("button", {name:"CMS browser test café"}).click();
  await expect(page.getByLabel("Reply subject")).toBeVisible();
  if (process.env.CHECK_SMTP === "true") {
    await page.getByLabel("Reply message").fill("Thank you for your interest in SAIMS.");
    await page.getByRole("button", {name:"Send reply"}).click();
    await expect(page.getByRole("status")).toContainText("Reply accepted by the SMTP server.");
    await expect(page.getByText("Thank you for your interest in SAIMS.", {exact:true})).toBeVisible();
    const [[reply]] = await db.execute("SELECT state FROM cms_lead_replies WHERE kind='demo'");
    assert.equal(reply.state, "sent");
  }
  await page.getByRole("button", {name:/Account menu/}).click();
  await page.getByRole("button", {name:"Sign out"}).click();
  await expect(page.getByRole("button", {name:"Sign in"})).toBeVisible();
  if (process.env.CHECK_SMTP === "true") {
    for (let attempt=0; attempt<20; attempt++) {
      const [[state]] = await db.execute("SELECT state FROM cms_notifications WHERE lead_id=?", [contactId]);
      if (state.state === "sent") break;
      if (attempt === 19) throw new Error("SMTP accepted no durable notification.");
      await new Promise((resolve) => setTimeout(resolve,100));
    }
  }
  console.log("CMS API, draft isolation, publishing, race protection, roles, media, audits, deduplicated leads and Chromium workflows passed.");
} finally {
  await browser?.close();
  await db.end();
}
