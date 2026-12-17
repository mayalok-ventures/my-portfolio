-- Cloudflare D1 Schema for The Unfiltered Private Access Vault
-- Apply locally:   npx wrangler d1 execute portfolio-data --local --file=db/schema.sql
-- Apply remotely:  npx wrangler d1 execute portfolio-data --remote --file=db/schema.sql

CREATE TABLE IF NOT EXISTS vault_requests (
  id TEXT PRIMARY KEY,
  ref_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  profession TEXT NOT NULL,
  company TEXT NOT NULL,
  aadhaar_masked TEXT NOT NULL,
  aadhaar_encrypted TEXT NOT NULL,
  access_reason TEXT NOT NULL,
  consent_version TEXT NOT NULL,
  consent_accepted_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'revoked')) DEFAULT 'pending',
  code_salt TEXT,
  code_hash TEXT,
  custom_code_owner_copy TEXT,
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  approved_at TEXT,
  revoked_at TEXT,
  access_count INTEGER NOT NULL DEFAULT 0,
  last_accessed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_vault_requests_email ON vault_requests(lower(email));
CREATE INDEX IF NOT EXISTS idx_vault_requests_status ON vault_requests(status);
CREATE INDEX IF NOT EXISTS idx_vault_requests_ref ON vault_requests(ref_code);

CREATE TABLE IF NOT EXISTS vault_admin_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vault_audit_logs (
  id TEXT PRIMARY KEY,
  request_id TEXT,
  event_type TEXT NOT NULL,
  actor_email TEXT,
  detail TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_vault_audit_created ON vault_audit_logs(created_at);
