import { PHASES, type PhaseId } from '../data/portfolioData';
import { Icons } from './Icons';

export function renderEditorialBarcode(code = '9 772026 001004', vertical = false): string {
  const widths = [3, 1, 2, 1, 4, 1, 2, 3, 1, 1, 3, 2, 1, 2, 4, 1, 2, 1, 3, 1, 2, 1, 3];
  let x = 0;
  const rects = widths
    .map((w, i) => {
      const gap = i % 2 === 0 ? 2 : 1;
      const bar = `<rect x="${x}" y="0" width="${w}" height="32" fill="currentColor" />`;
      x += w + gap;
      return bar;
    })
    .join('');

  return `
    <div class="ed-barcode ${vertical ? 'vertical' : ''}" aria-hidden="true">
      <svg viewBox="0 0 ${x} 32" preserveAspectRatio="none">${rects}</svg>
      <span>${code}</span>
    </div>
  `;
}

export function renderShellHeader(activePhase: PhaseId, handEnabled: boolean): string {
  const shortNavLabel = (id: PhaseId): string =>
    id === 'person' ? 'Person' : id === 'architect' ? 'Work' : 'Unfiltered';

  const tabsHtml = Object.values(PHASES)
    .map(
      (p) => `
      <a href="${p.path}" class="phase-tab ${p.id === activePhase ? 'active' : ''}" data-nav-phase="${p.id}">
        <span class="idx">${p.index}</span>
        <span>${shortNavLabel(p.id)}</span>
      </a>`
    )
    .join('');

  return `
    <header class="topnav">
      <div class="container topnav-inner">
        <a href="/" class="nav-brand" data-nav-phase="person">
          <span class="dot-live" aria-hidden="true"></span>
          <span class="brand-name">KUNAL</span>
        </a>

        <nav class="phase-tabs" aria-label="Portfolio Phases">
          ${tabsHtml}
        </nav>

        <div class="nav-controls">
          <button
            type="button"
            class="glass-toggle ${handEnabled ? '' : 'off'}"
            id="handToggleBtn"
            aria-pressed="${handEnabled}"
            aria-label="Toggle Behind Glass Hand"
            title="${handEnabled ? 'Behind Glass: On' : 'Behind Glass: Off'}"
          >
            ${Icons.hand()}
            <span class="toggle-dot" aria-hidden="true"></span>
          </button>
          <a href="#contact" class="nav-cta">
            <span>Contact</span>
            ${Icons.arrowRight()}
          </a>
        </div>
      </div>
      <div class="story-progress-track" aria-hidden="true">
        <div class="story-progress-bar" id="storyProgressBar"></div>
      </div>
    </header>

    <nav class="mobile-dock" aria-label="Mobile Navigation">
      ${tabsHtml}
    </nav>
  `;
}

export function renderFooter(rightNote: string, _activePhase: PhaseId = 'person'): string {
  return `
    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="colophon-left">
          <span class="colophon-mark">KUNAL PRATAP SINGH</span>
          <span>© 2026 — All rights reserved.</span>
        </div>
        <div class="colophon-links">
          <a href="/" data-nav-phase="person">01 Person</a>
          <a href="/business" data-nav-phase="architect">02 Work</a>
          <a href="/vision" data-nav-phase="unfiltered">03 Unfiltered</a>
        </div>
        <div class="colophon-right">
          <div class="colophon-note">${rightNote}</div>
        </div>
      </div>
    </footer>
  `;
}
