-- Apply after cms.sql. This migration is additive and can be rerun.
CREATE TABLE IF NOT EXISTS cms_media_variants (
  hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  target_width SMALLINT UNSIGNED NOT NULL,
  bytes MEDIUMBLOB NOT NULL,
  PRIMARY KEY (hash, target_width),
  CONSTRAINT cms_variant_media_fk FOREIGN KEY (hash) REFERENCES cms_media_bytes(hash) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cms_document_reviews (
  path VARCHAR(190) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  revision INT UNSIGNED NOT NULL,
  actor_id CHAR(36) NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT cms_review_document_fk FOREIGN KEY (path) REFERENCES cms_documents(path) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cms_document_revisions (
  path VARCHAR(190) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  content JSON NOT NULL,
  action ENUM('draft','review','publish','unpublish') NOT NULL,
  actor_id CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (path, revision),
  CONSTRAINT cms_history_document_fk FOREIGN KEY (path) REFERENCES cms_documents(path) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cms_lead_replies (
  id CHAR(36) PRIMARY KEY,
  kind ENUM('contact','demo') NOT NULL,
  lead_id CHAR(36) NOT NULL,
  actor_id CHAR(36) NULL,
  to_address VARCHAR(254) NOT NULL,
  subject VARCHAR(210) NOT NULL,
  body TEXT NOT NULL,
  state ENUM('sending','sent','failed','uncertain') NOT NULL,
  message_id VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME NULL,
  INDEX cms_reply_lead (kind, lead_id, created_at)
) ENGINE=InnoDB;
