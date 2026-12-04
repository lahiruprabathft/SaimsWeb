# MySQL setup

Import `schema.sql`, `seed.sql`, `cms.sql`, then `cms-studio.sql` into a dedicated, empty MySQL 8.0.16+ database. For an existing CMS database, back it up and apply only `cms-studio.sql`. If the database has the original schema and seed without the CMS, apply `cms.sql` first. The schema and initial seed are first-install scripts.

The site reads draft and published documents from `cms_documents`. On a fresh installation, the starter content is supplied by the public catalog in the app. The CMS takes over a document as soon as it is saved. The original lead, role, account, settings and audit tables are active.

See the project README for first administrator setup, server environment variables and deployment.
