import { Icons } from './Icons';
import type { CreativeWorkItem } from '../data/portfolioData';

export interface SketchbookController {
  destroy: () => void;
}

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderPlateFace(
  item: CreativeWorkItem | null,
  plateIndex: number,
  originalIndex: number,
  faceSide: 'front' | 'back',
  isColophon = false
): string {
  if (!item) {
    if (isColophon) {
      return `
        <div class="sketch-face sketch-${faceSide} sketch-endpaper">
          <div class="sketch-paper-grain" aria-hidden="true"></div>
          <div class="sketch-spine-shade ${faceSide}" aria-hidden="true"></div>
          <div class="sketch-endpaper-inner">
            <span class="sketch-plate-num">ARCHIVE COLOPHON</span>
            <h3>Selected Visual Plates</h3>
            <p>Branding systems, ad creatives, YouTube thumbnails &amp; campaign banners built across real client mandates.</p>
            <span class="sketch-end-note">FLIP LEFT TO REVIEW · SWITCH TAB FOR 3D MODELS</span>
          </div>
        </div>
      `;
    }
    return `
      <div class="sketch-face sketch-${faceSide} sketch-endpaper">
        <div class="sketch-paper-grain" aria-hidden="true"></div>
        <div class="sketch-spine-shade ${faceSide}" aria-hidden="true"></div>
      </div>
    `;
  }

  const numLabel = String(plateIndex + 1).padStart(2, '0');
  return `
    <div class="sketch-face sketch-${faceSide}">
      <div class="sketch-paper-grain" aria-hidden="true"></div>
      <div class="sketch-spine-shade ${faceSide}" aria-hidden="true"></div>
      <div class="sketch-page-inner">
        <div class="sketch-page-head">
          <span class="sketch-plate-num">PLATE ${numLabel}</span>
          <span class="sketch-plate-cat">${esc(item.categoryLabel)}</span>
        </div>
        <div class="sketch-artwork-frame">
          <img src="${esc(item.image)}" alt="${esc(item.title)}" draggable="false" loading="${plateIndex < 2 ? 'eager' : 'lazy'}" decoding="async" />
          <button
            type="button"
            class="sketch-zoom-btn"
            data-zoom-idx="${originalIndex}"
            aria-label="Inspect ${esc(item.title)} fullscreen"
          >
            ${Icons.search('ico-sm')}
            <span>Inspect</span>
          </button>
        </div>
        <div class="sketch-page-foot">
          <h3 class="sketch-plate-title">${esc(item.title)}</h3>
          <span class="sketch-turn-cue">${faceSide === 'front' ? 'NEXT PAGE →' : '← PREV PAGE'}</span>
        </div>
      </div>
    </div>
  `;
}

export function renderDesignSketchbook(items: CreativeWorkItem[]): string {
  return `
    <div class="sketchbook-wrapper" id="designSketchbook">
      <div class="sketchbook-toolbar">
        <div class="filter-bar" id="creativeFilters" role="tablist" aria-label="Filter artwork categories">
          <button type="button" class="filter-pill on" data-filter="all">All (${items.length})</button>
          <button type="button" class="filter-pill" data-filter="branding">Branding</button>
          <button type="button" class="filter-pill" data-filter="advertising">Advertising</button>
          <button type="button" class="filter-pill" data-filter="youtube">YouTube</button>
          <button type="button" class="filter-pill" data-filter="education">Education</button>
          <button type="button" class="filter-pill" data-filter="social">Social Media</button>
          <button type="button" class="filter-pill" data-filter="banners">Banners</button>
        </div>
        <div class="sketchbook-tip">
          <span class="reg-mark">+</span>
          <span>CLICK OR DRAG PAGE CORNER TO FLIP</span>
        </div>
      </div>

      <div class="sketchbook-stage" tabindex="0" aria-label="Interactive graphic design drawing book">
        <div class="sketchbook-shell" id="sketchbookShell">
          <div class="sketchbook-base-left" aria-hidden="true">
            <div class="sketch-paper-grain"></div>
            <div class="sketch-spine-shade back"></div>
            <div class="sketch-cover-inner">
              <span class="sketch-plate-num">SKETCHBOOK · VOL. 07</span>
              <h3>Visual &amp; Graphic Archive</h3>
              <p>Curated campaign visuals, brand identities, high-CTR thumbnails, and banner layouts compiled as studio plates.</p>
              <div class="sketch-cover-rule"></div>
              <span class="sketch-end-note">CLICK RIGHT PAGE OR DRAG CORNER TO TURN →</span>
            </div>
          </div>

          <div class="sketchbook-base-right" aria-hidden="true">
            <div class="sketch-paper-grain"></div>
            <div class="sketch-spine-shade front"></div>
            <div class="sketch-endpaper-inner">
              <span class="sketch-plate-num">END OF SECTION</span>
              <h3>All Plates Viewed</h3>
              <p>Use Previous Page or select any dot below to flip back through the sketchbook.</p>
            </div>
          </div>

          <div class="sketchbook-spine" aria-hidden="true"></div>
          <div class="sketchbook-sheets" id="sketchbookSheets"></div>
        </div>
      </div>

      <div class="sketchbook-controls">
        <button type="button" class="sketch-nav-btn" id="sketchPrevBtn" aria-label="Previous page">
          ${Icons.arrowLeft('ico-sm')}
          <span>Prev Page</span>
        </button>

        <div class="sketch-progress-meta">
          <span class="sketch-counter" id="sketchCounterLbl">SPREAD 01</span>
          <div class="sketch-dots" id="sketchDots" role="tablist" aria-label="Jump to page"></div>
        </div>

        <button type="button" class="sketch-nav-btn" id="sketchNextBtn" aria-label="Next page">
          <span>Next Page</span>
          ${Icons.arrowRight('ico-sm')}
        </button>
      </div>
    </div>
  `;
}

export function bindDesignSketchbook(
  root: HTMLElement,
  allItems: CreativeWorkItem[],
  onZoomItem: (originalIdx: number) => void
): SketchbookController {
  const wrapper = root.querySelector<HTMLElement>('#designSketchbook');
  const stage = root.querySelector<HTMLElement>('.sketchbook-stage');
  const sheetsHost = root.querySelector<HTMLElement>('#sketchbookSheets');
  const prevBtn = root.querySelector<HTMLButtonElement>('#sketchPrevBtn');
  const nextBtn = root.querySelector<HTMLButtonElement>('#sketchNextBtn');
  const counterLbl = root.querySelector<HTMLElement>('#sketchCounterLbl');
  const dotsHost = root.querySelector<HTMLElement>('#sketchDots');
  const filterBtns = root.querySelectorAll<HTMLButtonElement>('#creativeFilters .filter-pill');

  if (!wrapper || !sheetsHost) {
    return { destroy: () => {} };
  }

  const mql = window.matchMedia('(max-width: 768px)');
  let isSingleMode = mql.matches;
  let activeCategory = 'all';
  let filteredEntries: Array<{ item: CreativeWorkItem; originalIdx: number }> = allItems.map(
    (item, originalIdx) => ({ item, originalIdx })
  );
  let totalSheets = 0;
  let currentTurned = 0; // how many sheets are turned to the left (0..totalSheets)
  let sheetEls: HTMLElement[] = [];
  let animTimers = new Map<number, number>();

  const updateStackZIndices = (activeFlipIdx = -1) => {
    sheetEls.forEach((sheet, i) => {
      if (i === activeFlipIdx) {
        sheet.style.zIndex = String(totalSheets + 25);
        return;
      }
      const turned = i < currentTurned;
      sheet.style.zIndex = turned ? String(i + 1) : String(totalSheets - i + 2);
    });
  };

  const syncControls = () => {
    if (prevBtn) prevBtn.disabled = currentTurned <= 0;
    if (nextBtn) nextBtn.disabled = currentTurned >= totalSheets;

    const plateTotal = String(filteredEntries.length).padStart(2, '0');
    if (counterLbl) {
      if (isSingleMode) {
        const cur = Math.min(filteredEntries.length, currentTurned + 1);
        counterLbl.textContent =
          currentTurned >= totalSheets
            ? `END · ${plateTotal} PLATES`
            : `PLATE ${String(cur).padStart(2, '0')} OF ${plateTotal}`;
      } else {
        if (currentTurned === 0) {
          counterLbl.textContent = `COVER · PLATE 01 OF ${plateTotal}`;
        } else if (currentTurned >= totalSheets) {
          counterLbl.textContent = `PLATE ${plateTotal} OF ${plateTotal} · END`;
        } else {
          const leftP = String(currentTurned * 2).padStart(2, '0');
          const rightIdx = currentTurned * 2 + 1;
          const rightLabel =
            rightIdx <= filteredEntries.length ? `–${String(rightIdx).padStart(2, '0')}` : '';
          counterLbl.textContent = `PLATES ${leftP}${rightLabel} OF ${plateTotal}`;
        }
      }
    }

    if (dotsHost) {
      dotsHost.querySelectorAll<HTMLButtonElement>('.sketch-dot').forEach((d, idx) => {
        d.classList.toggle('on', idx === currentTurned);
        d.setAttribute('aria-selected', String(idx === currentTurned));
      });
    }
  };

  const flipTo = (targetTurned: number) => {
    const clamped = Math.max(0, Math.min(totalSheets, targetTurned));
    if (clamped === currentTurned) return;

    const goingForward = clamped > currentTurned;
    const minIdx = Math.min(currentTurned, clamped);
    const maxIdx = Math.max(currentTurned, clamped) - 1;
    const leadIdx = goingForward ? maxIdx : minIdx;

    currentTurned = clamped;

    sheetEls.forEach((sheet, i) => {
      const shouldTurn = i < currentTurned;
      sheet.dataset.turned = String(shouldTurn);
      sheet.style.transform = shouldTurn ? 'rotateY(-180deg)' : 'rotateY(0deg)';
      sheet.style.removeProperty('--flip-sheen');

      if (i >= minIdx && i <= maxIdx) {
        sheet.classList.add('is-flipping');
        const oldT = animTimers.get(i);
        if (oldT) window.clearTimeout(oldT);
        const t = window.setTimeout(() => {
          sheet.classList.remove('is-flipping');
          updateStackZIndices(-1);
          animTimers.delete(i);
        }, 820);
        animTimers.set(i, t);
      }
    });

    updateStackZIndices(leadIdx);
    syncControls();
  };

  const buildBook = () => {
    animTimers.forEach((t) => window.clearTimeout(t));
    animTimers.clear();
    isSingleMode = mql.matches;

    const list =
      activeCategory === 'all'
        ? allItems.map((item, originalIdx) => ({ item, originalIdx }))
        : allItems
            .map((item, originalIdx) => ({ item, originalIdx }))
            .filter((x) => x.item.category === activeCategory);

    filteredEntries = list;
    currentTurned = 0;

    if (list.length === 0) {
      totalSheets = 0;
      sheetsHost.innerHTML = '';
      sheetEls = [];
      if (dotsHost) dotsHost.innerHTML = '';
      syncControls();
      return;
    }

    const leavesHtml: string[] = [];
    if (isSingleMode) {
      totalSheets = list.length;
      for (let i = 0; i < totalSheets; i++) {
        const entry = list[i];
        leavesHtml.push(`
          <div class="sketch-sheet" data-sheet-idx="${i}" data-turned="false">
            ${renderPlateFace(entry.item, i, entry.originalIdx, 'front')}
            ${renderPlateFace(null, i, -1, 'back', i === totalSheets - 1)}
          </div>
        `);
      }
    } else {
      totalSheets = Math.ceil(list.length / 2);
      for (let i = 0; i < totalSheets; i++) {
        const frontEntry = list[i * 2];
        const backEntry = list[i * 2 + 1];
        leavesHtml.push(`
          <div class="sketch-sheet" data-sheet-idx="${i}" data-turned="false">
            ${renderPlateFace(frontEntry.item, i * 2, frontEntry.originalIdx, 'front')}
            ${renderPlateFace(backEntry?.item || null, i * 2 + 1, backEntry?.originalIdx ?? -1, 'back', !backEntry)}
          </div>
        `);
      }
    }

    sheetsHost.innerHTML = leavesHtml.join('');
    sheetEls = Array.from(sheetsHost.querySelectorAll<HTMLElement>('.sketch-sheet'));
    updateStackZIndices(-1);

    if (dotsHost) {
      dotsHost.innerHTML = Array.from({ length: totalSheets + 1 }, (_, i) => {
        return `<button type="button" class="sketch-dot ${i === 0 ? 'on' : ''}" data-dot="${i}" role="tab" aria-label="Spread ${i + 1}" aria-selected="${i === 0}"></button>`;
      }).join('');
    }
    syncControls();
  };

  buildBook();

  // Filter buttons
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('on'));
      btn.classList.add('on');
      activeCategory = btn.dataset.filter || 'all';
      buildBook();
    });
  });

  prevBtn?.addEventListener('click', () => flipTo(currentTurned - 1));
  nextBtn?.addEventListener('click', () => flipTo(currentTurned + 1));

  dotsHost?.addEventListener('click', (e) => {
    const dot = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-dot]');
    if (!dot) return;
    const idx = parseInt(dot.dataset.dot || '0', 10);
    flipTo(idx);
  });

  // Delegated Zoom button handler + Drag-to-peel / Click-to-turn
  let dragState: {
    sheet: HTMLElement;
    sheetIdx: number;
    wasTurned: boolean;
    startX: number;
    lastAngle: number;
    movedPx: number;
  } | null = null;

  const onPointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    const zoomBtn = target?.closest<HTMLButtonElement>('[data-zoom-idx]');
    if (zoomBtn) {
      const idx = parseInt(zoomBtn.dataset.zoomIdx || '-1', 10);
      if (idx >= 0) onZoomItem(idx);
      return;
    }

    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const sheet = target?.closest<HTMLElement>('.sketch-sheet');
    if (!sheet) return;
    const idx = parseInt(sheet.dataset.sheetIdx || '-1', 10);
    const wasTurned = sheet.dataset.turned === 'true';

    // Only peel/drag top active sheet of either side
    if (!wasTurned && idx !== currentTurned) return;
    if (wasTurned && idx !== currentTurned - 1) return;

    sheet.classList.add('is-dragging');
    updateStackZIndices(idx);
    dragState = {
      sheet,
      sheetIdx: idx,
      wasTurned,
      startX: e.clientX,
      lastAngle: wasTurned ? -180 : 0,
      movedPx: 0,
    };
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    dragState.movedPx = Math.max(dragState.movedPx, Math.abs(dx));
    if (dragState.movedPx < 4) return;

    const width = Math.max(220, dragState.sheet.getBoundingClientRect().width || 420);
    let angle: number;
    if (!dragState.wasTurned) {
      // Unturned right sheet: drag left (dx < 0) goes from 0deg toward -180deg
      const prog = Math.min(1, Math.max(0, -dx / (width * 1.15)));
      angle = -180 * prog;
    } else {
      // Turned left sheet: drag right (dx > 0) goes from -180deg toward 0deg
      const prog = Math.min(1, Math.max(0, dx / (width * 1.15)));
      angle = -180 + 180 * prog;
    }
    dragState.lastAngle = angle;
    dragState.sheet.style.transform = `rotateY(${angle.toFixed(1)}deg)`;
    const sheen = Math.sin((Math.abs(angle) / 180) * Math.PI);
    dragState.sheet.style.setProperty('--flip-sheen', sheen.toFixed(3));
  };

  const finishDrag = () => {
    if (!dragState) return;
    const { sheet, wasTurned, lastAngle, movedPx } = dragState;
    dragState = null;
    sheet.classList.remove('is-dragging');

    if (movedPx < 8) {
      // Treat as crisp click turn
      flipTo(wasTurned ? currentTurned - 1 : currentTurned + 1);
      return;
    }

    if (!wasTurned && lastAngle <= -38) {
      flipTo(currentTurned + 1);
    } else if (wasTurned && lastAngle >= -142) {
      flipTo(currentTurned - 1);
    } else {
      // Snap smoothly back
      sheet.classList.add('is-flipping');
      sheet.style.transform = wasTurned ? 'rotateY(-180deg)' : 'rotateY(0deg)';
      sheet.style.removeProperty('--flip-sheen');
      window.setTimeout(() => {
        sheet.classList.remove('is-flipping');
        updateStackZIndices(-1);
      }, 600);
    }
  };

  sheetsHost.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  // Mobile swipe support on stage + keyboard Left/Right when focused inside stage
  let swipeStartX = 0;
  const onTouchStart = (e: TouchEvent) => {
    swipeStartX = e.touches[0]?.clientX || 0;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const endX = e.changedTouches[0]?.clientX || 0;
    const dx = endX - swipeStartX;
    if (Math.abs(dx) < 48) return;
    if (dx < 0) flipTo(currentTurned + 1);
    else flipTo(currentTurned - 1);
  };
  stage?.addEventListener('touchstart', onTouchStart, { passive: true });
  stage?.addEventListener('touchend', onTouchEnd, { passive: true });

  const onStageKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      flipTo(currentTurned + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      flipTo(currentTurned - 1);
    }
  };
  stage?.addEventListener('keydown', onStageKey);

  const onBreakpoint = () => {
    if (mql.matches !== isSingleMode) buildBook();
  };
  mql.addEventListener('change', onBreakpoint);

  return {
    destroy: () => {
      animTimers.forEach((t) => window.clearTimeout(t));
      animTimers.clear();
      sheetsHost.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      stage?.removeEventListener('touchstart', onTouchStart);
      stage?.removeEventListener('touchend', onTouchEnd);
      stage?.removeEventListener('keydown', onStageKey);
      mql.removeEventListener('change', onBreakpoint);
    },
  };
}
