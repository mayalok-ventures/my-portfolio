export type VaultRequestStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export const ADMIN_ROUTE_PATH = '/kps-vault-cmd-9x7q';
export const LEGAL_CONSENT_VERSION = '2026.1-NDA-IND';

const STORAGE_REQUESTS_KEY = 'kps_vault_requests_v1';
const STORAGE_ADMIN_KEY = 'kps_vault_admin_v1';
const STORAGE_LOCKOUT_KEY = 'kps_vault_lockout_v1';
const SESSION_USER_KEY = 'kps_vault_session_v1';
const SESSION_ADMIN_KEY = 'kps_vault_admin_auth_v1';
const SESSION_ADMIN_TOKEN_KEY = 'kps_vault_admin_token_v1';

const ADMIN_SALT = 'kps-vault-admin-v1::';
// Salted SHA-256 digest of default owner admin credentials (never stored in plaintext)
const DEFAULT_ADMIN_DIGEST = '4da7922636154a4cd26d3fc0fb8586b14e09cc97984a0a0f28162f768ecccbf2';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

export interface VaultRequest {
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

export interface SubmitIdentityInput {
  fullName: string;
  mobile: string;
  email: string;
  profession: string;
  company: string;
  aadhaar: string;
  accessReason: string;
  consentVersion: string;
  consentAcceptedAt: string;
}

export interface DirectGrantInput {
  fullName: string;
  email: string;
  mobile?: string;
  profession?: string;
  company?: string;
  aadhaar?: string;
  customCode: string;
  adminNote?: string;
}

export interface VaultSession {
  requestId: string;
  refCode: string;
  email: string;
  fullName: string;
  codeHash: string;
  unlockedAt: string;
  consentReaffirmedAt: string;
}

export interface VaultActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
  remainingAttempts?: number;
  lockoutSeconds?: number;
  unauthorized?: boolean;
}

export interface VaultStorageModeInfo {
  mode: 'localStorage' | 'cloudflare-d1' | 'd1-unbound';
  label: string;
  detail?: string;
}

export interface VaultRepository {
  initStorageMode(): Promise<VaultStorageModeInfo>;
  getStorageMode(): VaultStorageModeInfo;
  listRequests(): Promise<VaultRequest[]>;
  getStatusByEmail(email: string): Promise<VaultRequest | null>;
  submitRequest(input: SubmitIdentityInput): Promise<VaultActionResult<VaultRequest>>;
  approveRequest(id: string, customCode: string, adminNote?: string): Promise<VaultActionResult<VaultRequest>>;
  revokeRequest(id: string, adminNote?: string): Promise<VaultActionResult<VaultRequest>>;
  rejectRequest(id: string, adminNote?: string): Promise<VaultActionResult<VaultRequest>>;
  deleteRequest(id: string): Promise<VaultActionResult>;
  createDirectGrant(input: DirectGrantInput): Promise<VaultActionResult<VaultRequest>>;
  verifyUnlock(
    email: string,
    customCode: string,
    consentReaffirmed: boolean,
    consentTimestamp?: string
  ): Promise<VaultActionResult<VaultSession>>;
  isSessionValid(session: VaultSession | null): Promise<boolean>;
  verifyAdminLogin(username: string, password: string): Promise<VaultActionResult>;
  updateAdminCredentials(
    currentUsername: string,
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ): Promise<VaultActionResult>;
  exportBackup(): Promise<string>;
  importBackup(jsonText: string): Promise<VaultActionResult<{ count: number }>>;
}

interface AdminCredRecord {
  digest: string;
  updatedAt: string;
}

interface LockoutRecord {
  [scope: string]: {
    failures: number;
    lockedUntil: number;
  };
}

// Pure JS SHA-256 fallback so hashing works even on non-HTTPS local IPs where crypto.subtle may be absent
function sha256Fallback(ascii: string): string {
  const bytes = new TextEncoder().encode(ascii);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  return Array.from(H, (n) => n.toString(16).padStart(8, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return sha256Fallback(input);
    }
  }
  return sha256Fallback(input);
}

function randomHex(bytesLen = 8): string {
  const arr = new Uint8Array(bytesLen);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeRefCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KPS-VLT-${suffix}`;
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/\D+/g, '');
}

export function formatAadhaarGrouped(raw: string): string {
  const digits = normalizeDigits(raw).slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function maskAadhaar(raw: string): string {
  const digits = normalizeDigits(raw);
  if (digits.length < 4) return 'Not provided';
  return `XXXX XXXX ${digits.slice(-4)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validateAccessReason(raw: string): {
  ok: boolean;
  chars: number;
  words: number;
  error?: string;
} {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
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

export function buildApprovalEmailText(req: VaultRequest): { subject: string; body: string } {
  const targetUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/vision` : '/vision';
  const subject = `Access Approved — The Unfiltered Archive (${req.refCode})`;
  const body = [
    `Hello ${req.fullName},`,
    '',
    `Your identity verification request (${req.refCode}) for Kunal Pratap Singh's private edition "The Unfiltered" has been reviewed and approved.`,
    '',
    `Approved Email ID: ${req.email}`,
    `Your Private Access Code: ${req.customCodeOwnerCopy || '[Assigned by Owner]'}`,
    `Archive URL: ${targetUrl}`,
    '',
    'Steps to enter:',
    '1. Open the Archive URL above and select "Enter Access Code".',
    '2. Enter your approved Email ID and the Private Access Code above.',
    '3. Reaffirm the Confidentiality & Non-Disclosure Agreement before unlocking.',
    '',
    'LEGAL NOTICE: Your access is strictly personal and logged against your submitted identity. Displaying, screenshotting, recording, or sharing this archive with any third party is strictly prohibited and subject to legal action.',
    '',
    '— Kunal Pratap Singh',
  ].join('\n');
  return { subject, body };
}

export function getActiveVaultSession(): VaultSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VaultSession;
    if (!parsed?.requestId || !parsed?.email || !parsed?.codeHash) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveVaultSession(session: VaultSession): void {
  window.sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(session));
}

export function clearVaultSession(): void {
  window.sessionStorage.removeItem(SESSION_USER_KEY);
}

export function isAdminAuthenticated(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_ADMIN_KEY) === 'active';
  } catch {
    return false;
  }
}

export function setAdminAuthenticated(active: boolean): void {
  if (active) {
    window.sessionStorage.setItem(SESSION_ADMIN_KEY, 'active');
  } else {
    window.sessionStorage.removeItem(SESSION_ADMIN_KEY);
    window.sessionStorage.removeItem(SESSION_ADMIN_TOKEN_KEY);
  }
}

class LocalVaultRepository implements VaultRepository {
  async initStorageMode(): Promise<VaultStorageModeInfo> {
    return this.getStorageMode();
  }

  getStorageMode(): VaultStorageModeInfo {
    return { mode: 'localStorage', label: 'LOCAL STORAGE · DEV MODE' };
  }

  private readRequests(): VaultRequest[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_REQUESTS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  private writeRequests(items: VaultRequest[]): void {
    window.localStorage.setItem(STORAGE_REQUESTS_KEY, JSON.stringify(items));
  }

  private readLockout(): LockoutRecord {
    try {
      const raw = window.localStorage.getItem(STORAGE_LOCKOUT_KEY);
      return raw ? (JSON.parse(raw) as LockoutRecord) : {};
    } catch {
      return {};
    }
  }

  private writeLockout(rec: LockoutRecord): void {
    window.localStorage.setItem(STORAGE_LOCKOUT_KEY, JSON.stringify(rec));
  }

  private checkLockout(scope: string): { locked: boolean; secondsLeft: number } {
    const map = this.readLockout();
    const entry = map[scope];
    if (!entry) return { locked: false, secondsLeft: 0 };
    const now = Date.now();
    if (entry.lockedUntil > now) {
      return { locked: true, secondsLeft: Math.ceil((entry.lockedUntil - now) / 1000) };
    }
    return { locked: false, secondsLeft: 0 };
  }

  private recordFailure(scope: string): { remainingAttempts: number; lockoutSeconds?: number } {
    const map = this.readLockout();
    const now = Date.now();
    const prev = map[scope];
    const currentFailures = prev && prev.lockedUntil <= now && prev.failures >= MAX_ATTEMPTS ? 1 : (prev?.failures || 0) + 1;
    if (currentFailures >= MAX_ATTEMPTS) {
      map[scope] = { failures: MAX_ATTEMPTS, lockedUntil: now + LOCKOUT_MS };
      this.writeLockout(map);
      return { remainingAttempts: 0, lockoutSeconds: Math.ceil(LOCKOUT_MS / 1000) };
    }
    map[scope] = { failures: currentFailures, lockedUntil: 0 };
    this.writeLockout(map);
    return { remainingAttempts: MAX_ATTEMPTS - currentFailures };
  }

  private clearFailures(scope: string): void {
    const map = this.readLockout();
    if (map[scope]) {
      delete map[scope];
      this.writeLockout(map);
    }
  }

  async listRequests(): Promise<VaultRequest[]> {
    return this.readRequests().sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  }

  async getStatusByEmail(email: string): Promise<VaultRequest | null> {
    const norm = email.trim().toLowerCase();
    return this.readRequests().find((r) => r.email === norm) || null;
  }

  async submitRequest(input: SubmitIdentityInput): Promise<VaultActionResult<VaultRequest>> {
    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const mobileDigits = normalizeDigits(input.mobile);
    const profession = input.profession.trim();
    const company = input.company.trim();
    const aadhaarDigits = normalizeDigits(input.aadhaar);
    const reasonCheck = validateAccessReason(input.accessReason || '');

    if (fullName.length < 2) return { ok: false, error: 'Please enter your full legal name.' };
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      return { ok: false, error: 'Enter a valid 10–15 digit mobile number.' };
    }
    if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email address.' };
    if (profession.length < 2) return { ok: false, error: 'Enter your working profession.' };
    if (company.length < 2) return { ok: false, error: 'Enter your company or organization name.' };
    if (aadhaarDigits.length !== 12) {
      return { ok: false, error: 'Aadhaar Number must contain exactly 12 digits.' };
    }
    if (!reasonCheck.ok) {
      return { ok: false, error: reasonCheck.error };
    }
    if (!input.consentAcceptedAt) {
      return { ok: false, error: 'Legal confidentiality agreement must be accepted first.' };
    }

    const list = this.readRequests();
    const existing = list.find((r) => r.email === email);
    if (existing) {
      if (existing.status === 'pending') {
        return {
          ok: false,
          error: `An identity verification request (${existing.refCode}) for this email is already pending owner approval.`,
        };
      }
      if (existing.status === 'approved') {
        return {
          ok: false,
          error: 'This email is already approved. Switch to "Enter Access Code" to unlock.',
        };
      }
    }

    const now = new Date().toISOString();
    const record: VaultRequest = {
      id: randomHex(12),
      refCode: makeRefCode(),
      fullName,
      mobile: input.mobile.trim(),
      email,
      profession,
      company,
      aadhaar: aadhaarDigits,
      accessReason: input.accessReason.trim(),
      consentAcceptedAt: input.consentAcceptedAt,
      consentVersion: input.consentVersion || LEGAL_CONSENT_VERSION,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      accessCount: 0,
    };

    const filtered = existing ? list.filter((r) => r.id !== existing.id) : list;
    filtered.unshift(record);
    this.writeRequests(filtered);
    return { ok: true, data: record };
  }

  async approveRequest(
    id: string,
    customCode: string,
    adminNote?: string
  ): Promise<VaultActionResult<VaultRequest>> {
    const codeTrimmed = customCode.trim();
    if (codeTrimmed.length < 4) {
      return { ok: false, error: 'Custom access code must be at least 4 characters long.' };
    }
    const list = this.readRequests();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) return { ok: false, error: 'Request record not found.' };

    const req = list[idx];
    const salt = randomHex(8);
    const codeHash = await sha256Hex(`${salt}::${req.email}::${codeTrimmed}`);
    const now = new Date().toISOString();

    const updated: VaultRequest = {
      ...req,
      status: 'approved',
      customCodeSalt: salt,
      customCodeHash: codeHash,
      customCodeOwnerCopy: codeTrimmed,
      adminNote: adminNote?.trim() || req.adminNote,
      approvedAt: now,
      revokedAt: undefined,
      updatedAt: now,
    };
    list[idx] = updated;
    this.writeRequests(list);
    return { ok: true, data: updated };
  }

  async revokeRequest(id: string, adminNote?: string): Promise<VaultActionResult<VaultRequest>> {
    const list = this.readRequests();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) return { ok: false, error: 'Request record not found.' };

    const now = new Date().toISOString();
    const updated: VaultRequest = {
      ...list[idx],
      status: 'revoked',
      customCodeSalt: undefined,
      customCodeHash: undefined,
      customCodeOwnerCopy: undefined,
      adminNote: adminNote?.trim() || list[idx].adminNote,
      revokedAt: now,
      updatedAt: now,
    };
    list[idx] = updated;
    this.writeRequests(list);
    return { ok: true, data: updated };
  }

  async rejectRequest(id: string, adminNote?: string): Promise<VaultActionResult<VaultRequest>> {
    const list = this.readRequests();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) return { ok: false, error: 'Request record not found.' };

    const now = new Date().toISOString();
    const updated: VaultRequest = {
      ...list[idx],
      status: 'rejected',
      customCodeSalt: undefined,
      customCodeHash: undefined,
      customCodeOwnerCopy: undefined,
      adminNote: adminNote?.trim() || list[idx].adminNote,
      updatedAt: now,
    };
    list[idx] = updated;
    this.writeRequests(list);
    return { ok: true, data: updated };
  }

  async deleteRequest(id: string): Promise<VaultActionResult> {
    const list = this.readRequests();
    const next = list.filter((r) => r.id !== id);
    if (next.length === list.length) return { ok: false, error: 'Request record not found.' };
    this.writeRequests(next);
    return { ok: true };
  }

  async createDirectGrant(input: DirectGrantInput): Promise<VaultActionResult<VaultRequest>> {
    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const codeTrimmed = input.customCode.trim();
    if (fullName.length < 2) return { ok: false, error: 'Full name is required.' };
    if (!isValidEmail(email)) return { ok: false, error: 'Valid email is required.' };
    if (codeTrimmed.length < 4) {
      return { ok: false, error: 'Custom access code must be at least 4 characters long.' };
    }

    const list = this.readRequests().filter((r) => r.email !== email);
    const salt = randomHex(8);
    const codeHash = await sha256Hex(`${salt}::${email}::${codeTrimmed}`);
    const now = new Date().toISOString();

    const record: VaultRequest = {
      id: randomHex(12),
      refCode: makeRefCode(),
      fullName,
      mobile: input.mobile?.trim() || 'Direct Owner Grant',
      email,
      profession: input.profession?.trim() || 'Invited Reader',
      company: input.company?.trim() || 'Private Invitation',
      aadhaar: normalizeDigits(input.aadhaar || ''),
      accessReason: 'Direct owner invitation',
      consentAcceptedAt: null,
      consentVersion: LEGAL_CONSENT_VERSION,
      status: 'approved',
      customCodeSalt: salt,
      customCodeHash: codeHash,
      customCodeOwnerCopy: codeTrimmed,
      adminNote: input.adminNote?.trim(),
      createdAt: now,
      updatedAt: now,
      approvedAt: now,
      accessCount: 0,
    };

    list.unshift(record);
    this.writeRequests(list);
    return { ok: true, data: record };
  }

  async verifyUnlock(
    emailInput: string,
    customCode: string,
    consentReaffirmed: boolean,
    consentTimestamp?: string
  ): Promise<VaultActionResult<VaultSession>> {
    const scope = 'user-unlock';
    const lock = this.checkLockout(scope);
    if (lock.locked) {
      return {
        ok: false,
        lockoutSeconds: lock.secondsLeft,
        error: `Too many failed attempts. Vault temporarily locked for ${lock.secondsLeft}s.`,
      };
    }

    const email = emailInput.trim().toLowerCase();
    const code = customCode.trim();
    if (!isValidEmail(email) || !code) {
      return { ok: false, error: 'Enter both your approved email ID and private access code.' };
    }
    if (!consentReaffirmed) {
      return {
        ok: false,
        error: 'You must accept and reaffirm the Legal Confidentiality & Non-Disclosure Agreement.',
      };
    }

    const list = this.readRequests();
    const idx = list.findIndex((r) => r.email === email);
    const req = idx >= 0 ? list[idx] : null;

    if (!req || req.status !== 'approved' || !req.customCodeSalt || !req.customCodeHash) {
      const fail = this.recordFailure(scope);
      return {
        ok: false,
        remainingAttempts: fail.remainingAttempts,
        lockoutSeconds: fail.lockoutSeconds,
        error: fail.lockoutSeconds
          ? `Access denied. Too many attempts — locked for ${fail.lockoutSeconds}s.`
          : 'Invalid email or access is not currently approved.',
      };
    }

    const candidateHash = await sha256Hex(`${req.customCodeSalt}::${req.email}::${code}`);
    if (candidateHash !== req.customCodeHash) {
      const fail = this.recordFailure(scope);
      return {
        ok: false,
        remainingAttempts: fail.remainingAttempts,
        lockoutSeconds: fail.lockoutSeconds,
        error: fail.lockoutSeconds
          ? `Incorrect access code. Vault locked for ${fail.lockoutSeconds}s.`
          : `Incorrect access code (${fail.remainingAttempts} attempts remaining before cooldown).`,
      };
    }

    this.clearFailures(scope);
    const now = new Date().toISOString();
    list[idx] = {
      ...req,
      consentAcceptedAt: req.consentAcceptedAt || consentTimestamp || now,
      accessCount: (req.accessCount || 0) + 1,
      lastAccessedAt: now,
      updatedAt: now,
    };
    this.writeRequests(list);

    const session: VaultSession = {
      requestId: req.id,
      refCode: req.refCode,
      email: req.email,
      fullName: req.fullName,
      codeHash: req.customCodeHash,
      unlockedAt: now,
      consentReaffirmedAt: consentTimestamp || now,
    };
    saveVaultSession(session);
    return { ok: true, data: session };
  }

  async isSessionValid(session: VaultSession | null): Promise<boolean> {
    if (!session) return false;
    const list = this.readRequests();
    const match = list.find((r) => r.id === session.requestId && r.email === session.email);
    if (!match || match.status !== 'approved') return false;
    return match.customCodeHash === session.codeHash;
  }

  private getStoredAdminDigest(): string {
    try {
      const raw = window.localStorage.getItem(STORAGE_ADMIN_KEY);
      if (!raw) return DEFAULT_ADMIN_DIGEST;
      const parsed = JSON.parse(raw) as AdminCredRecord;
      return parsed?.digest || DEFAULT_ADMIN_DIGEST;
    } catch {
      return DEFAULT_ADMIN_DIGEST;
    }
  }

  async verifyAdminLogin(username: string, password: string): Promise<VaultActionResult> {
    const scope = 'admin-login';
    const lock = this.checkLockout(scope);
    if (lock.locked) {
      return {
        ok: false,
        lockoutSeconds: lock.secondsLeft,
        error: `Admin terminal locked for ${lock.secondsLeft}s due to repeated failures.`,
      };
    }

    const userTrim = username.trim();
    if (!userTrim || !password) {
      return { ok: false, error: 'Username and password are required.' };
    }

    const candidate = await sha256Hex(`${ADMIN_SALT}${userTrim}::${password}`);
    const expected = this.getStoredAdminDigest();
    if (candidate !== expected) {
      const fail = this.recordFailure(scope);
      return {
        ok: false,
        remainingAttempts: fail.remainingAttempts,
        lockoutSeconds: fail.lockoutSeconds,
        error: fail.lockoutSeconds
          ? `Authentication failed. Terminal locked for ${fail.lockoutSeconds}s.`
          : `Invalid credentials (${fail.remainingAttempts} attempts remaining).`,
      };
    }

    this.clearFailures(scope);
    setAdminAuthenticated(true);
    return { ok: true };
  }

  async updateAdminCredentials(
    currentUsername: string,
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ): Promise<VaultActionResult> {
    const curUserTrim = currentUsername.trim();
    const userTrim = newUsername.trim();
    if (!curUserTrim || !currentPassword) {
      return { ok: false, error: 'Current username and password are required.' };
    }
    if (userTrim.length < 3) return { ok: false, error: 'New username must be at least 3 characters.' };
    if (newPassword.length < 8) return { ok: false, error: 'New password must be at least 8 characters.' };

    const currentDigest = await sha256Hex(`${ADMIN_SALT}${curUserTrim}::${currentPassword}`);
    const stored = this.getStoredAdminDigest();

    if (currentDigest !== stored) {
      return {
        ok: false,
        error: 'Current username or password did not match.',
      };
    }

    const nextDigest = await sha256Hex(`${ADMIN_SALT}${userTrim}::${newPassword}`);
    const rec: AdminCredRecord = { digest: nextDigest, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(STORAGE_ADMIN_KEY, JSON.stringify(rec));
    return { ok: true };
  }

  async exportBackup(): Promise<string> {
    return JSON.stringify(
      {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        requests: this.readRequests(),
      },
      null,
      2
    );
  }

  async importBackup(jsonText: string): Promise<VaultActionResult<{ count: number }>> {
    try {
      const parsed = JSON.parse(jsonText);
      const items = Array.isArray(parsed) ? parsed : parsed?.requests;
      if (!Array.isArray(items)) {
        return { ok: false, error: 'Invalid backup JSON format. Expected an array or { requests }.' };
      }
      this.writeRequests(items);
      return { ok: true, data: { count: items.length } };
    } catch {
      return { ok: false, error: 'Failed to parse JSON backup file.' };
    }
  }
}

// Live Cloudflare Pages Functions + D1 repository (auto-probes /api/vault/health with local-dev fallback on localhost)
class CloudflareApiVaultRepository extends LocalVaultRepository {
  private readonly apiBase: string;
  private modeInfo: VaultStorageModeInfo = {
    mode: 'cloudflare-d1',
    label: 'CLOUDFLARE D1 · CONNECTING',
  };
  private probedStable = false;
  private probeInFlight: Promise<VaultStorageModeInfo> | null = null;

  constructor(apiBase: string) {
    super();
    this.apiBase = apiBase.replace(/\/+$/, '');
  }

  private getAdminToken(): string {
    try {
      return window.sessionStorage.getItem(SESSION_ADMIN_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  private setAdminToken(token: string | undefined): void {
    try {
      if (token) window.sessionStorage.setItem(SESSION_ADMIN_TOKEN_KEY, token);
      else window.sessionStorage.removeItem(SESSION_ADMIN_TOKEN_KEY);
    } catch {
      // Ignore storage failure
    }
  }

  private isLocalOrigin(): boolean {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }

  override getStorageMode(): VaultStorageModeInfo {
    return this.modeInfo;
  }

  override async initStorageMode(): Promise<VaultStorageModeInfo> {
    if (this.probedStable) return this.modeInfo;
    if (this.probeInFlight) return this.probeInFlight;

    this.probeInFlight = (async () => {
      try {
        const res = await fetch(`${this.apiBase}/health`, {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const json = (await res.json()) as {
            ok?: boolean;
            dbBound?: boolean;
            error?: string;
          };
          if (res.ok && json.ok && json.dbBound) {
            this.modeInfo = { mode: 'cloudflare-d1', label: 'CLOUDFLARE D1 · LIVE' };
            this.probedStable = true;
            return this.modeInfo;
          }
          this.modeInfo = {
            mode: 'd1-unbound',
            label: 'D1 BINDING MISSING',
            detail:
              json.error ||
              'Cloudflare D1 binding "DB" (portfolio-data) is not connected in Pages Settings -> Functions -> D1 database bindings.',
          };
          return this.modeInfo;
        }

        // HTML / non-JSON response usually means local Vite dev/preview SPA fallback without Pages Functions
        if (this.isLocalOrigin()) {
          this.modeInfo = {
            mode: 'localStorage',
            label: 'LOCAL STORAGE · DEV MODE',
            detail: 'Local dev server detected without /api/vault runtime; using browser localStorage.',
          };
          this.probedStable = true;
          return this.modeInfo;
        }

        this.modeInfo = {
          mode: 'd1-unbound',
          label: 'VAULT API UNREACHABLE',
          detail:
            'The /api/vault/health endpoint returned HTML instead of JSON. Ensure Cloudflare Pages Functions are deployed.',
        };
        return this.modeInfo;
      } catch {
        if (this.isLocalOrigin()) {
          this.modeInfo = {
            mode: 'localStorage',
            label: 'LOCAL STORAGE · DEV MODE',
            detail: 'Local dev server detected without /api/vault runtime; using browser localStorage.',
          };
          this.probedStable = true;
          return this.modeInfo;
        }
        this.modeInfo = {
          mode: 'd1-unbound',
          label: 'VAULT API ERROR',
          detail: 'Could not reach /api/vault/health on the server.',
        };
        return this.modeInfo;
      } finally {
        this.probeInFlight = null;
      }
    })();

    return this.probeInFlight;
  }

  private async requestJson<T>(
    path: string,
    init: RequestInit = {},
    withAdminAuth = false
  ): Promise<{ status: number; json: T | null }> {
    const headers = new Headers(init.headers || {});
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (withAdminAuth) {
      const token = this.getAdminToken();
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const res = await fetch(`${this.apiBase}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });

    if (res.status === 401 && withAdminAuth) {
      setAdminAuthenticated(false);
    }

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) {
      return { status: res.status, json: null };
    }
    try {
      const json = (await res.json()) as T;
      return { status: res.status, json };
    } catch {
      return { status: res.status, json: null };
    }
  }

  override async listRequests(): Promise<VaultRequest[]> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.listRequests();
    if (mode.mode === 'd1-unbound') {
      throw new Error(mode.detail || 'Cloudflare D1 binding "DB" is missing.');
    }

    const { status, json } = await this.requestJson<{
      ok?: boolean;
      requests?: VaultRequest[];
      error?: string;
    }>('/admin/requests', { method: 'GET' }, true);

    if (status === 401) {
      throw new Error('ADMIN_UNAUTHORIZED');
    }
    if (status >= 400 || !json?.ok) {
      throw new Error(json?.error || `Failed to load requests (HTTP ${status}).`);
    }
    return json.requests || [];
  }

  override async getStatusByEmail(email: string): Promise<VaultRequest | null> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.getStatusByEmail(email);
    if (mode.mode === 'd1-unbound') return null;

    const { status, json } = await this.requestJson<{
      ok?: boolean;
      data?: { status: VaultRequestStatus; needsConsent: boolean } | null;
    }>(`/status?email=${encodeURIComponent(email.trim().toLowerCase())}`, { method: 'GET' });

    if (status >= 400 || !json?.ok || !json.data) return null;
    return {
      id: '',
      refCode: '',
      fullName: '',
      mobile: '',
      email: email.trim().toLowerCase(),
      profession: '',
      company: '',
      aadhaar: '',
      accessReason: '',
      consentAcceptedAt: json.data.needsConsent ? null : 'recorded',
      consentVersion: LEGAL_CONSENT_VERSION,
      status: json.data.status,
      createdAt: '',
      updatedAt: '',
      accessCount: 0,
    };
  }

  override async submitRequest(input: SubmitIdentityInput): Promise<VaultActionResult<VaultRequest>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.submitRequest(input);
    if (mode.mode === 'd1-unbound') {
      return {
        ok: false,
        error:
          mode.detail ||
          'Database binding "DB" is not connected in Cloudflare Pages. Submission cannot be saved.',
      };
    }

    const { status, json } = await this.requestJson<VaultActionResult<VaultRequest>>('/requests', {
      method: 'POST',
      body: JSON.stringify(input),
    });

    if (!json) {
      return { ok: false, error: `Unexpected server response while saving request (HTTP ${status}).` };
    }
    return json;
  }

  override async approveRequest(
    id: string,
    customCode: string,
    adminNote?: string
  ): Promise<VaultActionResult<VaultRequest>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.approveRequest(id, customCode, adminNote);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult<VaultRequest>>(
      `/admin/requests/${encodeURIComponent(id)}/approve`,
      { method: 'POST', body: JSON.stringify({ customCode, adminNote }) },
      true
    );
    if (status === 401) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    return json || { ok: false, error: `Approval failed (HTTP ${status}).` };
  }

  override async revokeRequest(
    id: string,
    adminNote?: string
  ): Promise<VaultActionResult<VaultRequest>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.revokeRequest(id, adminNote);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult<VaultRequest>>(
      `/admin/requests/${encodeURIComponent(id)}/revoke`,
      { method: 'POST', body: JSON.stringify({ adminNote }) },
      true
    );
    if (status === 401) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    return json || { ok: false, error: `Revoke failed (HTTP ${status}).` };
  }

  override async rejectRequest(
    id: string,
    adminNote?: string
  ): Promise<VaultActionResult<VaultRequest>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.rejectRequest(id, adminNote);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult<VaultRequest>>(
      `/admin/requests/${encodeURIComponent(id)}/reject`,
      { method: 'POST', body: JSON.stringify({ adminNote }) },
      true
    );
    if (status === 401) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    return json || { ok: false, error: `Reject failed (HTTP ${status}).` };
  }

  override async deleteRequest(id: string): Promise<VaultActionResult> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.deleteRequest(id);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult>(
      `/admin/requests/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    );
    if (status === 401) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    return json || { ok: false, error: `Delete failed (HTTP ${status}).` };
  }

  override async createDirectGrant(input: DirectGrantInput): Promise<VaultActionResult<VaultRequest>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.createDirectGrant(input);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult<VaultRequest>>(
      '/admin/direct-grant',
      { method: 'POST', body: JSON.stringify(input) },
      true
    );
    if (status === 401) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    return json || { ok: false, error: `Direct grant failed (HTTP ${status}).` };
  }

  override async verifyUnlock(
    email: string,
    customCode: string,
    consentReaffirmed: boolean,
    consentTimestamp?: string
  ): Promise<VaultActionResult<VaultSession>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') {
      return super.verifyUnlock(email, customCode, consentReaffirmed, consentTimestamp);
    }
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult<VaultSession>>('/unlock', {
      method: 'POST',
      body: JSON.stringify({ email, customCode, consentReaffirmed, consentTimestamp }),
    });
    if (!json) {
      return { ok: false, error: `Unlock verification failed (HTTP ${status}).` };
    }
    if (json.ok && json.data) {
      saveVaultSession(json.data);
    }
    return json;
  }

  override async isSessionValid(session: VaultSession | null): Promise<boolean> {
    if (!session) return false;
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.isSessionValid(session);
    if (mode.mode === 'd1-unbound') return false;

    const { status, json } = await this.requestJson<{ ok?: boolean; valid?: boolean }>(
      '/session/verify',
      {
        method: 'POST',
        body: JSON.stringify({
          requestId: session.requestId,
          email: session.email,
          codeHash: session.codeHash,
        }),
      }
    );
    if (status >= 400 || !json?.ok) return false;
    return Boolean(json.valid);
  }

  override async verifyAdminLogin(username: string, password: string): Promise<VaultActionResult> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.verifyAdminLogin(username, password);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<{
      ok?: boolean;
      token?: string;
      error?: string;
    }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (!json?.ok || status >= 400) {
      return { ok: false, error: json?.error || `Authentication failed (HTTP ${status}).` };
    }

    this.setAdminToken(json.token);
    setAdminAuthenticated(true);
    return { ok: true };
  }

  override async updateAdminCredentials(
    currentUsername: string,
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ): Promise<VaultActionResult> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') {
      return super.updateAdminCredentials(currentUsername, currentPassword, newUsername, newPassword);
    }
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult & { token?: string }>(
      '/admin/credentials',
      {
        method: 'POST',
        body: JSON.stringify({ currentUsername, currentPassword, newUsername, newPassword }),
      },
      true
    );
    if (status === 401 && !json?.error) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    if (json?.ok && json.token) {
      this.setAdminToken(json.token);
    }
    return json || { ok: false, error: `Update failed (HTTP ${status}).` };
  }

  override async exportBackup(): Promise<string> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.exportBackup();
    if (mode.mode === 'd1-unbound') {
      throw new Error(mode.detail || 'Cloudflare D1 binding "DB" is missing.');
    }

    const { status, json } = await this.requestJson<{
      ok?: boolean;
      backup?: unknown;
      error?: string;
    }>('/admin/backup', { method: 'GET' }, true);

    if (status === 401) throw new Error('ADMIN_UNAUTHORIZED');
    if (status >= 400 || !json?.ok) {
      throw new Error(json?.error || `Export failed (HTTP ${status}).`);
    }
    return JSON.stringify(json.backup, null, 2);
  }

  override async importBackup(jsonText: string): Promise<VaultActionResult<{ count: number }>> {
    const mode = await this.initStorageMode();
    if (mode.mode === 'localStorage') return super.importBackup(jsonText);
    if (mode.mode === 'd1-unbound') {
      return { ok: false, error: mode.detail || 'Cloudflare D1 binding "DB" is missing.' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, error: 'Failed to parse JSON backup file.' };
    }

    const { status, json } = await this.requestJson<VaultActionResult<{ count: number }>>(
      '/admin/backup',
      { method: 'POST', body: JSON.stringify(parsed) },
      true
    );
    if (status === 401) {
      return { ok: false, unauthorized: true, error: 'Admin session expired. Sign in again.' };
    }
    return json || { ok: false, error: `Import failed (HTTP ${status}).` };
  }
}

const d1ApiUrl =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_VAULT_API_URL || '/api/vault';

export const vaultStore: VaultRepository = new CloudflareApiVaultRepository(d1ApiUrl);
