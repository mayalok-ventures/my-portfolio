import { Icons } from '../components/Icons';
import {
  buildApprovalEmailText,
  formatAadhaarGrouped,
  isAdminAuthenticated,
  maskAadhaar,
  setAdminAuthenticated,
  type VaultRequestStatus,
  vaultStore,
} from '../services/vaultStore';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function suggestCustomCode(): string {
  const words = ['KPS', 'UNF', 'VLT', 'INK'];
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${words[Math.floor(Math.random() * words.length)]}#${pick(4)}-${pick(3)}`;
}

export function renderVaultAdminPanel(): string {
  const storage = vaultStore.getStorageMode();

  return `
    <div class="vault-admin-shell" id="vaultAdminShell">
      <!-- LOGIN GATE -->
      <section class="vault-admin-login-wrap" id="adminLoginView">
        <div class="vault-admin-login-card">
          <div class="vault-classified-pill" style="margin-bottom:18px">
            ${Icons.shield('ico-sm')}
            <span>NOINDEX · OWNER COMMAND TERMINAL</span>
          </div>
          <h1 class="display-title" style="font-size:clamp(1.9rem,3.4vw,2.6rem);margin-bottom:10px">
            Unfiltered <em>Vault Admin</em>
          </h1>
          <p class="body-copy" style="margin-bottom:26px;font-size:0.94rem">
            Restricted access verification and custom access code console for Edition 03.
          </p>

          <form id="adminLoginForm" novalidate>
            <div class="vault-field" style="margin-bottom:16px">
              <label for="adminUsername">Admin Username</label>
              <input type="text" id="adminUsername" class="vault-input" autocomplete="username" placeholder="Enter username" required />
            </div>

            <div class="vault-field" style="margin-bottom:18px">
              <label for="adminPassword">Admin Password</label>
              <div class="vault-pass-wrap">
                <input type="password" id="adminPassword" class="vault-input" autocomplete="current-password" placeholder="Enter password" required />
                <button type="button" class="vault-eye-btn" id="toggleAdminPassBtn" aria-label="Toggle password visibility">
                  ${Icons.eye('ico-sm')}
                </button>
              </div>
            </div>

            <div class="vault-form-banner-err" id="adminLoginD1Banner" hidden style="margin-bottom:16px"></div>
            <div class="vault-form-banner-err" id="adminLoginErr" hidden style="margin-bottom:16px"></div>

            <div class="vault-admin-login-foot">
              <a href="/" class="vault-ghost-link" id="adminBackHomeBtn">Return to Portfolio</a>
              <button type="submit" class="btn-solid vault-primary-btn" id="adminAuthSubmitBtn">
                ${Icons.lock('ico-sm')}
                <span>Authenticate</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      <!-- COMMAND DASHBOARD -->
      <section class="vault-admin-dash" id="adminDashView" hidden>
        <header class="vault-admin-topbar">
          <div class="container vault-admin-topbar-inner">
            <div class="vault-admin-brand">
              <span class="dot-live" aria-hidden="true"></span>
              <div>
                <div class="vault-admin-kicker">EDITION 03 · PRIVATE CLEARANCE</div>
                <div class="vault-admin-title">UNFILTERED VAULT COMMAND</div>
              </div>
              <span class="vault-storage-pill" id="adminStoragePill">${escapeHtml(storage.label)}</span>
            </div>

            <div class="vault-admin-actions">
              <button type="button" class="glass-toggle vault-sm-btn" id="refreshRequestsBtn" title="Reload dossiers">
                <span>Refresh</span>
              </button>
              <button type="button" class="btn-solid vault-sm-btn" id="openDirectGrantBtn">
                ${Icons.plus('ico-sm')}
                <span>Direct Grant</span>
              </button>
              <button type="button" class="glass-toggle vault-sm-btn" id="openD1BackupBtn">
                ${Icons.download('ico-sm')}
                <span>Backup / D1</span>
              </button>
              <button type="button" class="glass-toggle vault-sm-btn" id="openSecurityBtn">
                ${Icons.key('ico-sm')}
                <span>Security</span>
              </button>
              <button type="button" class="glass-toggle vault-sm-btn" id="adminSignOutBtn">
                ${Icons.logout('ico-sm')}
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        <div class="container vault-admin-body">
          <!-- KPI ROW -->
          <div class="vault-kpi-grid" id="adminKpiGrid">
            <div class="vault-kpi-card">
              <span class="vault-kpi-lbl">TOTAL REQUESTS</span>
              <strong class="vault-kpi-val" id="kpiTotal">0</strong>
            </div>
            <div class="vault-kpi-card accent-pending">
              <span class="vault-kpi-lbl">PENDING REVIEW</span>
              <strong class="vault-kpi-val" id="kpiPending">0</strong>
            </div>
            <div class="vault-kpi-card accent-approved">
              <span class="vault-kpi-lbl">APPROVED ACTIVE</span>
              <strong class="vault-kpi-val" id="kpiApproved">0</strong>
            </div>
            <div class="vault-kpi-card">
              <span class="vault-kpi-lbl">REVOKED / REJECTED</span>
              <strong class="vault-kpi-val" id="kpiInactive">0</strong>
            </div>
          </div>

          <!-- FILTERS & SEARCH -->
          <div class="vault-toolbar">
            <div class="vault-filter-pills" id="adminFilterPills" role="group" aria-label="Filter requests by status">
              <button type="button" class="pill active" data-filter="all">All</button>
              <button type="button" class="pill" data-filter="pending">Pending</button>
              <button type="button" class="pill" data-filter="approved">Approved</button>
              <button type="button" class="pill" data-filter="rejected">Rejected</button>
              <button type="button" class="pill" data-filter="revoked">Revoked</button>
            </div>

            <div class="vault-search-box">
              ${Icons.search('ico-sm')}
              <input type="search" id="adminSearchInput" class="vault-input" placeholder="Search name, email, mobile, company, ref..." />
            </div>
          </div>

          <div class="vault-toast" id="adminToast" hidden></div>
          <div class="vault-form-banner-err" id="adminDashErrorBanner" hidden style="margin-bottom:16px"></div>

          <!-- DOSSIER LIST -->
          <div class="vault-request-list" id="adminRequestList"></div>
        </div>
      </section>

      <!-- DIRECT GRANT MODAL -->
      <div class="modal-backdrop" id="directGrantModal" role="dialog" aria-modal="true" aria-labelledby="directGrantTitle">
        <div class="modal-card vault-admin-modal">
          <div class="ed-lightbox-top">
            <div>
              <div class="sec-label" style="margin-bottom:4px">Manual Clearance</div>
              <h3 class="serif-head" id="directGrantTitle">Issue Direct Email &amp; Custom Code</h3>
            </div>
            <button type="button" class="glass-toggle" data-close-modal="directGrantModal" aria-label="Close">
              ${Icons.close()}
            </button>
          </div>
          <form id="directGrantForm" class="vault-modal-form" novalidate>
            <div class="vault-form-grid">
              <div class="vault-field">
                <label for="dgName">Viewer Name <span class="req-star">*</span></label>
                <input type="text" id="dgName" class="vault-input" placeholder="Full Name" required />
              </div>
              <div class="vault-field">
                <label for="dgEmail">Approved Email ID <span class="req-star">*</span></label>
                <input type="email" id="dgEmail" class="vault-input" placeholder="viewer@domain.com" required />
              </div>
              <div class="vault-field">
                <label for="dgCode">Your Custom Access Code <span class="req-star">*</span></label>
                <div class="vault-code-input-row">
                  <input type="text" id="dgCode" class="vault-input vault-mono-input" placeholder="Any custom code you want" required />
                  <button type="button" class="glass-toggle vault-sm-btn" id="dgSuggestBtn">Suggest</button>
                </div>
              </div>
              <div class="vault-field">
                <label for="dgNote">Owner Note (Optional)</label>
                <input type="text" id="dgNote" class="vault-input" placeholder="Private reference note" />
              </div>
            </div>
            <div class="vault-form-banner-err" id="dgErr" hidden></div>
            <div class="vault-form-actions">
              <p class="vault-form-note">Direct-invited users must still sign the full Legal NDA before viewing content.</p>
              <button type="submit" class="btn-solid vault-primary-btn">Create Approved Access</button>
            </div>
          </form>
        </div>
      </div>

      <!-- SECURITY CREDENTIALS MODAL -->
      <div class="modal-backdrop" id="securityModal" role="dialog" aria-modal="true" aria-labelledby="securityModalTitle">
        <div class="modal-card vault-admin-modal">
          <div class="ed-lightbox-top">
            <div>
              <div class="sec-label" style="margin-bottom:4px">Terminal Security</div>
              <h3 class="serif-head" id="securityModalTitle">Rotate Admin Username &amp; Password</h3>
            </div>
            <button type="button" class="glass-toggle" data-close-modal="securityModal" aria-label="Close">
              ${Icons.close()}
            </button>
          </div>
          <form id="securityRotateForm" class="vault-modal-form" novalidate>
            <div class="vault-form-grid">
              <div class="vault-field">
                <label for="secCurUser">Current Username <span class="req-star">*</span></label>
                <input type="text" id="secCurUser" class="vault-input" required />
              </div>
              <div class="vault-field">
                <label for="secCurPass">Current Password <span class="req-star">*</span></label>
                <input type="password" id="secCurPass" class="vault-input" required />
              </div>
              <div class="vault-field">
                <label for="secNewUser">New Username <span class="req-star">*</span></label>
                <input type="text" id="secNewUser" class="vault-input" required />
              </div>
              <div class="vault-field">
                <label for="secNewPass">New Password (min 8 chars) <span class="req-star">*</span></label>
                <input type="password" id="secNewPass" class="vault-input" required />
              </div>
            </div>
            <div class="vault-form-banner-err" id="secErr" hidden></div>
            <div class="vault-form-actions">
              <p class="vault-form-note">Credentials are stored solely as salted SHA-256 hashes.</p>
              <button type="submit" class="btn-solid vault-primary-btn">Save New Credentials</button>
            </div>
          </form>
        </div>
      </div>

      <!-- BACKUP & CLOUDFLARE D1 MODAL -->
      <div class="modal-backdrop" id="d1BackupModal" role="dialog" aria-modal="true" aria-labelledby="d1BackupTitle">
        <div class="modal-card vault-admin-modal">
          <div class="ed-lightbox-top">
            <div>
              <div class="sec-label" style="margin-bottom:4px">Storage &amp; Migration</div>
              <h3 class="serif-head" id="d1BackupTitle">Local Backup &amp; Cloudflare D1 Schema</h3>
            </div>
            <button type="button" class="glass-toggle" data-close-modal="d1BackupModal" aria-label="Close">
              ${Icons.close()}
            </button>
          </div>
          <div class="vault-d1-body">
            <p class="body-copy" style="font-size:0.9rem">
              Currently active adapter: <strong id="d1ModeLabel">${escapeHtml(storage.label)}</strong>. Attach Cloudflare D1
              database <code>portfolio-data</code> as variable binding <code>DB</code> in Pages Settings → Functions → D1 database bindings.
            </p>
            <div class="vault-d1-cmd-box">
              <code>npx wrangler d1 execute portfolio-data --remote --file=db/schema.sql</code>
            </div>
            <div class="vault-d1-actions">
              <button type="button" class="btn-solid vault-sm-btn" id="exportBackupBtn">
                ${Icons.download('ico-sm')}
                <span>Download JSON Backup</span>
              </button>
              <label class="glass-toggle vault-sm-btn" style="cursor:pointer">
                <span>Restore JSON Backup</span>
                <input type="file" id="importBackupInput" accept=".json,application/json" hidden />
              </label>
            </div>
            <div class="vault-form-banner-err" id="backupErr" hidden></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function bindVaultAdminPanel(root: HTMLElement, onExitToSite: () => void): () => void {
  const loginView = root.querySelector<HTMLElement>('#adminLoginView');
  const dashView = root.querySelector<HTMLElement>('#adminDashView');
  const loginForm = root.querySelector<HTMLFormElement>('#adminLoginForm');
  const uInput = root.querySelector<HTMLInputElement>('#adminUsername');
  const pInput = root.querySelector<HTMLInputElement>('#adminPassword');
  const togglePassBtn = root.querySelector<HTMLButtonElement>('#toggleAdminPassBtn');
  const loginErr = root.querySelector<HTMLElement>('#adminLoginErr');
  const requestListEl = root.querySelector<HTMLElement>('#adminRequestList');
  const searchInput = root.querySelector<HTMLInputElement>('#adminSearchInput');
  const toastEl = root.querySelector<HTMLElement>('#adminToast');
  const storagePillEl = root.querySelector<HTMLElement>('#adminStoragePill');
  const d1ModeLabelEl = root.querySelector<HTMLElement>('#d1ModeLabel');
  const loginD1Banner = root.querySelector<HTMLElement>('#adminLoginD1Banner');
  const dashErrorBanner = root.querySelector<HTMLElement>('#adminDashErrorBanner');
  const refreshBtn = root.querySelector<HTMLButtonElement>('#refreshRequestsBtn');

  let activeFilter: 'all' | VaultRequestStatus = 'all';
  let searchTerm = '';
  const revealedAadhaar = new Set<string>();
  const pendingDeleteConfirm = new Set<string>();

  const showToast = (msg: string) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    window.setTimeout(() => {
      if (toastEl.textContent === msg) toastEl.hidden = true;
    }, 3400);
  };

  const syncStorageMode = async () => {
    const info = await vaultStore.initStorageMode();
    if (storagePillEl) storagePillEl.textContent = info.label;
    if (d1ModeLabelEl) d1ModeLabelEl.textContent = info.label;
    if (info.mode === 'd1-unbound') {
      const msg =
        info.detail ||
        'Cloudflare D1 binding "DB" (portfolio-data) is missing. Attach it in Cloudflare Pages Settings -> Functions -> D1 database bindings.';
      if (loginD1Banner) {
        loginD1Banner.textContent = msg;
        loginD1Banner.hidden = false;
      }
      if (dashErrorBanner) {
        dashErrorBanner.textContent = msg;
        dashErrorBanner.hidden = false;
      }
    } else {
      if (loginD1Banner) loginD1Banner.hidden = true;
    }
    return info;
  };

  root.querySelector('#adminBackHomeBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    onExitToSite();
  });

  togglePassBtn?.addEventListener('click', () => {
    if (!pInput) return;
    const isPass = pInput.type === 'password';
    pInput.type = isPass ? 'text' : 'password';
    togglePassBtn.innerHTML = isPass ? Icons.eyeOff('ico-sm') : Icons.eye('ico-sm');
  });

  const renderDashboard = async () => {
    const modeInfo = await syncStorageMode();
    let items;
    try {
      items = await vaultStore.listRequests();
      if (dashErrorBanner && modeInfo.mode !== 'd1-unbound') {
        dashErrorBanner.hidden = true;
        dashErrorBanner.textContent = '';
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'ADMIN_UNAUTHORIZED') {
        setAdminAuthenticated(false);
        showToast('Admin session expired. Please authenticate again.');
        await showCorrectView();
        return;
      }
      if (dashErrorBanner) {
        dashErrorBanner.textContent = msg;
        dashErrorBanner.hidden = false;
      }
      return;
    }

    const kpiTotal = root.querySelector('#kpiTotal');
    const kpiPending = root.querySelector('#kpiPending');
    const kpiApproved = root.querySelector('#kpiApproved');
    const kpiInactive = root.querySelector('#kpiInactive');

    if (kpiTotal) kpiTotal.textContent = String(items.length);
    if (kpiPending) kpiPending.textContent = String(items.filter((i) => i.status === 'pending').length);
    if (kpiApproved) kpiApproved.textContent = String(items.filter((i) => i.status === 'approved').length);
    if (kpiInactive) {
      kpiInactive.textContent = String(
        items.filter((i) => i.status === 'revoked' || i.status === 'rejected').length
      );
    }

    const q = searchTerm.trim().toLowerCase();
    const filtered = items.filter((req) => {
      if (activeFilter !== 'all' && req.status !== activeFilter) return false;
      if (!q) return true;
      return [
        req.fullName,
        req.email,
        req.mobile,
        req.company,
        req.profession,
        req.refCode,
        req.accessReason || '',
      ].some((v) => v.toLowerCase().includes(q));
    });

    if (!requestListEl) return;
    if (filtered.length === 0) {
      requestListEl.innerHTML = `
        <div class="vault-empty-card">
          <div class="sec-label" style="margin-bottom:8px">No Matching Dossiers</div>
          <p class="body-copy" style="margin:0">
            ${
              items.length === 0
                ? 'No identity verification requests have been submitted yet. Visitors requesting access on /vision will appear here for clearance.'
                : 'No records match the active filter and search query.'
            }
          </p>
        </div>
      `;
      return;
    }

    requestListEl.innerHTML = filtered
      .map((req) => {
        const isUnmasked = revealedAadhaar.has(req.id);
        const aadhaarDisplay = req.aadhaar
          ? isUnmasked
            ? formatAadhaarGrouped(req.aadhaar)
            : maskAadhaar(req.aadhaar)
          : 'Direct Grant';
        const consentStamp = req.consentAcceptedAt
          ? `Signed ${new Date(req.consentAcceptedAt).toLocaleString()}`
          : 'Pending first unlock NDA signature';
        const mailDraft = req.status === 'approved' ? buildApprovalEmailText(req) : null;
        const mailtoHref = mailDraft
          ? `mailto:${encodeURIComponent(req.email)}?subject=${encodeURIComponent(mailDraft.subject)}&body=${encodeURIComponent(mailDraft.body)}`
          : '';
        const awaitingDel = pendingDeleteConfirm.has(req.id);

        return `
          <article class="vault-req-card status-${req.status}" data-req-id="${escapeHtml(req.id)}">
            <div class="vault-req-head">
              <div>
                <div class="vault-req-ref-row">
                  <span class="mono-tag">${escapeHtml(req.refCode)}</span>
                  <span class="vault-status-badge status-${req.status}">${req.status.toUpperCase()}</span>
                  <span class="vault-consent-badge ${req.consentAcceptedAt ? 'signed' : ''}">
                    ${escapeHtml(consentStamp)}
                  </span>
                </div>
                <h3 class="vault-req-name">${escapeHtml(req.fullName)}</h3>
              </div>
              <div class="vault-req-dates">
                <span>Submitted: ${escapeHtml(new Date(req.createdAt).toLocaleString())}</span>
                <span>Accesses: <strong>${req.accessCount || 0}</strong>${
          req.lastAccessedAt ? ` · Last ${escapeHtml(new Date(req.lastAccessedAt).toLocaleString())}` : ''
        }</span>
              </div>
            </div>

            <div class="vault-meta-grid">
              <div class="vault-meta-cell">
                <span class="vault-meta-lbl">EMAIL ID</span>
                <strong class="vault-meta-val">${escapeHtml(req.email)}</strong>
              </div>
              <div class="vault-meta-cell">
                <span class="vault-meta-lbl">MOBILE NUMBER</span>
                <strong class="vault-meta-val">${escapeHtml(req.mobile)}</strong>
              </div>
              <div class="vault-meta-cell">
                <span class="vault-meta-lbl">WORKING PROFESSION</span>
                <strong class="vault-meta-val">${escapeHtml(req.profession)}</strong>
              </div>
              <div class="vault-meta-cell">
                <span class="vault-meta-lbl">COMPANY / ORG</span>
                <strong class="vault-meta-val">${escapeHtml(req.company)}</strong>
              </div>
              <div class="vault-meta-cell">
                <span class="vault-meta-lbl">AADHAAR NUMBER</span>
                <div class="vault-aadhaar-row">
                  <strong class="vault-meta-val mono-val">${escapeHtml(aadhaarDisplay)}</strong>
                  ${
                    req.aadhaar
                      ? `<button type="button" class="vault-mini-btn" data-act="toggle-aadhaar" data-id="${escapeHtml(req.id)}">${
                          isUnmasked ? 'Hide' : 'Reveal'
                        }</button>`
                      : ''
                  }
                </div>
              </div>
              <div class="vault-meta-cell">
                <span class="vault-meta-lbl">ISSUED CODE</span>
                <strong class="vault-meta-val mono-val">${
                  req.customCodeOwnerCopy ? escapeHtml(req.customCodeOwnerCopy) : 'Not yet assigned'
                }</strong>
              </div>
            </div>

            <div class="vault-reason-block">
              <span class="vault-meta-lbl">REASON FOR ACCESS</span>
              <p class="vault-reason-text">${
                req.accessReason ? escapeHtml(req.accessReason) : 'No reason recorded.'
              }</p>
            </div>

            <div class="vault-req-controls">
              <div class="vault-assign-box">
                <label class="sr-only" for="code-${escapeHtml(req.id)}">Custom access code for ${escapeHtml(req.fullName)}</label>
                <input
                  type="text"
                  id="code-${escapeHtml(req.id)}"
                  class="vault-input vault-mono-input"
                  value="${req.customCodeOwnerCopy ? escapeHtml(req.customCodeOwnerCopy) : ''}"
                  placeholder="Type ANY custom access code (e.g. Kunal@99#View)"
                  data-code-input="${escapeHtml(req.id)}"
                />
                <button type="button" class="glass-toggle vault-sm-btn" data-act="suggest" data-id="${escapeHtml(req.id)}">
                  Suggest
                </button>
                <button type="button" class="btn-solid vault-sm-btn" data-act="approve" data-id="${escapeHtml(req.id)}">
                  ${Icons.check('ico-sm')}
                  <span>${req.status === 'approved' ? 'Update Code' : 'Approve &amp; Assign Code'}</span>
                </button>
              </div>

              <div class="vault-action-cluster">
                ${
                  req.status === 'approved' && req.customCodeOwnerCopy
                    ? `
                    <button type="button" class="glass-toggle vault-sm-btn" data-act="copy-code" data-id="${escapeHtml(req.id)}">
                      ${Icons.copy('ico-sm')}
                      <span>Copy Code</span>
                    </button>
                    <button type="button" class="glass-toggle vault-sm-btn" data-act="copy-email" data-id="${escapeHtml(req.id)}">
                      ${Icons.mail('ico-sm')}
                      <span>Copy Email Draft</span>
                    </button>
                    <a href="${mailtoHref}" class="glass-toggle vault-sm-btn">
                      <span>Open Email App</span>
                    </a>
                  `
                    : ''
                }
                ${
                  req.status === 'approved'
                    ? `<button type="button" class="glass-toggle vault-sm-btn warn-btn" data-act="revoke" data-id="${escapeHtml(req.id)}">Revoke</button>`
                    : ''
                }
                ${
                  req.status === 'pending'
                    ? `<button type="button" class="glass-toggle vault-sm-btn warn-btn" data-act="reject" data-id="${escapeHtml(req.id)}">Reject</button>`
                    : ''
                }
                <button type="button" class="glass-toggle vault-sm-btn danger-btn" data-act="${
                  awaitingDel ? 'confirm-delete' : 'ask-delete'
                }" data-id="${escapeHtml(req.id)}">
                  ${awaitingDel ? 'Confirm Delete' : 'Delete'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  };

  const showCorrectView = async () => {
    const authed = isAdminAuthenticated();
    if (loginView) loginView.hidden = authed;
    if (dashView) dashView.hidden = !authed;
    if (authed) await renderDashboard();
  };

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (loginErr) {
      loginErr.hidden = true;
      loginErr.textContent = '';
    }
    const res = await vaultStore.verifyAdminLogin(uInput?.value || '', pInput?.value || '');
    if (!res.ok) {
      if (loginErr) {
        loginErr.textContent = res.error || 'Authentication failed.';
        loginErr.hidden = false;
      }
      return;
    }
    if (pInput) pInput.value = '';
    await showCorrectView();
  });

  root.querySelector('#adminSignOutBtn')?.addEventListener('click', async () => {
    if (vaultStore.getStorageMode().mode === 'cloudflare-d1') {
      void fetch('/api/vault/admin/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    }
    setAdminAuthenticated(false);
    await showCorrectView();
  });

  refreshBtn?.addEventListener('click', async () => {
    const lbl = refreshBtn.querySelector('span');
    refreshBtn.disabled = true;
    if (lbl) lbl.textContent = 'Refreshing...';
    try {
      await renderDashboard();
      showToast('Dossiers synced.');
    } finally {
      refreshBtn.disabled = false;
      if (lbl) lbl.textContent = 'Refresh';
    }
  });

  root.querySelectorAll<HTMLButtonElement>('#adminFilterPills .pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = (btn.dataset.filter as 'all' | VaultRequestStatus) || 'all';
      root.querySelectorAll('#adminFilterPills .pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      void renderDashboard();
    });
  });

  searchInput?.addEventListener('input', () => {
    searchTerm = searchInput.value;
    void renderDashboard();
  });

  // Delegated actions for request cards
  requestListEl?.addEventListener('click', async (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    const id = btn.dataset.id;
    if (!act || !id) return;

    if (act === 'toggle-aadhaar') {
      if (revealedAadhaar.has(id)) revealedAadhaar.delete(id);
      else revealedAadhaar.add(id);
      await renderDashboard();
      return;
    }

    if (act === 'suggest') {
      const inp = requestListEl.querySelector<HTMLInputElement>(`input[data-code-input="${CSS.escape(id)}"]`);
      if (inp) inp.value = suggestCustomCode();
      return;
    }

    if (act === 'approve') {
      const inp = requestListEl.querySelector<HTMLInputElement>(`input[data-code-input="${CSS.escape(id)}"]`);
      const code = (inp?.value || '').trim();
      const res = await vaultStore.approveRequest(id, code);
      if (res.unauthorized) {
        setAdminAuthenticated(false);
        await showCorrectView();
        return;
      }
      if (!res.ok || !res.data) {
        showToast(res.error || 'Failed to approve request.');
        return;
      }
      showToast(`Approved ${res.data.email} with custom code "${res.data.customCodeOwnerCopy}".`);
      await renderDashboard();
      return;
    }

    if (act === 'copy-code' || act === 'copy-email') {
      const all = await vaultStore.listRequests().catch(() => []);
      const req = all.find((r) => r.id === id);
      if (!req) return;
      const text =
        act === 'copy-code'
          ? req.customCodeOwnerCopy || ''
          : buildApprovalEmailText(req).body;
      try {
        await navigator.clipboard.writeText(text);
        showToast(act === 'copy-code' ? 'Access code copied to clipboard.' : 'Approval email draft copied.');
      } catch {
        showToast('Clipboard blocked; copy directly from the code field.');
      }
      return;
    }

    if (act === 'revoke') {
      const res = await vaultStore.revokeRequest(id);
      if (res.unauthorized) {
        setAdminAuthenticated(false);
        await showCorrectView();
        return;
      }
      if (!res.ok) {
        showToast(res.error || 'Failed to revoke access.');
        return;
      }
      showToast('Access revoked. Any active session for this user is now invalidated.');
      await renderDashboard();
      return;
    }

    if (act === 'reject') {
      const res = await vaultStore.rejectRequest(id);
      if (res.unauthorized) {
        setAdminAuthenticated(false);
        await showCorrectView();
        return;
      }
      if (!res.ok) {
        showToast(res.error || 'Failed to reject request.');
        return;
      }
      showToast('Request marked as rejected.');
      await renderDashboard();
      return;
    }

    if (act === 'ask-delete') {
      pendingDeleteConfirm.add(id);
      await renderDashboard();
      return;
    }

    if (act === 'confirm-delete') {
      pendingDeleteConfirm.delete(id);
      const res = await vaultStore.deleteRequest(id);
      if (res.unauthorized) {
        setAdminAuthenticated(false);
        await showCorrectView();
        return;
      }
      if (!res.ok) {
        showToast(res.error || 'Failed to delete dossier.');
        return;
      }
      showToast('Dossier deleted.');
      await renderDashboard();
    }
  });

  // Modal helpers
  const openModal = (id: string) => root.querySelector(`#${id}`)?.classList.add('open');
  const closeAllModals = () => {
    root.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
  };

  root.querySelectorAll<HTMLButtonElement>('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });
  root.querySelectorAll<HTMLElement>('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeAllModals();
    });
  });

  // Direct Grant
  root.querySelector('#openDirectGrantBtn')?.addEventListener('click', () => openModal('directGrantModal'));
  root.querySelector('#dgSuggestBtn')?.addEventListener('click', () => {
    const inp = root.querySelector<HTMLInputElement>('#dgCode');
    if (inp) inp.value = suggestCustomCode();
  });
  root.querySelector<HTMLFormElement>('#directGrantForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = root.querySelector<HTMLElement>('#dgErr');
    if (errEl) errEl.hidden = true;
    const res = await vaultStore.createDirectGrant({
      fullName: root.querySelector<HTMLInputElement>('#dgName')?.value || '',
      email: root.querySelector<HTMLInputElement>('#dgEmail')?.value || '',
      customCode: root.querySelector<HTMLInputElement>('#dgCode')?.value || '',
      adminNote: root.querySelector<HTMLInputElement>('#dgNote')?.value || '',
    });
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error || 'Could not create direct grant.';
        errEl.hidden = false;
      }
      return;
    }
    (e.target as HTMLFormElement).reset();
    closeAllModals();
    showToast(`Direct grant issued for ${res.data?.email}.`);
    await renderDashboard();
  });

  // Security Rotation
  root.querySelector('#openSecurityBtn')?.addEventListener('click', () => openModal('securityModal'));
  root.querySelector<HTMLFormElement>('#securityRotateForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = root.querySelector<HTMLElement>('#secErr');
    if (errEl) errEl.hidden = true;
    const res = await vaultStore.updateAdminCredentials(
      root.querySelector<HTMLInputElement>('#secCurUser')?.value || '',
      root.querySelector<HTMLInputElement>('#secCurPass')?.value || '',
      root.querySelector<HTMLInputElement>('#secNewUser')?.value || '',
      root.querySelector<HTMLInputElement>('#secNewPass')?.value || ''
    );
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error || 'Could not update credentials.';
        errEl.hidden = false;
      }
      return;
    }
    (e.target as HTMLFormElement).reset();
    closeAllModals();
    showToast('Admin username & password updated securely.');
  });

  // Backup & Cloudflare D1 Modal
  root.querySelector('#openD1BackupBtn')?.addEventListener('click', () => openModal('d1BackupModal'));
  root.querySelector('#exportBackupBtn')?.addEventListener('click', async () => {
    try {
      const json = await vaultStore.exportBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kps-unfiltered-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Vault JSON backup downloaded.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed.';
      if (msg === 'ADMIN_UNAUTHORIZED') {
        setAdminAuthenticated(false);
        await showCorrectView();
        return;
      }
      showToast(msg);
    }
  });

  root.querySelector<HTMLInputElement>('#importBackupInput')?.addEventListener('change', async (e) => {
    const errEl = root.querySelector<HTMLElement>('#backupErr');
    if (errEl) errEl.hidden = true;
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await vaultStore.importBackup(text);
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error || 'Import failed.';
        errEl.hidden = false;
      }
      return;
    }
    closeAllModals();
    showToast(`Imported ${res.data?.count || 0} vault records.`);
    await renderDashboard();
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeAllModals();
  };
  const onVisibilityChange = () => {
    if (!document.hidden && isAdminAuthenticated()) {
      void renderDashboard();
    }
  };
  const onStorageSync = (e: StorageEvent) => {
    if (e.key === 'kps_vault_requests_v1' && isAdminAuthenticated()) {
      void renderDashboard();
    }
  };

  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('storage', onStorageSync);

  void syncStorageMode().then(() => showCorrectView());

  return () => {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('storage', onStorageSync);
  };
}
