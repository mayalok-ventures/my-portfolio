// Cloudflare Pages Functions API for Edition 03 ("The Unfiltered") Access Vault
// Handles /api/vault/* backed by Cloudflare D1 (`DB` binding -> portfolio-data)

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = unknown>(): Promise<{ success: boolean; results?: T[]; meta?: Record<string, unknown> }>;
  all<T = Record<string, unknown>>(): Promise<{ success: boolean; results: T[]; meta?: Record<string, unknown> }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  exec(query: string): Promise<unknown>;
}

export interface VaultEnv {
  DB?: D1Database;
  ADMIN_SESSION_SECRET?: string;
}

export interface PagesEventContext {
  request: Request;
  env: VaultEnv;
  params: Record<string, string | string[]>;
}

export type VaultRequestStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export interface VaultRequestDto {
  id: string;
  refCode: string;
  fullName: string;
  mobile: string;
  email: string;
  profession: string;
  company: string;
  aadhaar: string;
  accessReason: string;
  consentAcceptedAt: string | null;
  consentVersion: string;
  status: VaultRequestStatus;
  customCodeSalt?: string;
  customCodeHash?: string;
  customCodeOwnerCopy?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  revokedAt?: string;
  accessCount: number;
  lastAccessedAt?: string;
}

interface DbVaultRequestRow {
  id: string;
  ref_code: string;
  full_name: string;
  mobile: string;
  email: string;
  profession: string;
  company: string;
  aadhaar_masked: string;
  aadhaar_encrypted: string;
  access_reason: string;
  consent_version: string;
  consent_accepted_at: string | null;
  status: VaultRequestStatus;
  code_salt: string | null;
  code_hash: string | null;
  custom_code_owner_copy: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  revoked_at: string | null;
  access_count: number;
  last_accessed_at: string | null;
}

const LEGAL_CONSENT_VERSION = '2026.1-NDA-IND';
const ADMIN_SALT = 'kps-vault-admin-v1::';
const DEFAULT_ADMIN_DIGEST = '4da7922636154a4cd26d3fc0fb8586b14e09cc97984a0a0f28162f768ecccbf2';
const ADMIN_COOKIE_NAME = 'kps_admin_session';
const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

let schemaBootstrapped = false;

const NO_STORE_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...NO_STORE_HEADERS,
      ...(extraHeaders || {}),
    },
  });
}

function normalizeDigits(raw: string): string {
  return String(raw || '').replace(/\D+/g, '');
}

function maskAadhaar(raw: string): string {
  const digits = normalizeDigits(raw);
  if (digits.length < 4) return 'Not provided';
  return `XXXX XXXX ${digits.slice(-4)}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function validateAccessReason(raw: string): {
  ok: boolean;
  chars: number;
  words: number;
  error?: string;
} {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ');
  const chars = cleaned.length;
  const words = cleaned ? cleaned.split(' ').length : 0;
  if (chars < 60 || words < 10) {
    return {
      ok: false,
      chars,
      words,
      error: `Please write a proper detailed reason (more than 1 line — minimum 60 characters and 10 words; currently ${chars} chars, ${words} words).`,
    };
  }
  return { ok: true, chars, words };
}

function randomHex(bytesLen = 8): string {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeRefCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `KPS-VLT-${suffix}`;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padLen = (4 - (b64.length % 4)) % 4;
  const standard = b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const bin = atob(standard);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function signHmac(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaBootstrapped) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS vault_requests (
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
    )`,
    `CREATE INDEX IF NOT EXISTS idx_vault_requests_email ON vault_requests(lower(email))`,
    `CREATE INDEX IF NOT EXISTS idx_vault_requests_status ON vault_requests(status)`,
    `CREATE INDEX IF NOT EXISTS idx_vault_requests_ref ON vault_requests(ref_code)`,
    `CREATE TABLE IF NOT EXISTS vault_admin_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS vault_audit_logs (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      event_type TEXT NOT NULL,
      actor_email TEXT,
      detail TEXT,
      ip_hash TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_vault_audit_created ON vault_audit_logs(created_at)`,
  ];

  for (const sql of statements) {
    await db.prepare(sql).run();
  }

  // Upgrade older tables created from initial schema without custom_code_owner_copy
  try {
    await db.prepare(`ALTER TABLE vault_requests ADD COLUMN custom_code_owner_copy TEXT`).run();
  } catch {
    // Column already exists — safe to ignore
  }

  schemaBootstrapped = true;
}

export function resetSchemaBootstrapForTests(): void {
  schemaBootstrapped = false;
}

async function getAdminDigest(db: D1Database): Promise<string> {
  try {
    const row = await db
      .prepare(`SELECT password_hash FROM vault_admin_config WHERE id = 1`)
      .first<{ password_hash?: string }>();
    if (row?.password_hash && row.password_hash.length === 64) {
      return row.password_hash;
    }
  } catch {
    // Fallback to default digest
  }
  return DEFAULT_ADMIN_DIGEST;
}

async function getSessionSigningKey(db: D1Database, env: VaultEnv): Promise<string> {
  const adminDigest = await getAdminDigest(db);
  return `${env.ADMIN_SESSION_SECRET || 'kps-vault-edge-key'}::${adminDigest}`;
}

async function createAdminToken(db: D1Database, env: VaultEnv): Promise<string> {
  const now = Date.now();
  const payload = toBase64Url(
    JSON.stringify({
      sub: 'owner',
      iat: now,
      exp: now + ADMIN_SESSION_TTL_MS,
      nonce: randomHex(6),
    })
  );
  const sig = await signHmac(payload, await getSessionSigningKey(db, env));
  return `${payload}.${sig}`;
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

async function verifyAdminAuth(request: Request, db: D1Database, env: VaultEnv): Promise<boolean> {
  const authHeader = request.headers.get('Authorization') || '';
  let token = '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    const cookies = parseCookies(request.headers.get('Cookie'));
    token = cookies[ADMIN_COOKIE_NAME] || '';
  }
  if (!token) return false;

  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const expectedSig = await signHmac(payloadB64, await getSessionSigningKey(db, env));
  if (!timingSafeEqual(sig, expectedSig)) return false;

  try {
    const decoded = JSON.parse(fromBase64Url(payloadB64)) as { sub?: string; exp?: number };
    if (decoded.sub !== 'owner') return false;
    if (!decoded.exp || Date.now() > decoded.exp) return false;
    return true;
  } catch {
    return false;
  }
}

function buildAdminCookie(token: string, request: Request, maxAgeSec: number): string {
  const url = new URL(request.url);
  const isHttps = url.protocol === 'https:';
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function mapRowToDto(row: DbVaultRequestRow, includePrivateSecrets: boolean): VaultRequestDto {
  return {
    id: row.id,
    refCode: row.ref_code,
    fullName: row.full_name,
    mobile: row.mobile,
    email: row.email,
    profession: row.profession,
    company: row.company,
    aadhaar: includePrivateSecrets ? row.aadhaar_encrypted || '' : row.aadhaar_masked,
    accessReason: row.access_reason,
    consentAcceptedAt: row.consent_accepted_at,
    consentVersion: row.consent_version,
    status: row.status,
    ...(includePrivateSecrets
      ? {
          customCodeSalt: row.code_salt || undefined,
          customCodeHash: row.code_hash || undefined,
          customCodeOwnerCopy: row.custom_code_owner_copy || undefined,
          adminNote: row.admin_note || undefined,
        }
      : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    approvedAt: row.approved_at || undefined,
    revokedAt: row.revoked_at || undefined,
    accessCount: Number(row.access_count || 0),
    lastAccessedAt: row.last_accessed_at || undefined,
  };
}

async function getClientIpHash(request: Request): Promise<string> {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  if (ip === 'unknown') return 'unknown';
  return (await sha256Hex(`ip::${ip}`)).slice(0, 16);
}

async function writeAuditLog(
  db: D1Database,
  request: Request,
  eventType: string,
  requestId: string | null,
  actorEmail: string | null,
  detail: string
): Promise<void> {
  try {
    const id = randomHex(10);
    const ipHash = await getClientIpHash(request);
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO vault_audit_logs (id, request_id, event_type, actor_email, detail, ip_hash, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
      )
      .bind(id, requestId, eventType, actorEmail, detail, ipHash, now)
      .run();
  } catch {
    // Non-fatal audit logging failure
  }
}

async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export async function handleVaultRequest(request: Request, env: VaultEnv): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const subPath = url.pathname.replace(/^\/api\/vault\/?/i, '').replace(/\/+$/, '');

  // Health endpoint works even when DB binding is absent so UI can distinguish unbound vs dev
  if (method === 'GET' && subPath === 'health') {
    if (!env.DB) {
      return jsonResponse(
        {
          ok: false,
          mode: 'd1-unbound',
          dbBound: false,
          error: 'Cloudflare D1 binding "DB" (portfolio-data) is not connected in Pages Settings.',
        },
        503
      );
    }
    try {
      await ensureSchema(env.DB);
      await env.DB.prepare('SELECT 1 AS ok').first();
      return jsonResponse({
        ok: true,
        mode: 'cloudflare-d1',
        dbBound: true,
      });
    } catch (err) {
      return jsonResponse(
        {
          ok: false,
          mode: 'd1-unbound',
          dbBound: false,
          error: `D1 initialization failed: ${err instanceof Error ? err.message : String(err)}`,
        },
        503
      );
    }
  }

  if (!env.DB) {
    return jsonResponse(
      {
        ok: false,
        mode: 'd1-unbound',
        error:
          'Database binding "DB" is not attached to this Cloudflare Pages deployment. Bind D1 database "portfolio-data" as variable "DB" in Cloudflare Dashboard.',
      },
      503
    );
  }

  const db = env.DB;
  await ensureSchema(db);

  // ---------------------------------------------------------------------------
  // PUBLIC ENDPOINTS
  // ---------------------------------------------------------------------------

  // POST /api/vault/requests — submit access request
  if (method === 'POST' && subPath === 'requests') {
    const body = await readJsonBody<{
      fullName?: string;
      mobile?: string;
      email?: string;
      profession?: string;
      company?: string;
      aadhaar?: string;
      accessReason?: string;
      consentVersion?: string;
      consentAcceptedAt?: string;
    }>(request);

    if (!body) {
      return jsonResponse({ ok: false, error: 'Invalid JSON request payload.' }, 400);
    }

    const fullName = String(body.fullName || '').trim();
    const mobile = String(body.mobile || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const mobileDigits = normalizeDigits(mobile);
    const profession = String(body.profession || '').trim();
    const company = String(body.company || '').trim();
    const aadhaarDigits = normalizeDigits(body.aadhaar || '');
    const accessReason = String(body.accessReason || '').trim();
    const reasonCheck = validateAccessReason(accessReason);
    const consentAcceptedAt = String(body.consentAcceptedAt || '').trim();
    const consentVersion = String(body.consentVersion || LEGAL_CONSENT_VERSION).trim();

    if (fullName.length < 2) {
      return jsonResponse({ ok: false, error: 'Please enter your full legal name.' }, 400);
    }
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      return jsonResponse({ ok: false, error: 'Enter a valid 10–15 digit mobile number.' }, 400);
    }
    if (!isValidEmail(email)) {
      return jsonResponse({ ok: false, error: 'Enter a valid email address.' }, 400);
    }
    if (profession.length < 2) {
      return jsonResponse({ ok: false, error: 'Enter your working profession.' }, 400);
    }
    if (company.length < 2) {
      return jsonResponse({ ok: false, error: 'Enter your company or organization name.' }, 400);
    }
    if (aadhaarDigits.length !== 12) {
      return jsonResponse({ ok: false, error: 'Aadhaar Number must contain exactly 12 digits.' }, 400);
    }
    if (!reasonCheck.ok) {
      return jsonResponse({ ok: false, error: reasonCheck.error }, 400);
    }
    if (!consentAcceptedAt) {
      return jsonResponse({ ok: false, error: 'Legal confidentiality agreement must be accepted first.' }, 400);
    }

    const existing = await db
      .prepare(`SELECT id, ref_code, status FROM vault_requests WHERE lower(email) = ?1 LIMIT 1`)
      .bind(email)
      .first<{ id: string; ref_code: string; status: VaultRequestStatus }>();

    if (existing) {
      if (existing.status === 'pending') {
        return jsonResponse(
          {
            ok: false,
            error: `An identity verification request (${existing.ref_code}) for this email is already pending owner approval.`,
          },
          409
        );
      }
      if (existing.status === 'approved') {
        return jsonResponse(
          {
            ok: false,
            error: 'This email is already approved. Switch to "Enter Access Code" to unlock.',
          },
          409
        );
      }
      // Replace rejected or revoked dossier so visitor can re-apply
      await db.prepare(`DELETE FROM vault_requests WHERE id = ?1`).bind(existing.id).run();
    }

    const id = randomHex(12);
    const refCode = makeRefCode();
    const now = new Date().toISOString();
    const aadhaarMasked = maskAadhaar(aadhaarDigits);

    await db
      .prepare(
        `INSERT INTO vault_requests (
          id, ref_code, full_name, mobile, email, profession, company,
          aadhaar_masked, aadhaar_encrypted, access_reason,
          consent_version, consent_accepted_at, status,
          created_at, updated_at, access_count
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'pending', ?13, ?14, 0)`
      )
      .bind(
        id,
        refCode,
        fullName,
        mobile,
        email,
        profession,
        company,
        aadhaarMasked,
        aadhaarDigits,
        accessReason,
        consentVersion,
        consentAcceptedAt,
        now,
        now
      )
      .run();

    await writeAuditLog(db, request, 'request_submitted', id, email, `Submitted ${refCode}`);

    const created = await db
      .prepare(`SELECT * FROM vault_requests WHERE id = ?1 LIMIT 1`)
      .bind(id)
      .first<DbVaultRequestRow>();

    return jsonResponse(
      { ok: true, data: created ? mapRowToDto(created, false) : null },
      201
    );
  }

  // GET /api/vault/status?email=... — minimal consent/status lookup (no PII exposed)
  if (method === 'GET' && subPath === 'status') {
    const email = (url.searchParams.get('email') || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      return jsonResponse({ ok: true, data: null });
    }
    const row = await db
      .prepare(`SELECT status, consent_accepted_at FROM vault_requests WHERE lower(email) = ?1 LIMIT 1`)
      .bind(email)
      .first<{ status: VaultRequestStatus; consent_accepted_at: string | null }>();

    if (!row) {
      return jsonResponse({ ok: true, data: null });
    }
    return jsonResponse({
      ok: true,
      data: {
        status: row.status,
        needsConsent: row.status === 'approved' && !row.consent_accepted_at,
      },
    });
  }

  // POST /api/vault/unlock — verify approved email + custom code + NDA reaffirmation
  if (method === 'POST' && subPath === 'unlock') {
    const body = await readJsonBody<{
      email?: string;
      customCode?: string;
      consentReaffirmed?: boolean;
      consentTimestamp?: string;
    }>(request);

    const email = String(body?.email || '').trim().toLowerCase();
    const customCode = String(body?.customCode || '').trim();
    const consentReaffirmed = Boolean(body?.consentReaffirmed);
    const consentTimestamp = body?.consentTimestamp || new Date().toISOString();

    if (!isValidEmail(email) || !customCode) {
      return jsonResponse(
        { ok: false, error: 'Enter both your approved email ID and private access code.' },
        400
      );
    }
    if (!consentReaffirmed) {
      return jsonResponse(
        {
          ok: false,
          error: 'You must accept and reaffirm the Legal Confidentiality & Non-Disclosure Agreement.',
        },
        400
      );
    }

    const row = await db
      .prepare(`SELECT * FROM vault_requests WHERE lower(email) = ?1 LIMIT 1`)
      .bind(email)
      .first<DbVaultRequestRow>();

    if (!row || row.status !== 'approved' || !row.code_salt || !row.code_hash) {
      await writeAuditLog(db, request, 'unlock_denied', row?.id || null, email, 'Not approved');
      return jsonResponse(
        { ok: false, error: 'Invalid email or access is not currently approved.' },
        401
      );
    }

    const candidateHash = await sha256Hex(`${row.code_salt}::${row.email}::${customCode}`);
    if (!timingSafeEqual(candidateHash, row.code_hash)) {
      await writeAuditLog(db, request, 'unlock_wrong_code', row.id, email, 'Wrong code');
      return jsonResponse({ ok: false, error: 'Incorrect access code.' }, 401);
    }

    const now = new Date().toISOString();
    const consentAt = row.consent_accepted_at || consentTimestamp || now;
    const nextCount = Number(row.access_count || 0) + 1;

    await db
      .prepare(
        `UPDATE vault_requests
         SET consent_accepted_at = ?1, access_count = ?2, last_accessed_at = ?3, updated_at = ?3
         WHERE id = ?4`
      )
      .bind(consentAt, nextCount, now, row.id)
      .run();

    await writeAuditLog(db, request, 'unlock_success', row.id, row.email, `Unlock #${nextCount}`);

    return jsonResponse({
      ok: true,
      data: {
        requestId: row.id,
        refCode: row.ref_code,
        email: row.email,
        fullName: row.full_name,
        codeHash: row.code_hash,
        unlockedAt: now,
        consentReaffirmedAt: consentTimestamp || now,
      },
    });
  }

  // POST /api/vault/session/verify — validate active session still approved
  if (method === 'POST' && subPath === 'session/verify') {
    const body = await readJsonBody<{
      requestId?: string;
      email?: string;
      codeHash?: string;
    }>(request);

    if (!body?.requestId || !body?.email || !body?.codeHash) {
      return jsonResponse({ ok: true, valid: false });
    }

    const row = await db
      .prepare(
        `SELECT status, code_hash FROM vault_requests WHERE id = ?1 AND lower(email) = ?2 LIMIT 1`
      )
      .bind(String(body.requestId), String(body.email).trim().toLowerCase())
      .first<{ status: VaultRequestStatus; code_hash: string | null }>();

    const valid = Boolean(
      row && row.status === 'approved' && row.code_hash && timingSafeEqual(row.code_hash, String(body.codeHash))
    );
    return jsonResponse({ ok: true, valid });
  }

  // POST /api/vault/admin/login — verify owner credentials & issue signed token + cookie
  if (method === 'POST' && subPath === 'admin/login') {
    const body = await readJsonBody<{ username?: string; password?: string }>(request);
    const username = String(body?.username || '').trim();
    const password = String(body?.password || '');

    if (!username || !password) {
      return jsonResponse({ ok: false, error: 'Username and password are required.' }, 400);
    }

    const candidate = await sha256Hex(`${ADMIN_SALT}${username}::${password}`);
    const expected = await getAdminDigest(db);
    if (!timingSafeEqual(candidate, expected)) {
      await writeAuditLog(db, request, 'admin_login_failed', null, username, 'Bad credentials');
      return jsonResponse({ ok: false, error: 'Invalid admin credentials.' }, 401);
    }

    const token = await createAdminToken(db, env);
    await writeAuditLog(db, request, 'admin_login_success', null, username, 'Owner authenticated');

    return jsonResponse(
      { ok: true, token },
      200,
      { 'Set-Cookie': buildAdminCookie(token, request, ADMIN_SESSION_TTL_MS / 1000) }
    );
  }

  // POST /api/vault/admin/logout
  if (method === 'POST' && subPath === 'admin/logout') {
    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': buildAdminCookie('', request, 0) }
    );
  }

  // ---------------------------------------------------------------------------
  // PROTECTED OWNER ADMIN ENDPOINTS
  // ---------------------------------------------------------------------------
  if (subPath.startsWith('admin')) {
    const authed = await verifyAdminAuth(request, db, env);
    if (!authed) {
      return jsonResponse({ ok: false, error: 'Admin authentication required.' }, 401);
    }

    // GET /api/vault/admin/requests
    if (method === 'GET' && subPath === 'admin/requests') {
      const res = await db
        .prepare(`SELECT * FROM vault_requests ORDER BY created_at DESC`)
        .all<DbVaultRequestRow>();
      const requests = (res.results || []).map((r) => mapRowToDto(r, true));
      return jsonResponse({ ok: true, requests });
    }

    // POST /api/vault/admin/direct-grant
    if (method === 'POST' && subPath === 'admin/direct-grant') {
      const body = await readJsonBody<{
        fullName?: string;
        email?: string;
        mobile?: string;
        profession?: string;
        company?: string;
        aadhaar?: string;
        customCode?: string;
        adminNote?: string;
      }>(request);

      const fullName = String(body?.fullName || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const customCode = String(body?.customCode || '').trim();

      if (fullName.length < 2) {
        return jsonResponse({ ok: false, error: 'Full name is required.' }, 400);
      }
      if (!isValidEmail(email)) {
        return jsonResponse({ ok: false, error: 'Valid email is required.' }, 400);
      }
      if (customCode.length < 4) {
        return jsonResponse(
          { ok: false, error: 'Custom access code must be at least 4 characters long.' },
          400
        );
      }

      await db.prepare(`DELETE FROM vault_requests WHERE lower(email) = ?1`).bind(email).run();

      const id = randomHex(12);
      const refCode = makeRefCode();
      const salt = randomHex(8);
      const codeHash = await sha256Hex(`${salt}::${email}::${customCode}`);
      const now = new Date().toISOString();
      const aadhaarDigits = normalizeDigits(body?.aadhaar || '');
      const aadhaarMasked = maskAadhaar(aadhaarDigits);

      await db
        .prepare(
          `INSERT INTO vault_requests (
            id, ref_code, full_name, mobile, email, profession, company,
            aadhaar_masked, aadhaar_encrypted, access_reason,
            consent_version, consent_accepted_at, status,
            code_salt, code_hash, custom_code_owner_copy, admin_note,
            created_at, updated_at, approved_at, access_count
          ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, NULL, 'approved', ?12, ?13, ?14, ?15, ?16, ?16, ?16, 0)`
        )
        .bind(
          id,
          refCode,
          fullName,
          body?.mobile?.trim() || 'Direct Owner Grant',
          email,
          body?.profession?.trim() || 'Invited Reader',
          body?.company?.trim() || 'Private Invitation',
          aadhaarMasked,
          aadhaarDigits,
          'Direct owner invitation',
          LEGAL_CONSENT_VERSION,
          salt,
          codeHash,
          customCode,
          body?.adminNote?.trim() || null,
          now
        )
        .run();

      await writeAuditLog(db, request, 'admin_direct_grant', id, email, `Direct grant ${refCode}`);

      const row = await db
        .prepare(`SELECT * FROM vault_requests WHERE id = ?1 LIMIT 1`)
        .bind(id)
        .first<DbVaultRequestRow>();
      return jsonResponse({ ok: true, data: row ? mapRowToDto(row, true) : null }, 201);
    }

    // POST /api/vault/admin/credentials
    if (method === 'POST' && subPath === 'admin/credentials') {
      const body = await readJsonBody<{
        currentUsername?: string;
        currentPassword?: string;
        newUsername?: string;
        newPassword?: string;
      }>(request);

      const curUser = String(body?.currentUsername || '').trim();
      const curPass = String(body?.currentPassword || '');
      const newUser = String(body?.newUsername || '').trim();
      const newPass = String(body?.newPassword || '');

      if (!curUser || !curPass) {
        return jsonResponse({ ok: false, error: 'Current username and password are required.' }, 400);
      }
      if (newUser.length < 3) {
        return jsonResponse({ ok: false, error: 'New username must be at least 3 characters.' }, 400);
      }
      if (newPass.length < 8) {
        return jsonResponse({ ok: false, error: 'New password must be at least 8 characters.' }, 400);
      }

      const curDigest = await sha256Hex(`${ADMIN_SALT}${curUser}::${curPass}`);
      const expected = await getAdminDigest(db);
      if (!timingSafeEqual(curDigest, expected)) {
        return jsonResponse({ ok: false, error: 'Current username or password did not match.' }, 401);
      }

      const nextDigest = await sha256Hex(`${ADMIN_SALT}${newUser}::${newPass}`);
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO vault_admin_config (id, username, password_salt, password_hash, updated_at)
           VALUES (1, ?1, ?2, ?3, ?4)
           ON CONFLICT(id) DO UPDATE SET
             username = excluded.username,
             password_salt = excluded.password_salt,
             password_hash = excluded.password_hash,
             updated_at = excluded.updated_at`
        )
        .bind(newUser, ADMIN_SALT, nextDigest, now)
        .run();

      const freshToken = await createAdminToken(db, env);
      await writeAuditLog(db, request, 'admin_credentials_rotated', null, newUser, 'Updated admin login');
      return jsonResponse(
        { ok: true, token: freshToken },
        200,
        { 'Set-Cookie': buildAdminCookie(freshToken, request, ADMIN_SESSION_TTL_MS / 1000) }
      );
    }

    // GET /api/vault/admin/backup
    if (method === 'GET' && subPath === 'admin/backup') {
      const res = await db
        .prepare(`SELECT * FROM vault_requests ORDER BY created_at DESC`)
        .all<DbVaultRequestRow>();
      const requests = (res.results || []).map((r) => mapRowToDto(r, true));
      return jsonResponse({
        ok: true,
        backup: {
          version: '1.0',
          exportedAt: new Date().toISOString(),
          requests,
        },
      });
    }

    // POST /api/vault/admin/backup
    if (method === 'POST' && subPath === 'admin/backup') {
      const body = await readJsonBody<{ requests?: VaultRequestDto[] } | VaultRequestDto[]>(request);
      const items = Array.isArray(body) ? body : body?.requests;
      if (!Array.isArray(items)) {
        return jsonResponse(
          { ok: false, error: 'Invalid backup JSON format. Expected an array or { requests }.' },
          400
        );
      }

      let imported = 0;
      for (const item of items) {
        if (!item?.id || !item?.email || !item?.refCode) continue;
        const now = new Date().toISOString();
        const aadhaarDigits = normalizeDigits(item.aadhaar || '');
        const aadhaarMasked = aadhaarDigits ? maskAadhaar(aadhaarDigits) : item.aadhaar || 'Not provided';

        await db
          .prepare(
            `INSERT INTO vault_requests (
              id, ref_code, full_name, mobile, email, profession, company,
              aadhaar_masked, aadhaar_encrypted, access_reason,
              consent_version, consent_accepted_at, status,
              code_salt, code_hash, custom_code_owner_copy, admin_note,
              created_at, updated_at, approved_at, revoked_at, access_count, last_accessed_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23)
            ON CONFLICT(id) DO UPDATE SET
              status = excluded.status,
              code_salt = excluded.code_salt,
              code_hash = excluded.code_hash,
              custom_code_owner_copy = excluded.custom_code_owner_copy,
              admin_note = excluded.admin_note,
              updated_at = excluded.updated_at,
              approved_at = excluded.approved_at,
              revoked_at = excluded.revoked_at`
          )
          .bind(
            String(item.id),
            String(item.refCode),
            String(item.fullName || 'Unknown'),
            String(item.mobile || ''),
            String(item.email).trim().toLowerCase(),
            String(item.profession || ''),
            String(item.company || ''),
            aadhaarMasked,
            aadhaarDigits || String(item.aadhaar || ''),
            String(item.accessReason || ''),
            String(item.consentVersion || LEGAL_CONSENT_VERSION),
            item.consentAcceptedAt || null,
            item.status || 'pending',
            item.customCodeSalt || null,
            item.customCodeHash || null,
            item.customCodeOwnerCopy || null,
            item.adminNote || null,
            item.createdAt || now,
            item.updatedAt || now,
            item.approvedAt || null,
            item.revokedAt || null,
            Number(item.accessCount || 0),
            item.lastAccessedAt || null
          )
          .run();
        imported += 1;
      }

      await writeAuditLog(db, request, 'admin_backup_restored', null, null, `Restored ${imported} rows`);
      return jsonResponse({ ok: true, data: { count: imported } });
    }

    // Dynamic request item routes: /api/vault/admin/requests/:id(/approve|/revoke|/reject)
    const itemMatch = subPath.match(/^admin\/requests\/([^/]+)(?:\/(approve|revoke|reject))?$/);
    if (itemMatch) {
      const reqId = decodeURIComponent(itemMatch[1]);
      const action = itemMatch[2];

      const existing = await db
        .prepare(`SELECT * FROM vault_requests WHERE id = ?1 LIMIT 1`)
        .bind(reqId)
        .first<DbVaultRequestRow>();

      if (!existing) {
        return jsonResponse({ ok: false, error: 'Request record not found.' }, 404);
      }

      if (method === 'POST' && action === 'approve') {
        const body = await readJsonBody<{ customCode?: string; adminNote?: string }>(request);
        const customCode = String(body?.customCode || '').trim();
        if (customCode.length < 4) {
          return jsonResponse(
            { ok: false, error: 'Custom access code must be at least 4 characters long.' },
            400
          );
        }

        const salt = randomHex(8);
        const codeHash = await sha256Hex(`${salt}::${existing.email}::${customCode}`);
        const now = new Date().toISOString();
        const note = body?.adminNote?.trim() || existing.admin_note || null;

        await db
          .prepare(
            `UPDATE vault_requests
             SET status = 'approved', code_salt = ?1, code_hash = ?2, custom_code_owner_copy = ?3,
                 admin_note = ?4, approved_at = ?5, revoked_at = NULL, updated_at = ?5
             WHERE id = ?6`
          )
          .bind(salt, codeHash, customCode, note, now, reqId)
          .run();

        await writeAuditLog(db, request, 'request_approved', reqId, existing.email, `Approved ${existing.ref_code}`);
        const updated = await db
          .prepare(`SELECT * FROM vault_requests WHERE id = ?1 LIMIT 1`)
          .bind(reqId)
          .first<DbVaultRequestRow>();
        return jsonResponse({ ok: true, data: updated ? mapRowToDto(updated, true) : null });
      }

      if (method === 'POST' && action === 'revoke') {
        const body = await readJsonBody<{ adminNote?: string }>(request);
        const now = new Date().toISOString();
        const note = body?.adminNote?.trim() || existing.admin_note || null;

        await db
          .prepare(
            `UPDATE vault_requests
             SET status = 'revoked', code_salt = NULL, code_hash = NULL, custom_code_owner_copy = NULL,
                 admin_note = ?1, revoked_at = ?2, updated_at = ?2
             WHERE id = ?3`
          )
          .bind(note, now, reqId)
          .run();

        await writeAuditLog(db, request, 'request_revoked', reqId, existing.email, `Revoked ${existing.ref_code}`);
        const updated = await db
          .prepare(`SELECT * FROM vault_requests WHERE id = ?1 LIMIT 1`)
          .bind(reqId)
          .first<DbVaultRequestRow>();
        return jsonResponse({ ok: true, data: updated ? mapRowToDto(updated, true) : null });
      }

      if (method === 'POST' && action === 'reject') {
        const body = await readJsonBody<{ adminNote?: string }>(request);
        const now = new Date().toISOString();
        const note = body?.adminNote?.trim() || existing.admin_note || null;

        await db
          .prepare(
            `UPDATE vault_requests
             SET status = 'rejected', code_salt = NULL, code_hash = NULL, custom_code_owner_copy = NULL,
                 admin_note = ?1, updated_at = ?2
             WHERE id = ?3`
          )
          .bind(note, now, reqId)
          .run();

        await writeAuditLog(db, request, 'request_rejected', reqId, existing.email, `Rejected ${existing.ref_code}`);
        const updated = await db
          .prepare(`SELECT * FROM vault_requests WHERE id = ?1 LIMIT 1`)
          .bind(reqId)
          .first<DbVaultRequestRow>();
        return jsonResponse({ ok: true, data: updated ? mapRowToDto(updated, true) : null });
      }

      if (method === 'DELETE' && !action) {
        await db.prepare(`DELETE FROM vault_requests WHERE id = ?1`).bind(reqId).run();
        await writeAuditLog(db, request, 'request_deleted', reqId, existing.email, `Deleted ${existing.ref_code}`);
        return jsonResponse({ ok: true });
      }
    }
  }

  return jsonResponse({ ok: false, error: `Unknown vault endpoint: ${method} /api/vault/${subPath}` }, 404);
}

export async function onRequest(context: PagesEventContext): Promise<Response> {
  try {
    return await handleVaultRequest(context.request, context.env);
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: `Vault server error: ${err instanceof Error ? err.message : String(err)}`,
      },
      500
    );
  }
}
