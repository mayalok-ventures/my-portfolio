import { Icons } from '../components/Icons';
import {
  formatAadhaarGrouped,
  isValidEmail,
  LEGAL_CONSENT_VERSION,
  normalizeDigits,
  type VaultSession,
  validateAccessReason,
  vaultStore,
} from '../services/vaultStore';

const LEGAL_CLAUSES_HTML = `
  <div class="consent-doc-meta">
    <span>DOCUMENT ID: ${LEGAL_CONSENT_VERSION}</span>
    <span>JURISDICTION: INDIA (NOIDA / DELHI NCR COURTS)</span>
  </div>
  <h4>BINDING CONFIDENTIALITY, NON-DISCLOSURE &amp; RESTRICTED VIEWING AGREEMENT</h4>
  <p>
    Before requesting access to or entering <strong>Edition 03 — "The Unfiltered"</strong> curated by
    <strong>Kunal Pratap Singh</strong> ("Owner"), you ("Authorized Viewer") must read, scroll through,
    and legally bind yourself to every term set forth below. This edition contains private, unredacted
    personal thoughts, life contradictions, reflections, and autobiographical records not intended for
    public circulation.
  </p>

  <ol class="consent-clause-list">
    <li>
      <strong>STRICTLY PERSONAL SINGLE-VIEWER LICENSE:</strong>
      Access, if approved by the Owner, is granted solely and exclusively to the verified individual
      whose Real Name, Mobile Number, Email ID, Profession, Company, and 12-digit Aadhaar Number are
      recorded in the verification dossier. Your custom access code is non-transferable and cannot be
      shared with friends, family, colleagues, journalists, employers, or AI systems.
    </li>
    <li>
      <strong>ABSOLUTE PROHIBITION ON SHOWING OR THIRD-PARTY DISPLAY:</strong>
      You agree unconditionally that you will <strong>NOT</strong> show, display, project, screen-share,
      read aloud for recording, or make visible any portion of "The Unfiltered" to any other person—neither
      physically over your shoulder nor digitally via video call, messaging apps, cloud drives, or websites.
    </li>
    <li>
      <strong>NO SCREENSHOTS, RECORDING, COPYING, OR SCRAPING:</strong>
      Taking screenshots, screen recordings, mobile camera photographs of the display, printing to PDF,
      copy-pasting text, inspecting/extracting DOM source payloads, or archiving any entry in any medium
      is strictly forbidden. Active viewing sessions carry identity watermarks and server/audit timestamps
      bound directly to your submitted Email ID and Reference Code.
    </li>
    <li>
      <strong>MANDATORY IDENTITY VERIFICATION &amp; MANUAL APPROVAL:</strong>
      Submission of the verification form does not guarantee entry. The Owner personally reviews your
      submitted Real Name, Mobile Number, Email ID, Profession, Company, and Aadhaar Number before manually
      generating and sending a bespoke access code to your verified Email ID. Access may be revoked at any
      instant without prior notice.
    </li>
    <li>
      <strong>LEGAL ACTION, CIVIL DAMAGES &amp; CRIMINAL PROSECUTION:</strong>
      Any breach of this agreement—including showing this page to any third party, leaking excerpts,
      publishing screenshots, impersonating identity, or tampering with access controls—will result in
      immediate termination of access and <strong>formal legal proceedings (legal case)</strong> initiated
      against you under applicable Indian law, including the <strong>Information Technology Act, 2000</strong>
      (unauthorised access, breach of confidentiality &amp; privacy), relevant provisions of the
      <strong>Bharatiya Nyaya Sanhita (BNS) / Indian Penal Code</strong>, and civil breach-of-confidence
      actions for injunctive relief, statutory penalties, reputational damages, and full recovery of legal costs.
    </li>
  </ol>

  <div class="consent-warning-box">
    <strong>FINAL NOTICE PRIOR TO ACCEPTANCE:</strong> If you do not accept strict personal secrecy or
    cannot commit to never showing or distributing this private archive to anyone else, close this page
    immediately and do not submit an identity request.
  </div>
`;

export function renderUnfilteredVaultGate(): string {
  return `
    <section class="vault-gate-sec" id="unfilteredVaultGate">
      <div class="container">
        <div class="vault-hero-head">
          <div class="vault-classified-pill">
            ${Icons.lock('ico-sm')}
            <span>03 / RESTRICTED PERSONAL ARCHIVE · MANUAL OWNER CLEARANCE</span>
          </div>
          <h1 class="display-title vault-title">The Unfiltered is <em>sealed.</em></h1>
          <p class="body-copy vault-subtitle">
            Private, raw writing not open to public browsing. Entry requires signing the mandatory Legal
            Confidentiality &amp; Non-Disclosure Agreement, submitting verified personal identity credentials,
            and receiving an owner-issued personal access code.
          </p>
        </div>

        <div class="vault-mode-tabs" role="tablist" aria-label="Vault access mode">
          <button type="button" role="tab" class="vault-mode-btn active" id="tabRequestBtn" data-vault-tab="request" aria-selected="true">
            ${Icons.shield('ico-sm')}
            <span>01 / Request Access &amp; Consent</span>
          </button>
          <button type="button" role="tab" class="vault-mode-btn" id="tabUnlockBtn" data-vault-tab="unlock" aria-selected="false">
            ${Icons.key('ico-sm')}
            <span>02 / Enter Access Code</span>
          </button>
        </div>

        <!-- PANEL 1: REQUEST ACCESS (STEP 1 LEGAL CONSENT -> STEP 2 IDENTITY FORM -> STEP 3 PENDING) -->
        <div class="vault-panel" id="vaultPanelRequest" role="tabpanel" aria-labelledby="tabRequestBtn">
          <!-- STEP 1: MANDATORY LEGAL CONSENT PAGE -->
          <div class="vault-consent-dossier" id="vaultConsentStep">
            <div class="vault-dossier-top">
              <div>
                <div class="sec-label" style="margin-bottom:6px">Step 01 of 02 · Mandatory Legal Agreement</div>
                <h2 class="serif-head">Read &amp; Execute Before Revealing Identity Form</h2>
              </div>
              <div class="vault-step-chip">MANDATORY NDA</div>
            </div>

            <div class="consent-progress-wrap" aria-hidden="true">
              <div class="consent-progress-label">
                <span>LEGAL DOCUMENT SCROLL PROGRESS</span>
                <span id="consentScrollPct">0% READ</span>
              </div>
              <div class="consent-progress-track">
                <div class="consent-progress-fill" id="consentProgressFill"></div>
              </div>
            </div>

            <div class="consent-scroll-box" id="vaultConsentScroll" tabindex="0" data-lenis-prevent>
              ${LEGAL_CLAUSES_HTML}
            </div>

            <div class="consent-scroll-status" id="consentScrollNotice">
              Scroll cleanly to the bottom of this Legal Confidentiality Agreement to unlock signature checkboxes.
            </div>

            <fieldset class="consent-accept-box" id="consentAcceptFieldset" disabled>
              <legend class="sr-only">Legal Agreement Declarations</legend>

              <label class="vault-check-row">
                <input type="checkbox" id="chkPersonalOnly" />
                <span>I confirm I am viewing this archive strictly for myself and will never display or show it to any other person.</span>
              </label>

              <label class="vault-check-row">
                <input type="checkbox" id="chkNoShare" />
                <span>I will not take screenshots, record the screen, photograph, copy, or distribute any text or detail from "The Unfiltered".</span>
              </label>

              <label class="vault-check-row">
                <input type="checkbox" id="chkLegalLiability" />
                <span>I understand and legally agree that any unauthorized sharing or disclosure will result in a formal legal case and full liability for damages under Indian law.</span>
              </label>

              <div class="vault-sig-row">
                <div class="vault-field">
                  <label for="consentTypedSig">Type <strong>I AGREE</strong> as your binding digital signature</label>
                  <input type="text" id="consentTypedSig" class="vault-input" autocomplete="off" placeholder="Type I AGREE" />
                  <div class="vault-field-err" id="errConsentSig"></div>
                </div>
                <button type="button" class="btn-solid vault-primary-btn" id="proceedToIdentityBtn" disabled>
                  <span>Proceed to Identity Verification</span>
                  ${Icons.arrowRight()}
                </button>
              </div>
            </fieldset>
          </div>

          <!-- STEP 2: 6-FIELD IDENTITY VERIFICATION FORM -->
          <div class="vault-identity-dossier" id="vaultIdentityStep" hidden>
            <div class="vault-dossier-top">
              <div>
                <div class="sec-label" style="margin-bottom:6px">Step 02 of 02 · Identity Verification</div>
                <h2 class="serif-head">Submit Verified Credentials for Owner Approval</h2>
              </div>
              <button type="button" class="vault-ghost-link" id="backToConsentBtn">Review Legal Agreement</button>
            </div>

            <div class="consent-signed-stamp" id="consentSignedStamp">
              ${Icons.check('ico-sm')}
              <div>
                <strong>LEGAL NDA SIGNED &amp; BOUND</strong>
                <span id="consentSignedMeta">Agreement ${LEGAL_CONSENT_VERSION} executed.</span>
              </div>
            </div>

            <form id="vaultIdentityForm" novalidate>
              <div class="vault-form-grid">
                <div class="vault-field">
                  <label for="reqFullName">Real Name <span class="req-star">*</span></label>
                  <input type="text" id="reqFullName" class="vault-input" autocomplete="name" placeholder="Full legal name as per ID" required />
                  <div class="vault-field-err" id="errFullName"></div>
                </div>

                <div class="vault-field">
                  <label for="reqMobile">Mobile Number <span class="req-star">*</span></label>
                  <input type="tel" id="reqMobile" class="vault-input" autocomplete="tel" placeholder="+91 98XXXXXXXX" required />
                  <div class="vault-field-err" id="errMobile"></div>
                </div>

                <div class="vault-field">
                  <label for="reqEmail">Email ID <span class="req-star">*</span></label>
                  <input type="email" id="reqEmail" class="vault-input" autocomplete="email" placeholder="Where your access code will be sent" required />
                  <div class="vault-field-err" id="errEmail"></div>
                </div>

                <div class="vault-field">
                  <label for="reqProfession">Working Profession <span class="req-star">*</span></label>
                  <input type="text" id="reqProfession" class="vault-input" placeholder="e.g. Product Manager, Founder, Engineer" required />
                  <div class="vault-field-err" id="errProfession"></div>
                </div>

                <div class="vault-field">
                  <label for="reqCompany">Company / Organization <span class="req-star">*</span></label>
                  <input type="text" id="reqCompany" class="vault-input" autocomplete="organization" placeholder="Current company or institution" required />
                  <div class="vault-field-err" id="errCompany"></div>
                </div>

                <div class="vault-field">
                  <label for="reqAadhaar">Aadhaar Number <span class="req-star">*</span></label>
                  <input type="text" id="reqAadhaar" class="vault-input vault-mono-input" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="XXXX XXXX XXXX" required />
                  <div class="vault-field-err" id="errAadhaar"></div>
                </div>

                <div class="vault-field vault-field-full">
                  <div class="vault-reason-label-row">
                    <label for="reqReason">Reason for Requesting Access <span class="req-star">*</span></label>
                    <span class="vault-reason-counter" id="reasonCounter">0 / 60 chars · 0 / 10 words</span>
                  </div>
                  <textarea id="reqReason" rows="3" class="vault-input vault-textarea" placeholder="Explain clearly in more than 1 line why you want access to The Unfiltered and how you know Kunal or his work..." required></textarea>
                  <div class="vault-field-err" id="errReason"></div>
                </div>
              </div>

              <div class="vault-form-banner-err" id="identityFormBannerErr" hidden></div>

              <div class="vault-form-actions">
                <p class="vault-form-note">
                  All 7 fields are mandatory and verified manually by Kunal before issuing a custom code to your Email ID.
                </p>
                <button type="submit" class="btn-solid vault-primary-btn" id="submitIdentityBtn">
                  ${Icons.lock('ico-sm')}
                  <span>Submit Identity for Manual Approval</span>
                </button>
              </div>
            </form>
          </div>

          <!-- STEP 3: PENDING APPROVAL RECEIPT -->
          <div class="vault-pending-dossier" id="vaultPendingStep" hidden>
            <div class="vault-pending-badge">
              ${Icons.shield('ico-sm')}
              <span>VERIFICATION QUEUED · AWAITING OWNER APPROVAL</span>
            </div>
            <h2 class="display-title" style="font-size:clamp(1.7rem,3vw,2.4rem)">Identity Dossier Recorded.</h2>
            <p class="body-copy">
              Your verification details for <strong id="pendingEmailLbl"></strong> have been submitted for review under
              Reference Code <strong class="mono-tag" id="pendingRefLbl"></strong>. Once Kunal manually approves
              your request, your unique access code will be dispatched to that Email ID.
            </p>
            <div class="vault-pending-actions">
              <button type="button" class="btn-solid" id="goToUnlockAfterSubmitBtn">
                ${Icons.key('ico-sm')}
                <span>I Already Have My Code</span>
              </button>
              <button type="button" class="btn-ghost" id="submitAnotherReqBtn">Submit Different Identity</button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: ENTER APPROVED EMAIL + CUSTOM ACCESS CODE -->
        <div class="vault-panel" id="vaultPanelUnlock" role="tabpanel" aria-labelledby="tabUnlockBtn" hidden>
          <div class="vault-unlock-dossier">
            <div class="vault-dossier-top">
              <div>
                <div class="sec-label" style="margin-bottom:6px">Authorized Access Only</div>
                <h2 class="serif-head">Enter Approved Email &amp; Personal Code</h2>
              </div>
              <div class="vault-step-chip">VERIFIED ENTRY</div>
            </div>

            <form id="vaultUnlockForm" novalidate>
              <div class="vault-unlock-grid">
                <div class="vault-field">
                  <label for="unlockEmail">Approved Email ID <span class="req-star">*</span></label>
                  <input type="email" id="unlockEmail" class="vault-input" autocomplete="email" placeholder="you@domain.com" required />
                  <div class="vault-field-err" id="errUnlockEmail"></div>
                </div>

                <div class="vault-field">
                  <label for="unlockCode">Personal Access Code <span class="req-star">*</span></label>
                  <div class="vault-pass-wrap">
                    <input type="password" id="unlockCode" class="vault-input vault-mono-input" autocomplete="off" placeholder="Enter exact code from your email" required />
                    <button type="button" class="vault-eye-btn" id="toggleUnlockCodeBtn" aria-label="Toggle access code visibility">
                      ${Icons.eye('ico-sm')}
                    </button>
                  </div>
                  <div class="vault-field-err" id="errUnlockCode"></div>
                </div>
              </div>

              <div class="vault-reaffirm-box">
                <div class="vault-reaffirm-head">
                  <strong>Legal Confidentiality Reminder (${LEGAL_CONSENT_VERSION})</strong>
                  <button type="button" class="vault-ghost-link" id="openConsentModalBtn">Read Full Legal Agreement</button>
                </div>
                <p>
                  Sharing, displaying to any other person, screenshotting, or leaking Edition 03 triggers civil &amp;
                  criminal legal action against your verified identity record.
                </p>
                <label class="vault-check-row" style="margin-top:10px">
                  <input type="checkbox" id="unlockConsentCheck" />
                  <span>I reaffirm the Legal Confidentiality &amp; Non-Disclosure Agreement — I will not show this page to anyone else.</span>
                </label>
                <div class="vault-field-err" id="errUnlockConsent"></div>
              </div>

              <div class="vault-form-banner-err" id="unlockErrorBanner" hidden></div>

              <div class="vault-form-actions">
                <button type="button" class="btn-ghost" id="needRequestBtn">Don't have a code? Request Access</button>
                <button type="submit" class="btn-solid vault-primary-btn" id="unlockVaultBtn">
                  ${Icons.key('ico-sm')}
                  <span>Verify &amp; Unlock Archive</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- FULL LEGAL CONSENT MODAL (For Direct Grants & On-Demand Inspection) -->
      <div class="modal-backdrop" id="vaultConsentModal" role="dialog" aria-modal="true" aria-labelledby="consentModalTitle">
        <div class="modal-card vault-consent-modal-card">
          <div class="ed-lightbox-top">
            <div>
              <div class="sec-label" style="margin-bottom:4px">Binding Legal Agreement</div>
              <h3 class="serif-head" id="consentModalTitle">Confidentiality &amp; Legal Liability Notice</h3>
            </div>
            <button type="button" class="glass-toggle" id="closeConsentModalBtn" aria-label="Close legal agreement">
              ${Icons.close()}
            </button>
          </div>

          <div class="consent-scroll-box modal-scroll-box" id="modalConsentScroll" tabindex="0" data-lenis-prevent>
            ${LEGAL_CLAUSES_HTML}
          </div>

          <div class="vault-modal-foot" id="modalDirectSignBox" hidden>
            <div class="consent-scroll-status" id="modalConsentStatus">
              Direct-invited viewer: scroll to the bottom and sign below before first entry.
            </div>
            <fieldset class="consent-accept-box" id="modalConsentFieldset" disabled>
              <label class="vault-check-row">
                <input type="checkbox" id="mChkPersonal" />
                <span>Strictly personal access only — never display to any third party.</span>
              </label>
              <label class="vault-check-row">
                <input type="checkbox" id="mChkNoCapture" />
                <span>No screenshots, screen-recording, copying, or distribution.</span>
              </label>
              <label class="vault-check-row">
                <input type="checkbox" id="mChkLegal" />
                <span>Full acceptance of legal prosecution / legal case upon violation.</span>
              </label>
              <div class="vault-sig-row">
                <input type="text" id="mTypedSig" class="vault-input" autocomplete="off" placeholder="Type I AGREE" />
                <button type="button" class="btn-solid" id="mCompleteUnlockBtn" disabled>
                  <span>Sign &amp; Unlock Now</span>
                </button>
              </div>
            </fieldset>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function bindUnfilteredVaultGate(
  root: HTMLElement,
  onUnlocked: (session: VaultSession) => void
): () => void {
  let consentSignedAt: string | null = null;
  let consentScrolledToEnd = false;
  let pendingUnlockCreds: { email: string; code: string } | null = null;

  const tabReq = root.querySelector<HTMLButtonElement>('#tabRequestBtn');
  const tabUnlock = root.querySelector<HTMLButtonElement>('#tabUnlockBtn');
  const panelReq = root.querySelector<HTMLElement>('#vaultPanelRequest');
  const panelUnlock = root.querySelector<HTMLElement>('#vaultPanelUnlock');

  const switchTab = (mode: 'request' | 'unlock') => {
    const isReq = mode === 'request';
    tabReq?.classList.toggle('active', isReq);
    tabUnlock?.classList.toggle('active', !isReq);
    tabReq?.setAttribute('aria-selected', String(isReq));
    tabUnlock?.setAttribute('aria-selected', String(!isReq));
    if (panelReq) panelReq.hidden = !isReq;
    if (panelUnlock) panelUnlock.hidden = isReq;
  };

  tabReq?.addEventListener('click', () => switchTab('request'));
  tabUnlock?.addEventListener('click', () => switchTab('unlock'));
  root.querySelector('#needRequestBtn')?.addEventListener('click', () => switchTab('request'));

  // Step 1: Mandatory Legal Consent Scroll + Checkboxes + "I AGREE"
  const consentScroll = root.querySelector<HTMLElement>('#vaultConsentScroll');
  const progressFill = root.querySelector<HTMLElement>('#consentProgressFill');
  const progressPct = root.querySelector<HTMLElement>('#consentScrollPct');
  const scrollNotice = root.querySelector<HTMLElement>('#consentScrollNotice');
  const acceptFieldset = root.querySelector<HTMLFieldSetElement>('#consentAcceptFieldset');
  const chkPersonal = root.querySelector<HTMLInputElement>('#chkPersonalOnly');
  const chkNoShare = root.querySelector<HTMLInputElement>('#chkNoShare');
  const chkLegal = root.querySelector<HTMLInputElement>('#chkLegalLiability');
  const typedSig = root.querySelector<HTMLInputElement>('#consentTypedSig');
  const errConsentSig = root.querySelector<HTMLElement>('#errConsentSig');
  const proceedBtn = root.querySelector<HTMLButtonElement>('#proceedToIdentityBtn');

  const evaluateStep1Ready = () => {
    const sigOk = (typedSig?.value || '').trim().toUpperCase() === 'I AGREE';
    if (typedSig?.value && !sigOk && errConsentSig) {
      errConsentSig.textContent = 'Type exact phrase: I AGREE';
    } else if (errConsentSig) {
      errConsentSig.textContent = '';
    }
    const allOk =
      consentScrolledToEnd &&
      Boolean(chkPersonal?.checked) &&
      Boolean(chkNoShare?.checked) &&
      Boolean(chkLegal?.checked) &&
      sigOk;
    if (proceedBtn) proceedBtn.disabled = !allOk;
  };

  const checkConsentScroll = () => {
    if (!consentScroll) return;
    const maxScroll = Math.max(1, consentScroll.scrollHeight - consentScroll.clientHeight);
    const ratio = Math.min(1, Math.max(0, consentScroll.scrollTop / maxScroll));
    const pct = consentScroll.scrollHeight <= consentScroll.clientHeight + 8 ? 100 : Math.round(ratio * 100);
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressPct) progressPct.textContent = `${pct}% READ`;

    if (
      consentScroll.scrollTop + consentScroll.clientHeight >= consentScroll.scrollHeight - 24 ||
      consentScroll.scrollHeight <= consentScroll.clientHeight + 8
    ) {
      consentScrolledToEnd = true;
      if (acceptFieldset) acceptFieldset.disabled = false;
      if (scrollNotice) {
        scrollNotice.textContent =
          'Agreement read in full. Confirm all 3 declarations and type "I AGREE" below to continue.';
        scrollNotice.classList.add('ready');
      }
      evaluateStep1Ready();
    }
  };

  consentScroll?.addEventListener('scroll', checkConsentScroll, { passive: true });
  // Trigger initial check in case viewport makes scrollHeight small
  requestAnimationFrame(checkConsentScroll);

  [chkPersonal, chkNoShare, chkLegal].forEach((cb) => cb?.addEventListener('change', evaluateStep1Ready));
  typedSig?.addEventListener('input', evaluateStep1Ready);

  const step1Box = root.querySelector<HTMLElement>('#vaultConsentStep');
  const step2Box = root.querySelector<HTMLElement>('#vaultIdentityStep');
  const step3Box = root.querySelector<HTMLElement>('#vaultPendingStep');
  const consentSignedMeta = root.querySelector<HTMLElement>('#consentSignedMeta');

  proceedBtn?.addEventListener('click', () => {
    consentSignedAt = new Date().toISOString();
    if (step1Box) step1Box.hidden = true;
    if (step2Box) step2Box.hidden = false;
    if (consentSignedMeta) {
      consentSignedMeta.textContent = `${LEGAL_CONSENT_VERSION} · Signed ${new Date(consentSignedAt).toLocaleString()}`;
    }
    root.querySelector<HTMLInputElement>('#reqFullName')?.focus();
  });

  root.querySelector('#backToConsentBtn')?.addEventListener('click', () => {
    if (step2Box) step2Box.hidden = true;
    if (step1Box) step1Box.hidden = false;
  });

  // Step 2: 6-Field Identity Form + Reason for Access + Aadhaar formatting
  const form = root.querySelector<HTMLFormElement>('#vaultIdentityForm');
  const fName = root.querySelector<HTMLInputElement>('#reqFullName');
  const fMobile = root.querySelector<HTMLInputElement>('#reqMobile');
  const fEmail = root.querySelector<HTMLInputElement>('#reqEmail');
  const fProf = root.querySelector<HTMLInputElement>('#reqProfession');
  const fCompany = root.querySelector<HTMLInputElement>('#reqCompany');
  const fAadhaar = root.querySelector<HTMLInputElement>('#reqAadhaar');
  const fReason = root.querySelector<HTMLTextAreaElement>('#reqReason');
  const reasonCounter = root.querySelector<HTMLElement>('#reasonCounter');
  const bannerErr = root.querySelector<HTMLElement>('#identityFormBannerErr');

  fAadhaar?.addEventListener('input', () => {
    fAadhaar.value = formatAadhaarGrouped(fAadhaar.value);
  });

  fReason?.addEventListener('input', () => {
    const check = validateAccessReason(fReason.value);
    if (reasonCounter) {
      reasonCounter.textContent = `${check.chars} / 60 chars · ${check.words} / 10 words`;
      reasonCounter.classList.toggle('valid', check.ok);
    }
    if (check.ok) setErr('#errReason', '');
  });

  const setErr = (id: string, msg: string) => {
    const el = root.querySelector<HTMLElement>(id);
    if (el) el.textContent = msg;
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (bannerErr) {
      bannerErr.hidden = true;
      bannerErr.textContent = '';
    }
    ['#errFullName', '#errMobile', '#errEmail', '#errProfession', '#errCompany', '#errAadhaar', '#errReason'].forEach(
      (id) => setErr(id, '')
    );

    const fullName = (fName?.value || '').trim();
    const mobile = (fMobile?.value || '').trim();
    const email = (fEmail?.value || '').trim();
    const profession = (fProf?.value || '').trim();
    const company = (fCompany?.value || '').trim();
    const aadhaar = normalizeDigits(fAadhaar?.value || '');
    const accessReason = (fReason?.value || '').trim();
    const reasonCheck = validateAccessReason(accessReason);

    let invalid = false;
    if (fullName.length < 2) {
      setErr('#errFullName', 'Enter your real full legal name.');
      invalid = true;
    }
    const mobileDigits = normalizeDigits(mobile);
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      setErr('#errMobile', 'Enter a valid 10–15 digit mobile number.');
      invalid = true;
    }
    if (!isValidEmail(email)) {
      setErr('#errEmail', 'Enter a valid email address.');
      invalid = true;
    }
    if (profession.length < 2) {
      setErr('#errProfession', 'Enter your current working profession.');
      invalid = true;
    }
    if (company.length < 2) {
      setErr('#errCompany', 'Enter your company or organization.');
      invalid = true;
    }
    if (aadhaar.length !== 12) {
      setErr('#errAadhaar', 'Aadhaar Number must be exactly 12 digits.');
      invalid = true;
    }
    if (!reasonCheck.ok) {
      setErr('#errReason', reasonCheck.error || 'Write a detailed multi-line reason.');
      invalid = true;
    }
    if (invalid) return;

    const submitBtn = root.querySelector<HTMLButtonElement>('#submitIdentityBtn');
    const submitLbl = submitBtn?.querySelector('span');
    const prevLbl = submitLbl?.textContent || 'Submit Identity for Manual Approval';
    if (submitBtn) submitBtn.disabled = true;
    if (submitLbl) submitLbl.textContent = 'Submitting...';

    let res;
    try {
      res = await vaultStore.submitRequest({
        fullName,
        mobile,
        email,
        profession,
        company,
        aadhaar,
        accessReason,
        consentVersion: LEGAL_CONSENT_VERSION,
        consentAcceptedAt: consentSignedAt || new Date().toISOString(),
      });
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitLbl) submitLbl.textContent = prevLbl;
    }

    if (!res.ok || !res.data) {
      if (bannerErr) {
        bannerErr.textContent = res.error || 'Could not submit request.';
        bannerErr.hidden = false;
      }
      return;
    }

    const emailLbl = root.querySelector('#pendingEmailLbl');
    const refLbl = root.querySelector('#pendingRefLbl');
    if (emailLbl) emailLbl.textContent = res.data.email;
    if (refLbl) refLbl.textContent = res.data.refCode;
    if (step2Box) step2Box.hidden = true;
    if (step3Box) step3Box.hidden = false;
  });

  root.querySelector('#goToUnlockAfterSubmitBtn')?.addEventListener('click', () => {
    const submittedEmail = root.querySelector('#pendingEmailLbl')?.textContent || '';
    const uEmail = root.querySelector<HTMLInputElement>('#unlockEmail');
    if (uEmail && submittedEmail) uEmail.value = submittedEmail;
    switchTab('unlock');
  });

  root.querySelector('#submitAnotherReqBtn')?.addEventListener('click', () => {
    form?.reset();
    if (step3Box) step3Box.hidden = true;
    if (step2Box) step2Box.hidden = false;
  });

  // Panel 2: Unlock flow + password eye toggle + Direct-Grant Full Consent Modal
  const unlockForm = root.querySelector<HTMLFormElement>('#vaultUnlockForm');
  const unlockEmail = root.querySelector<HTMLInputElement>('#unlockEmail');
  const unlockCode = root.querySelector<HTMLInputElement>('#unlockCode');
  const toggleCodeBtn = root.querySelector<HTMLButtonElement>('#toggleUnlockCodeBtn');
  const unlockConsent = root.querySelector<HTMLInputElement>('#unlockConsentCheck');
  const unlockErrBanner = root.querySelector<HTMLElement>('#unlockErrorBanner');

  toggleCodeBtn?.addEventListener('click', () => {
    if (!unlockCode) return;
    const isPass = unlockCode.type === 'password';
    unlockCode.type = isPass ? 'text' : 'password';
    toggleCodeBtn.innerHTML = isPass ? Icons.eyeOff('ico-sm') : Icons.eye('ico-sm');
  });

  const consentModal = root.querySelector<HTMLElement>('#vaultConsentModal');
  const modalScroll = root.querySelector<HTMLElement>('#modalConsentScroll');
  const modalDirectBox = root.querySelector<HTMLElement>('#modalDirectSignBox');
  const modalStatus = root.querySelector<HTMLElement>('#modalConsentStatus');
  const modalFieldset = root.querySelector<HTMLFieldSetElement>('#modalConsentFieldset');
  const mChk1 = root.querySelector<HTMLInputElement>('#mChkPersonal');
  const mChk2 = root.querySelector<HTMLInputElement>('#mChkNoCapture');
  const mChk3 = root.querySelector<HTMLInputElement>('#mChkLegal');
  const mTyped = root.querySelector<HTMLInputElement>('#mTypedSig');
  const mBtn = root.querySelector<HTMLButtonElement>('#mCompleteUnlockBtn');
  let modalScrolled = false;

  const evaluateModalReady = () => {
    const ok =
      modalScrolled &&
      Boolean(mChk1?.checked) &&
      Boolean(mChk2?.checked) &&
      Boolean(mChk3?.checked) &&
      (mTyped?.value || '').trim().toUpperCase() === 'I AGREE';
    if (mBtn) mBtn.disabled = !ok;
  };

  const checkModalScroll = () => {
    if (!modalScroll) return;
    if (
      modalScroll.scrollTop + modalScroll.clientHeight >= modalScroll.scrollHeight - 24 ||
      modalScroll.scrollHeight <= modalScroll.clientHeight + 8
    ) {
      modalScrolled = true;
      if (modalFieldset) modalFieldset.disabled = false;
      if (modalStatus) modalStatus.textContent = 'Agreement scrolled. Confirm declarations & type "I AGREE".';
      evaluateModalReady();
    }
  };

  modalScroll?.addEventListener('scroll', checkModalScroll, { passive: true });
  [mChk1, mChk2, mChk3].forEach((c) => c?.addEventListener('change', evaluateModalReady));
  mTyped?.addEventListener('input', evaluateModalReady);

  const openModal = (requireFullSign: boolean) => {
    pendingUnlockCreds = requireFullSign
      ? { email: (unlockEmail?.value || '').trim(), code: (unlockCode?.value || '').trim() }
      : null;
    if (modalDirectBox) modalDirectBox.hidden = !requireFullSign;
    modalScrolled = false;
    if (modalFieldset) modalFieldset.disabled = true;
    [mChk1, mChk2, mChk3].forEach((c) => {
      if (c) c.checked = false;
    });
    if (mTyped) mTyped.value = '';
    if (mBtn) mBtn.disabled = true;
    if (modalScroll) modalScroll.scrollTop = 0;
    consentModal?.classList.add('open');
    requestAnimationFrame(checkModalScroll);
  };

  const closeModal = () => {
    consentModal?.classList.remove('open');
    pendingUnlockCreds = null;
  };

  root.querySelector('#openConsentModalBtn')?.addEventListener('click', () => openModal(false));
  root.querySelector('#closeConsentModalBtn')?.addEventListener('click', closeModal);
  consentModal?.addEventListener('click', (e) => {
    if (e.target === consentModal) closeModal();
  });

  mBtn?.addEventListener('click', async () => {
    if (!pendingUnlockCreds) return;
    const res = await vaultStore.verifyUnlock(
      pendingUnlockCreds.email,
      pendingUnlockCreds.code,
      true,
      new Date().toISOString()
    );
    if (!res.ok || !res.data) {
      closeModal();
      if (unlockErrBanner) {
        unlockErrBanner.textContent = res.error || 'Access verification failed.';
        unlockErrBanner.hidden = false;
      }
      return;
    }
    const session = res.data;
    closeModal();
    onUnlocked(session);
  });

  unlockForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setErr('#errUnlockEmail', '');
    setErr('#errUnlockCode', '');
    setErr('#errUnlockConsent', '');
    if (unlockErrBanner) {
      unlockErrBanner.hidden = true;
      unlockErrBanner.textContent = '';
    }

    const email = (unlockEmail?.value || '').trim();
    const code = (unlockCode?.value || '').trim();
    let invalid = false;
    if (!isValidEmail(email)) {
      setErr('#errUnlockEmail', 'Enter your approved email address.');
      invalid = true;
    }
    if (!code) {
      setErr('#errUnlockCode', 'Enter your personal access code.');
      invalid = true;
    }
    if (!unlockConsent?.checked) {
      setErr('#errUnlockConsent', 'Accept the Legal Confidentiality confirmation to proceed.');
      invalid = true;
    }
    if (invalid) return;

    const unlockBtn = root.querySelector<HTMLButtonElement>('#unlockVaultBtn');
    const unlockLbl = unlockBtn?.querySelector('span');
    const prevUnlockLbl = unlockLbl?.textContent || 'Verify & Unlock Archive';
    if (unlockBtn) unlockBtn.disabled = true;
    if (unlockLbl) unlockLbl.textContent = 'Verifying...';

    try {
      // If user is Direct Grant (consentAcceptedAt is null), require full Legal Consent execution first
      const record = await vaultStore.getStatusByEmail(email);
      if (record && record.status === 'approved' && !record.consentAcceptedAt) {
        openModal(true);
        return;
      }

      const res = await vaultStore.verifyUnlock(email, code, true, new Date().toISOString());
      if (!res.ok || !res.data) {
        if (unlockErrBanner) {
          unlockErrBanner.textContent = res.error || 'Verification failed.';
          unlockErrBanner.hidden = false;
        }
        return;
      }
      onUnlocked(res.data);
    } finally {
      if (unlockBtn) unlockBtn.disabled = false;
      if (unlockLbl) unlockLbl.textContent = prevUnlockLbl;
    }
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && consentModal?.classList.contains('open')) closeModal();
  };
  document.addEventListener('keydown', onKey);

  return () => {
    document.removeEventListener('keydown', onKey);
  };
}
