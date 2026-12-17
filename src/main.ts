import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/vault.css';
import './styles/studio.css';
import './styles/editorial-glass.css';

import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FrostedGlassRenderer } from './engine/FrostedGlassRenderer';
import { PHASES, type PhaseId } from './data/portfolioData';
import { Icons } from './components/Icons';
import { renderFooter, renderShellHeader } from './components/Shell';
import { initEditorialMotion } from './motion/editorialMotion';
import { bindPersonPhase, renderPersonPhase } from './pages/PersonPhase';
import { bindArchitectPhase, renderArchitectPhase } from './pages/ArchitectPhase';
import { bindUnfilteredVaultGate, renderUnfilteredVaultGate } from './pages/UnfilteredVaultGate';
import { bindVaultAdminPanel, renderVaultAdminPanel } from './pages/VaultAdminPanel';
import {
  ADMIN_ROUTE_PATH,
  clearVaultSession,
  getActiveVaultSession,
  type VaultSession,
  vaultStore,
} from './services/vaultStore';

gsap.registerPlugin(ScrollTrigger);

type AppRoute = { kind: 'admin' } | { kind: 'phase'; phase: PhaseId };

function resolveRouteFromPath(pathname: string): AppRoute {
  const p = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (p === ADMIN_ROUTE_PATH || p === `${ADMIN_ROUTE_PATH}.html`) {
    return { kind: 'admin' };
  }
  if (p === '/business' || p === '/business.html' || p === '/architect' || p === '/the-architect') {
    return { kind: 'phase', phase: 'architect' };
  }
  if (p === '/vision' || p === '/vision.html' || p === '/unfiltered' || p === '/the-unfiltered') {
    return { kind: 'phase', phase: 'unfiltered' };
  }
  return { kind: 'phase', phase: 'person' };
}

const appRoot = document.getElementById('app')!;
const stageCanvas = document.getElementById('glass-stage') as HTMLCanvasElement;

let glassRenderer: FrostedGlassRenderer | null = null;
let desiredHandEnabled = true;
let desiredPhase: PhaseId = 'person';

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Sole smooth-scroll engine: Lenis synced cleanly with GSAP ScrollTrigger
const lenis = new Lenis({
  lerp: prefersReduced ? 1 : 0.09,
  smoothWheel: !prefersReduced,
  syncTouch: false,
});
lenis.on('scroll', ScrollTrigger.update);

// Single-gesture wheel coalescer: 1 scroll gesture = 1 proportional swipe (small scroll -> short flick, big scroll -> full-screen sweep)
let isTouchDown = false;
let wheelGestureActive = false;
let wheelGestureDir: 1 | -1 = 1;
let wheelGestureAccumPx = 0;
let wheelPrevAbs = 0;
let wheelLastMs = 0;
let wheelIdleTimer = 0;

function normalizeWheelPx(e: WheelEvent): number {
  if (e.deltaMode === 1) return e.deltaY * 36;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight * 0.8;
  return e.deltaY;
}

window.addEventListener(
  'wheel',
  (e: WheelEvent) => {
    const rawPx = normalizeWheelPx(e);
    const absPx = Math.abs(rawPx);
    if (absPx < 3) return;
    const targetEl =
      e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement;
    if (targetEl?.closest('[data-lenis-prevent]')) return;

    const now = performance.now();
    const dir: 1 | -1 = rawPx > 0 ? 1 : -1;
    const dt = now - wheelLastMs;

    if (wheelIdleTimer) {
      window.clearTimeout(wheelIdleTimer);
    }
    wheelIdleTimer = window.setTimeout(() => {
      wheelGestureActive = false;
      wheelGestureAccumPx = 0;
      wheelPrevAbs = 0;
    }, 200);

    const handIdle = window.__GLASS_HAND__?.debug?.scrollDir === 0;
    const isFreshDeliberateFlick =
      wheelGestureActive &&
      dir === wheelGestureDir &&
      handIdle &&
      dt >= 145 &&
      absPx >= Math.max(65, wheelPrevAbs * 2.2);

    if (!wheelGestureActive || dir !== wheelGestureDir || isFreshDeliberateFlick) {
      wheelGestureActive = true;
      wheelGestureDir = dir;
      wheelGestureAccumPx = absPx;
      glassRenderer?.beginScrollGesture(dir, absPx);
    } else {
      wheelGestureAccumPx += absPx;
      glassRenderer?.extendScrollGesture(dir, wheelGestureAccumPx);
    }

    wheelPrevAbs = absPx;
    wheelLastMs = now;
  },
  { passive: true }
);

window.addEventListener(
  'keydown',
  (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowDown') {
      glassRenderer?.beginScrollGesture(1, 95);
    } else if (e.key === 'ArrowUp') {
      glassRenderer?.beginScrollGesture(-1, 95);
    } else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
      glassRenderer?.beginScrollGesture(1, 920);
    } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
      glassRenderer?.beginScrollGesture(-1, 920);
    }
  },
  { passive: true }
);

function rafScrollLoop(time: number): void {
  lenis.raf(time);
  requestAnimationFrame(rafScrollLoop);
}
requestAnimationFrame(rafScrollLoop);

// Desktop pointer (mouse/pen) forwarding — ignore `touch` here so passive touch* events own mobile cleanly
window.addEventListener(
  'pointermove',
  (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    glassRenderer?.setPointerClient(e.clientX, e.clientY);
  },
  { passive: true }
);

window.addEventListener(
  'pointerdown',
  (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const targetEl =
      e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement;
    const isInteractive = Boolean(
      targetEl?.closest(
        'a, button, input, [role="button"], .glass-panel-interactive, .phil-btn, .entry-trigger, .amb-step-btn'
      )
    );
    glassRenderer?.triggerTap(e.clientX, e.clientY, isInteractive);
  },
  { passive: true }
);

// Passive mobile touch forwarding for instant tip-to-tip finger adhesion without blocking native scroll
window.addEventListener(
  'touchstart',
  (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    isTouchDown = true;
    glassRenderer?.setTouchStart(t.clientX, t.clientY);
  },
  { passive: true }
);

window.addEventListener(
  'touchmove',
  (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    glassRenderer?.setTouchMove(t.clientX, t.clientY);
  },
  { passive: true }
);

const releaseTouch = () => {
  if (!isTouchDown) return;
  isTouchDown = false;
  glassRenderer?.setTouchEnd();
};
window.addEventListener('touchend', releaseTouch, { passive: true });
window.addEventListener('touchcancel', releaseTouch, { passive: true });

let cleanupPhase: (() => void) | null = null;
let cleanupMotion: (() => void) | null = null;
let currentPhase: PhaseId | null = null;
let currentRouteKind: 'admin' | 'phase' | null = null;
let handEnabledBeforeAdmin = true;
let mountSeq = 0;

const SITE_ORIGIN = 'https://kunalpratapsingh.com';

function syncRobotsMeta(isAdmin: boolean): void {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (isAdmin) {
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';
  } else if (meta) {
    meta.remove();
  }
}

function syncRouteHeadMeta(path: string | null, title: string, description: string): void {
  const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (path !== null) {
    const fullUrl = `${SITE_ORIGIN}${path}`;
    canonicalEl?.setAttribute('href', fullUrl);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', fullUrl);
  } else {
    canonicalEl?.removeAttribute('href');
  }
  document.title = title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description);
}

function escapePlain(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSessionChrome(session: VaultSession): string {
  return `
    <div class="vault-session-bar" id="vaultSessionBar">
      <div class="container vault-session-inner">
        <div class="vault-session-meta">
          ${Icons.shield('ico-sm')}
          <span>AUTHORIZED VIEWER: <strong>${escapePlain(session.email)}</strong></span>
          <span class="mono-tag">${escapePlain(session.refCode)}</span>
        </div>
        <button type="button" class="glass-toggle vault-lock-btn" id="lockVaultNowBtn">
          ${Icons.lock('ico-sm')}
          <span>Lock Archive</span>
        </button>
      </div>
    </div>
    <div class="vault-watermark" aria-hidden="true">
      RESTRICTED EDITION 03 · ${escapePlain(session.email)} · ${escapePlain(session.refCode)} · DO NOT DISTRIBUTE
    </div>
  `;
}

function mountAdminConsole(pushHistory = false): void {
  mountSeq += 1;
  cleanupPhase?.();
  cleanupMotion?.();
  cleanupPhase = null;
  cleanupMotion = null;

  if (pushHistory && window.location.pathname !== ADMIN_ROUTE_PATH) {
    window.history.pushState({ admin: true }, '', ADMIN_ROUTE_PATH);
  }

  if (currentRouteKind !== 'admin') {
    handEnabledBeforeAdmin = glassRenderer?.isEnabled() ?? desiredHandEnabled;
  }
  currentRouteKind = 'admin';
  currentPhase = null;

  desiredHandEnabled = false;
  glassRenderer?.setEnabled(false);
  stageCanvas.style.display = 'none';

  document.body.dataset.phase = 'unfiltered';
  delete document.body.dataset.vaultUnlocked;
  syncRobotsMeta(true);
  syncRouteHeadMeta(null, 'Vault Command — Unfiltered Access Admin', 'Restricted admin console.');

  appRoot.innerHTML = renderVaultAdminPanel();
  cleanupPhase = bindVaultAdminPanel(appRoot, () => {
    void mountPhase('person', true);
    lenis.scrollTo(0, { immediate: true });
  });
}

async function mountPhase(
  phase: PhaseId,
  pushHistory = false,
  forceRemount = false
): Promise<void> {
  const seq = ++mountSeq;
  const meta = PHASES[phase];

  if (currentRouteKind === 'admin') {
    stageCanvas.style.display = '';
    desiredHandEnabled = handEnabledBeforeAdmin;
    glassRenderer?.setEnabled(handEnabledBeforeAdmin);
    syncRobotsMeta(false);
  }
  currentRouteKind = 'phase';

  if (pushHistory && window.location.pathname !== meta.path) {
    window.history.pushState({ phase }, '', meta.path);
  }

  document.body.dataset.phase = phase;
  syncRouteHeadMeta(meta.path, meta.title, meta.description);
  desiredPhase = phase;
  glassRenderer?.setPhase(phase, meta.accentHex);

  if (!forceRemount && currentPhase === phase && appRoot.children.length > 0) {
    return;
  }

  let validatedSession: VaultSession | null = null;
  let unfilteredMod: typeof import('./pages/UnfilteredPhase') | null = null;

  if (phase === 'unfiltered') {
    const candidate = getActiveVaultSession();
    const ok = await vaultStore.isSessionValid(candidate);
    if (seq !== mountSeq) return;
    if (ok && candidate) {
      validatedSession = candidate;
      unfilteredMod = await import('./pages/UnfilteredPhase');
      if (seq !== mountSeq) return;
    } else {
      clearVaultSession();
    }
  }

  if (validatedSession) {
    document.body.dataset.vaultUnlocked = 'true';
  } else {
    delete document.body.dataset.vaultUnlocked;
  }

  cleanupPhase?.();
  cleanupMotion?.();

  let mainHtml = '';
  let footerNote = 'Designed & built with intent.';
  if (phase === 'person') {
    mainHtml = renderPersonPhase();
  } else if (phase === 'architect') {
    mainHtml = renderArchitectPhase();
    footerNote = 'Greater Noida, UP · Product, Growth & Ops';
  } else if (validatedSession && unfilteredMod) {
    mainHtml = `${renderSessionChrome(validatedSession)}${unfilteredMod.renderUnfilteredPhase()}`;
    footerNote = 'Private Archive · Authorized Session';
  } else {
    mainHtml = renderUnfilteredVaultGate();
    footerNote = 'Private Archive · Strictly Gated';
  }

  const handStateOn = glassRenderer?.isEnabled() ?? desiredHandEnabled;
  appRoot.innerHTML = `
    ${renderShellHeader(phase, handStateOn)}
    <main class="phase-view switching" id="phaseView">
      ${mainHtml}
      ${renderFooter(footerNote, phase)}
    </main>
  `;

  const phaseView = document.getElementById('phaseView');
  requestAnimationFrame(() => {
    phaseView?.classList.remove('switching');
  });

  // Bind shell interactions
  const toggleBtn = document.getElementById('handToggleBtn');
  toggleBtn?.addEventListener('click', () => {
    const next = !(glassRenderer?.isEnabled() ?? desiredHandEnabled);
    desiredHandEnabled = next;
    glassRenderer?.setEnabled(next);
    toggleBtn.classList.toggle('off', !next);
    toggleBtn.setAttribute('aria-pressed', String(next));
    toggleBtn.title = next ? 'Behind Glass: On' : 'Behind Glass: Off';
  });

  // Bind SPA phase links
  appRoot.querySelectorAll<HTMLAnchorElement>('a[data-nav-phase]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetPhase = link.dataset.navPhase as PhaseId;
      if (!targetPhase) return;
      void mountPhase(targetPhase, true);
      lenis.scrollTo(0, { immediate: true });
    });
  });

  // Bind in-page anchor links smoothly via Lenis
  appRoot.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const targetEl = appRoot.querySelector<HTMLElement>(id);
      if (targetEl) {
        e.preventDefault();
        lenis.scrollTo(targetEl, { offset: -84 });
      }
    });
  });

  cleanupMotion = initEditorialMotion(appRoot);

  if (phase === 'person') {
    cleanupPhase = bindPersonPhase(appRoot);
  } else if (phase === 'architect') {
    cleanupPhase = bindArchitectPhase(appRoot);
  } else if (validatedSession && unfilteredMod) {
    const lockBtn = appRoot.querySelector<HTMLButtonElement>('#lockVaultNowBtn');
    lockBtn?.addEventListener('click', () => {
      clearVaultSession();
      void mountPhase('unfiltered', false, true);
      lenis.scrollTo(0, { immediate: true });
    });
    cleanupPhase = unfilteredMod.bindUnfilteredPhase(appRoot);
  } else {
    cleanupPhase = bindUnfilteredVaultGate(appRoot, () => {
      void mountPhase('unfiltered', false, true);
      lenis.scrollTo(0, { immediate: true });
    });
  }

  currentPhase = phase;
}

function handleCurrentRoute(pushHistory = false): void {
  const route = resolveRouteFromPath(window.location.pathname);
  if (route.kind === 'admin') {
    mountAdminConsole(pushHistory);
  } else {
    void mountPhase(route.phase, pushHistory);
  }
}

window.addEventListener('popstate', () => {
  handleCurrentRoute(false);

// Defer heavy WebGL shader/canvas initialization until after initial DOM paint
requestAnimationFrame(() => {
  if (glassRenderer || currentRouteKind === 'admin') return;
  glassRenderer = new FrostedGlassRenderer(stageCanvas);
  glassRenderer.setPhase(desiredPhase, PHASES[desiredPhase].accentHex);
  glassRenderer.setEnabled(desiredHandEnabled);
});
  lenis.scrollTo(0, { immediate: true });
});

handleCurrentRoute(false);

// Defer heavy WebGL shader/canvas initialization until after initial DOM paint
requestAnimationFrame(() => {
  if (glassRenderer || currentRouteKind === 'admin') return;
  glassRenderer = new FrostedGlassRenderer(stageCanvas);
  glassRenderer.setPhase(desiredPhase, PHASES[desiredPhase].accentHex);
  glassRenderer.setEnabled(desiredHandEnabled);
});
