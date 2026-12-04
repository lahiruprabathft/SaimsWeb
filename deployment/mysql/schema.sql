-- SAIMS marketing website & CMS — MySQL 8.0.16+
-- Run in an empty database selected by your hosting control panel.
-- This does not provision users, passwords, a server, or a working CMS.
SET NAMES utf8mb4;

CREATE TABLE roles (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(80) NOT NULL UNIQUE,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE permissions (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;
CREATE TABLE role_permissions (
 role_id CHAR(36) NOT NULL, permission_id CHAR(36) NOT NULL,
 PRIMARY KEY(role_id, permission_id),
 FOREIGN KEY(role_id) REFERENCES roles(id) ON DELETE CASCADE,
 FOREIGN KEY(permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE admin_profiles (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), email VARCHAR(254) NOT NULL UNIQUE,
 display_name VARCHAR(150) NOT NULL, password_hash VARCHAR(255) NOT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE admin_roles (
 admin_id CHAR(36) NOT NULL, role_id CHAR(36) NOT NULL,
 PRIMARY KEY(admin_id,role_id),
 FOREIGN KEY(admin_id) REFERENCES admin_profiles(id) ON DELETE CASCADE,
 FOREIGN KEY(role_id) REFERENCES roles(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE admin_sessions (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), admin_id CHAR(36) NOT NULL,
 token_hash CHAR(64) NOT NULL UNIQUE, expires_at DATETIME NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(admin_id) REFERENCES admin_profiles(id) ON DELETE CASCADE,
 INDEX sessions_expiry(expires_at)
) ENGINE=InnoDB;
CREATE TABLE media_files (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), title VARCHAR(255) NOT NULL,
 alt_text VARCHAR(500) NOT NULL DEFAULT '', storage_key VARCHAR(500) NOT NULL UNIQUE,
 public_url VARCHAR(1000) NOT NULL, mime_type VARCHAR(100) NOT NULL,
 size_bytes BIGINT UNSIGNED NOT NULL, uploaded_by CHAR(36),
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(uploaded_by) REFERENCES admin_profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE pages (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), title VARCHAR(255) NOT NULL,
 slug VARCHAR(190) NOT NULL UNIQUE, status ENUM('draft','published') NOT NULL DEFAULT 'draft',
 featured_image_id CHAR(36), seo_title VARCHAR(255), seo_description VARCHAR(500),
 canonical_url VARCHAR(1000), og_title VARCHAR(255), og_description VARCHAR(500),
 social_image_id CHAR(36), noindex BOOLEAN NOT NULL DEFAULT FALSE,
 published_at DATETIME, scheduled_at DATETIME, updated_by CHAR(36),
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(featured_image_id) REFERENCES media_files(id) ON DELETE SET NULL,
 FOREIGN KEY(social_image_id) REFERENCES media_files(id) ON DELETE SET NULL,
 FOREIGN KEY(updated_by) REFERENCES admin_profiles(id) ON DELETE SET NULL,
 INDEX pages_public(status,published_at)
) ENGINE=InnoDB;
CREATE TABLE page_sections (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), page_id CHAR(36) NOT NULL,
 section_type ENUM('hero','text_image','feature_grid','benefits','statistics','product_showcase','screenshot_showcase','module_cards','industry_solutions','implementation_steps','testimonials','faq','cta','rich_text','image_gallery') NOT NULL,
 content JSON NOT NULL, display_order INT UNSIGNED NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(page_id) REFERENCES pages(id) ON DELETE CASCADE,
 INDEX section_order(page_id,display_order)
) ENGINE=InnoDB;
CREATE TABLE modules (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(150) NOT NULL,
 slug VARCHAR(190) NOT NULL UNIQUE, short_description VARCHAR(500) NOT NULL,
 full_description JSON NOT NULL, status ENUM('Available','In Development','Planned') NOT NULL DEFAULT 'Planned',
 icon VARCHAR(100), featured_image_id CHAR(36), display_order INT UNSIGNED NOT NULL DEFAULT 0,
 seo_title VARCHAR(255), seo_description VARCHAR(500), published BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(featured_image_id) REFERENCES media_files(id) ON DELETE SET NULL,
 INDEX modules_public(published,display_order)
) ENGINE=InnoDB;
CREATE TABLE features (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(150) NOT NULL,
 slug VARCHAR(190) NOT NULL UNIQUE, short_description VARCHAR(500) NOT NULL,
 full_description JSON NOT NULL, icon VARCHAR(100), module_id CHAR(36),
 featured_image_id CHAR(36), display_order INT UNSIGNED NOT NULL DEFAULT 0,
 published BOOLEAN NOT NULL DEFAULT FALSE, seo_title VARCHAR(255), seo_description VARCHAR(500),
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(module_id) REFERENCES modules(id) ON DELETE SET NULL,
 FOREIGN KEY(featured_image_id) REFERENCES media_files(id) ON DELETE SET NULL,
 INDEX features_public(published,display_order)
) ENGINE=InnoDB;
CREATE TABLE blog_categories (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(150) NOT NULL,
 slug VARCHAR(190) NOT NULL UNIQUE, description TEXT
) ENGINE=InnoDB;
CREATE TABLE blog_tags (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(150) NOT NULL,
 slug VARCHAR(190) NOT NULL UNIQUE
) ENGINE=InnoDB;
CREATE TABLE blog_posts (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), title VARCHAR(255) NOT NULL,
 slug VARCHAR(190) NOT NULL UNIQUE, kind ENUM('blog','update') NOT NULL DEFAULT 'blog',
 excerpt VARCHAR(1000), content JSON NOT NULL, status ENUM('draft','published') NOT NULL DEFAULT 'draft',
 author_id CHAR(36), category_id CHAR(36), featured_image_id CHAR(36),
 featured BOOLEAN NOT NULL DEFAULT FALSE, seo_title VARCHAR(255), seo_description VARCHAR(500),
 focus_keywords VARCHAR(500), canonical_url VARCHAR(1000), og_title VARCHAR(255),
 og_description VARCHAR(500), social_image_id CHAR(36), noindex BOOLEAN NOT NULL DEFAULT FALSE,
 published_at DATETIME, scheduled_at DATETIME,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(author_id) REFERENCES admin_profiles(id) ON DELETE SET NULL,
 FOREIGN KEY(category_id) REFERENCES blog_categories(id) ON DELETE SET NULL,
 FOREIGN KEY(featured_image_id) REFERENCES media_files(id) ON DELETE SET NULL,
 FOREIGN KEY(social_image_id) REFERENCES media_files(id) ON DELETE SET NULL,
 INDEX blog_public(status,kind,published_at), FULLTEXT blog_search(title,excerpt)
) ENGINE=InnoDB;
CREATE TABLE blog_post_tags (
 post_id CHAR(36) NOT NULL, tag_id CHAR(36) NOT NULL,
 PRIMARY KEY(post_id,tag_id), FOREIGN KEY(post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
 FOREIGN KEY(tag_id) REFERENCES blog_tags(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE blog_related_posts (
 post_id CHAR(36) NOT NULL, related_post_id CHAR(36) NOT NULL,
 PRIMARY KEY(post_id,related_post_id), FOREIGN KEY(post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
 FOREIGN KEY(related_post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
 CHECK(post_id <> related_post_id)
) ENGINE=InnoDB;
CREATE TABLE demo_requests (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), business_name VARCHAR(200) NOT NULL,
 contact_name VARCHAR(150) NOT NULL, email VARCHAR(254) NOT NULL, phone VARCHAR(60) NOT NULL,
 business_type VARCHAR(100) NOT NULL, outlets SMALLINT UNSIGNED NOT NULL,
 current_system VARCHAR(255), interests JSON NOT NULL, message TEXT,
 status ENUM('New','Contacted','Qualified','Converted','Closed') NOT NULL DEFAULT 'New',
 internal_notes TEXT, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CHECK(outlets>=1), INDEX demo_status(status,created_at), INDEX demo_email(email)
) ENGINE=InnoDB;
CREATE TABLE contact_messages (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(150) NOT NULL,
 email VARCHAR(254) NOT NULL, subject VARCHAR(255) NOT NULL, message TEXT NOT NULL,
 status ENUM('New','In Progress','Responded','Closed') NOT NULL DEFAULT 'New',
 internal_notes TEXT, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX contact_status(status,created_at)
) ENGINE=InnoDB;
CREATE TABLE navigation_menus (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), name VARCHAR(150) NOT NULL,
 location VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;
CREATE TABLE navigation_items (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), menu_id CHAR(36) NOT NULL,
 parent_id CHAR(36), label VARCHAR(150) NOT NULL, url VARCHAR(1000) NOT NULL,
 display_order INT UNSIGNED NOT NULL DEFAULT 0, visible BOOLEAN NOT NULL DEFAULT TRUE,
 FOREIGN KEY(menu_id) REFERENCES navigation_menus(id) ON DELETE CASCADE,
 FOREIGN KEY(parent_id) REFERENCES navigation_items(id) ON DELETE CASCADE,
 INDEX nav_order(menu_id,display_order)
) ENGINE=InnoDB;
CREATE TABLE site_settings (
 setting_key VARCHAR(100) PRIMARY KEY, setting_value JSON NOT NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE redirects (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), source_path VARCHAR(190) NOT NULL UNIQUE,
 target_path VARCHAR(1000) NOT NULL, status_code SMALLINT UNSIGNED NOT NULL DEFAULT 301,
 active BOOLEAN NOT NULL DEFAULT TRUE, CHECK(status_code IN(301,302,307,308)),
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE audit_logs (
 id CHAR(36) PRIMARY KEY DEFAULT (UUID()), actor_id CHAR(36),
 action VARCHAR(150) NOT NULL, entity_type VARCHAR(100) NOT NULL,
 entity_id CHAR(36), details JSON, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(actor_id) REFERENCES admin_profiles(id) ON DELETE SET NULL,
 INDEX audit_actor(actor_id,created_at), INDEX audit_entity(entity_type,entity_id)
) ENGINE=InnoDB;
CREATE TABLE rate_limit_events (
 id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT, bucket_hash CHAR(64) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX rate_limit_bucket(bucket_hash,created_at)
) ENGINE=InnoDB;
