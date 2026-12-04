-- Apply after schema.sql and seed.sql. MySQL 8.0.16+.
CREATE TABLE IF NOT EXISTS cms_documents (
  path VARCHAR(190) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  draft JSON NOT NULL,
  published JSON NULL,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  published_at DATETIME NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cms_media_bytes (
  hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  mime VARCHAR(32) NOT NULL,
  bytes MEDIUMBLOB NOT NULL,
  width SMALLINT UNSIGNED NOT NULL,
  height SMALLINT UNSIGNED NOT NULL,
  alt VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cms_rate_limits (
  bucket CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  expires_at DATETIME NOT NULL,
  INDEX expires_idx (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cms_notifications (
  lead_id CHAR(36) PRIMARY KEY,
  kind ENUM('contact','demo') NOT NULL,
  state ENUM('pending','sending','sent') NOT NULL DEFAULT 'pending',
  claimed_at DATETIME NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX notification_state (state, created_at)
) ENGINE=InnoDB;
