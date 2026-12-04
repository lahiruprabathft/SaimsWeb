# SAIMS Marketing Website

Server-rendered React and TanStack Start, with Nitro for Node.js, a MySQL-backed CMS at `/admin`, and an IIS release package. The marketing database is separate from the ERP and its tenant databases.

## Run it locally

Use Node.js 22.12 or newer. Node.js 24 is the tested runtime. Install Bun to use the supplied dependency lockfile.

```sh
bun install --frozen-lockfile
npm run build
npm start
```

Open http://localhost:3000. The built-in public content renders without MySQL. To use the CMS, copy `.env.example` to `.env`, fill in your local MySQL connection, import the SQL files, and create an account as described below. Use the exact URL in `PUBLIC_SITE_URL` when testing forms or the CMS. Changes to environment settings take effect after restart. To develop locally use `npm run dev`; check the final SSR behavior with the production build.

## Local MySQL authentication

If MySQL asks for an RSA public key during `caching_sha2_password` authentication, use the trusted public key from your **local** MySQL installation. In MySQL Workbench, run:

```sql
SELECT @@datadir AS data_directory,
       @@global.caching_sha2_password_public_key_path AS rsa_public_key_file;
```

If the result is `public_key.pem`, locate that file in the returned data directory. If Windows restricts access to the directory, copy **only** the public key to a file outside the project, in a folder you control. Add the actual path to your local `.env`. Use forward slashes on Windows.

```dotenv
MYSQL_HOST=127.0.0.1
MYSQL_TLS=false
MYSQL_SERVER_PUBLIC_KEY_FILE="C:/path/to/mysql/public_key.pem"
```

Restart `npm start` after changing the settings. The same connection settings apply to the website and the account setup command. The public key authenticates the password exchange for the loopback connection. Use verified TLS for hosted MySQL.

## Hosted MySQL certificate trust

Use the database hostname supplied by your hosting provider and set `MYSQL_TLS=true`. If Node reports a self-signed certificate in the chain, request the provider's MySQL TLS CA certificate or PEM bundle and the hostname covered by the server certificate. Save the bundle on the machine running SAIMS and set `MYSQL_TLS_CA_FILE` to its absolute path.

```dotenv
MYSQL_HOST=mysql.example.com
MYSQL_TLS=true
MYSQL_TLS_CA_FILE="C:/path/to/provider-mysql-ca.pem"
```

Set this in `Source/.env` when testing from your PC, or in `App_Data/site.env` on IIS. Update the path for each machine. The website and CMS account setup both verify the certificate chain and hostname. Before using the CMS against a hosted database, confirm that it has the SAIMS schema and seed.

## Set up MySQL and the first administrator

Use MySQL 8.0.16+ with InnoDB. Create a dedicated empty database through your hosting panel or MySQL Workbench. Select it and import these files in order.

1. `deployment/mysql/schema.sql`
2. `deployment/mysql/seed.sql`
3. `deployment/mysql/cms.sql`
4. `deployment/mysql/cms-studio.sql`

For an existing SAIMS CMS, back up the database and apply only `cms-studio.sql`. For an older database that has the original schema and seed without the CMS, apply `cms.sql` first. The new CMS manages versioned website documents in `cms_documents`. The included public catalog provides the initial website content. Editing legacy seed rows in `pages`, `features`, `modules` or `blog_posts` does not change the website. Leads, administrator roles, settings and audit history use the original tables.

Set `CMS_ACCOUNT_PASSWORD` in your local shell environment with a unique password of at least 14 characters. Use a local, protected prompt or environment file and remove the value after creating the account. The site's runtime environment does not need this variable.

```powershell
npm.cmd run cms:user -- create admin@example.com "SAIMS Admin" "Super Administrator"
```

For more staff, use the same command with the `Administrator`, `Content Manager` or `Editor` role. Use `npm run cms:user -- reset admin@example.com` for a password reset or `npm run cms:user -- disable admin@example.com` to revoke access. Both operations invalidate existing sessions. If you run these commands against the hosted database from your PC, use the connection values and access controls supplied by your host. Use a runtime MySQL account with the data permissions required by the app and a separate account for schema imports where your plan allows it.

## Using the CMS

- Open the matching content group, select a page and edit its heading, intro, body sections and SEO metadata. Add up to five images per body section or named placement. The first image fills the named placement and further images appear as a gallery. Cover and social images are edited separately. The preview tab shows the draft content, and the public page uses the published version.
- **Media library** accepts JPEG, PNG and WebP. Select up to 12 files per batch, each up to 6 MB and 16 megapixels. Add descriptive alt text. The CMS removes image metadata and stores optimized WebP up to 1,600 pixels on the longest edge, with 480- and 960-pixel alternatives where useful. Browsers can choose the appropriate size, and below-the-fold images load lazily.
- **Publishing** supports private drafts, submission for review, publishing, unpublishing and revision history. Publishing requires permission. Published articles and product updates appear in their listings and sitemap. Use **SEO overview** to review titles, descriptions, duplicate metadata, image tags and indexing settings. Google Search Console metrics are tracked separately in Google's tools.
- **Lead inbox** shows contact and demo submissions. Staff with lead access can change status, add private notes or send a reply from the configured SMTP sender. Set `SMTP_REPLY_TO` to the mailbox you monitor for responses. The inbox keeps outbound reply history and SMTP acceptance status. Replies from customers arrive at the reply-to mailbox.
- **Settings** controls the public tagline, footer description, email address and phone number. **Activity** records key changes. Staff with team-management permission can revoke another staff member's sessions.

## SmarterASP.NET IIS deployment

Build on Windows x64 with `bun install --frozen-lockfile` and `npm.cmd run build` so the bundle includes the Windows binaries used for image processing. Stage the compiled `.output` directory together with `App_Data`, `iis-start.cjs` and `web.config` from `deployment/iis`, then upload them to the website root. Use the bundle built for the host platform.

1. In the hosting control panel set up the website and SSL, and enable Node.js for the site. Use a Windows x64 Node runtime compatible with the build. If the default runtime is older, follow the host's [custom Node.js runtime instructions](https://www.smarterasp.net/support/kb/a2205/how-to-custom-nodejs-version-with-our-server.aspx).
2. Create `App_Data/site.env` from `App_Data/site.env.example` on the host. Set the website's exact HTTPS origin and MySQL values. Keep the environment file and credentials on the host. Verify that a request to `/App_Data/site.env` is denied. The launcher takes its port from IIS.
3. Import the MySQL scripts and create an administrator. Verify the homepage, one interior page, the image responses and `/admin` over HTTPS. Confirm the published version changes when you publish an edit, and verify the sitemap and canonical URLs use the live domain.
4. Publish your approved Privacy Policy and Terms in the CMS. Leave them excluded from search until ready. Turn on `LEADS_ENABLED=true` only once the privacy copy and contact details are ready. Configure SMTP for email notifications and staff replies. If SMTP fails, the app retains the saved submission and the pending notification remains available for retry.
5. Set `SEARCH_INDEXING=true` when you want the production site indexed. Staging defaults to blocked crawling and each page is configured for noindex. Submit the live sitemap in Google Search Console and measure field performance once the site receives traffic.

The package targets [SmarterASP.NET's Node IIS configuration](https://www.smarterasp.net/support/kb/a1970/quick-start-node_js.aspx). Production hosting, real SMTP relay, domain DNS and field Core Web Vitals must be verified against the live account.

## Verify a build

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
node scripts/check-site.mjs
```

`CHECK_BASE` points to the running site and `CHECK_ORIGIN` to the origin expected in canonical links. The audit checks every sitemap page plus the two policy pages. The browser run measures a cold cache at three widths for sample pages. The mobile sample uses 150 ms latency, approximately 1.6 Mbps download and 4× CPU slowdown. Set `CHECK_BROWSER=false` to run only HTTP checks, or use `CHROMIUM_PATH` to specify a local binary.

`scripts/check-cms.mjs` requires a disposable MySQL database with a name starting in `saims_test`, forms enabled, and throwaway administrator and Editor accounts. It leaves test records in that database. Set `CHECK_ADMIN_EMAIL`, `CHECK_EDITOR_EMAIL`, and `CHECK_ADMIN_PASSWORD` (the same test-only password for both accounts). Use a local SMTP test sink and set `CHECK_SMTP=true` to include delivery verification.

For database housekeeping, periodically remove expired rows from `cms_rate_limits` and `admin_sessions`, back up the website database including uploaded media, and manage the retention of submitted leads according to your published policy. SMTP relay credentials remain server-side.

## Replace the marketing assets

The editable images and introduction video are in `public/marketing-assets`. Replace a file using the same filename and format, then rebuild. These are the main replacement points.

| Asset | File | Suggested dimensions |
| --- | --- | --- |
| POS product screenshot | `pos-interface-demo.webp` | 768 × 512 |
| Feature cards | `feature-*.webp` | 448 × 320 |
| Module cards | `module-*.webp` | 448 × 320 |
| About photography | `about-*.webp` | 768 × 512 |
| Implementation photo | `implementation-training.webp` | 448 × 320 |
| Intro video, poster and captions | `saims-introduction-demo.mp4`, `saims-video-poster.webp`, `saims-introduction-demo.vtt` | 16:9 |

Keep photos compressed as WebP. If the new POS image is a real screenshot, update the description and caption in `src/lib/marketing-assets.ts` and `src/components/saims-site.tsx`. When changing the video, update its transcript in `src/lib/marketing-assets.ts` and replace the WebVTT captions. The player requests the MP4 only after the visitor presses play.

Published CMS cover selections still apply to their pages. To choose one of the new images for a previously published page, select it under **Cover image** and publish the change.
