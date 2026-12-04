# MySQL setup

Import `schema.sql`, `seed.sql`, then `cms.sql` into a dedicated, empty MySQL 8.0.16+ database. For an existing install that already has the original schema and seed, back it up and import only `cms.sql`. The schema and initial seed are first-install scripts.

The site reads draft and published documents from `cms_documents`. On a fresh installation, the starter content is supplied by the public catalog in the app. The CMS takes over a document as soon as it is saved. The original lead, role, account, settings and audit tables are active.

See the project README for first administrator setup, server environment variables and deployment.
