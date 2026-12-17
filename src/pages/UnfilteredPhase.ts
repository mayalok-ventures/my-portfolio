import { UNFILTERED_DATA } from '../data/portfolioData';
import { Icons } from '../components/Icons';
import { renderEditorialBarcode } from '../components/Shell';

export function renderUnfilteredPhase(): string {
  const statsHtml = UNFILTERED_DATA.stats
    .map((s, idx) => {
      const val =
        s.value !== null
          ? `<span class="tabular" data-count-to="${s.value}">0</span><span class="suf">${s.suffix}</span>`
          : `<span>${s.display}</span>`;
      return `
        <div class="ed-ledger-stat" data-ed-item>
          <div class="stat-idx">0${idx + 1}</div>
          <div class="stat-val">${val}</div>
          <div class="stat-lbl">${s.label}</div>
        </div>`;
    })
    .join('');

  const ambStepsHtml = UNFILTERED_DATA.ambitionQuestions
    .map(
      (q, i) => `
      <button type="button" class="amb-step-btn ${i === 0 ? 'on' : ''}" data-amb-idx="${i}">
        0${i + 1} · ${q.q}
      </button>`
    )
    .join('');

  const darkWordsHtml = UNFILTERED_DATA.darkRoomWords
    .map((w) => `<span class="dr-word">${w}</span>`)
    .join('');

  const philBtnsHtml = UNFILTERED_DATA.philosophy
    .map(
      (p, i) => `
      <button type="button" class="phil-btn ${i === 0 ? 'active' : ''}" data-phil-idx="${i}">
        <span class="num">${p.num}</span>
        <span class="name">${p.name}</span>
      </button>`
    )
    .join('');

  const entriesHtml = UNFILTERED_DATA.confessions
    .map(
      (c, i) => `
      <article class="ed-entry-row entry-card ${i === 0 ? 'open' : ''}" data-cat="${c.cat}" data-search="${(c.title + ' ' + c.thought + ' ' + c.hand).toLowerCase()}">
        <button type="button" class="entry-trigger" aria-expanded="${i === 0}">
          <span class="entry-num">${c.num}</span>
          <span class="entry-title">${c.title}</span>
          <span class="entry-date">${c.date}</span>
          ${Icons.arrowRight()}
        </button>
        <div class="entry-body">
          <h5>The Thought</h5>
          <p class="body-copy">${c.thought}</p>
          <div class="entry-hand">${c.hand}</div>
          <h5>What I Believed Then</h5>
          <p class="body-copy">${c.then}</p>
          <h5>What I Think Now</h5>
          <p class="body-copy">${c.now}</p>
          <h5>What I Still Don't Know</h5>
          <p class="body-copy">${c.unknown}</p>
        </div>
      </article>`
    )
    .join('');

  const firstAmb = UNFILTERED_DATA.ambitionQuestions[0];
  const firstPhil = UNFILTERED_DATA.philosophy[0];

  return `
    <!-- EDITION 03 DARK ROOM ZINE COVER -->
    <section class="ed-cover ed-cover-phase3" id="hero">
      <div class="container">
        <div class="ed-top-strip">
          <span>PRIVATE ARCHIVE · UNLOCKED</span>
          <span class="strip-sep" aria-hidden="true">|</span>
          <span>NOTES BEHIND GLASS</span>
          <span class="strip-sep" aria-hidden="true">|</span>
          <span>EDITION 03</span>
        </div>

        <div class="ed-giant-banner" data-parallax-y="-18">
          <span class="banner-solid">THE</span>
          <span class="banner-outline">UNFILTERED</span>
        </div>

        <div class="ed-unfiltered-split">
          <div class="ed-vertical-spine small" aria-hidden="true" data-parallax-y="-34">
            <span>T</span><span>R</span><span>U</span><span>T</span><span>H</span>
          </div>

          <div class="ed-arch-left">
            <div class="ed-thesis-tag ed-reveal-line">
              <span class="tag-badge">JOURNAL</span>
              <span class="rot-pill">${UNFILTERED_DATA.sub}</span>
            </div>
            <div class="hero-hand ed-reveal-line">${UNFILTERED_DATA.handQuestions.join(' · ')}</div>
            <p class="body-copy ed-reveal-line">${UNFILTERED_DATA.heroDesc}</p>
            <div class="hero-actions ed-reveal-line">
              <a href="#ambition" class="btn btn-primary">
                <span>Enter the Archive</span>
                ${Icons.arrowRight()}
              </a>
              <button type="button" class="btn btn-editorial" id="whyBtn">
                <span>Why This Exists</span>
                ${Icons.arrowRight()}
              </button>
            </div>
            <div class="ed-stats-rail horizontal" data-ed-group>${statsHtml}</div>
          </div>

          <div class="ed-obsidian-window" aria-hidden="true">
            <div class="ed-hand-cue">
              <span class="reg-mark">+</span>
              <div>
                <div class="cue-kicker">PLATE 00 · OBSIDIAN VAULT</div>
                <p>Press anywhere across the glass pane to draw the hand toward your touch.</p>
              </div>
            </div>
            ${renderEditorialBarcode('ARCHIVE · 03 · PRIVATE')}
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="ambition">
      <div class="container">
        <div class="sec-label" data-ed-item>01 / Ambition</div>
        <div class="ed-ambition-spread" data-ed-group>
          <div class="ed-ambition-answer" data-ed-item>
            <div class="amb-q" id="ambQ">${firstAmb.q}</div>
            <div class="amb-a" id="ambA">${firstAmb.a}</div>
          </div>
          <div class="amb-steps" id="ambSteps" data-ed-item>${ambStepsHtml}</div>
        </div>
      </div>
    </section>

    <section class="sec" id="darkroom">
      <div class="container">
        <div class="darkroom-stage" id="drStage" data-ed-group>
          <div class="sec-label" data-ed-item>02 / The Dark Room</div>
          <h2 class="display-title" data-ed-item>Thoughts I don't <em>always like admitting.</em></h2>
          <p class="body-copy" style="margin-top:10px" data-ed-item>
            Move your pointer or finger across the chamber to illuminate the weight beneath the surface.
          </p>
          <div class="dr-words" id="drWords" data-ed-item>${darkWordsHtml}</div>
        </div>
      </div>
    </section>

    <section class="sec" id="philosophy">
      <div class="container">
        <div class="sec-label" data-ed-item>03 / Philosophy</div>
        <h2 class="display-title" style="margin-bottom:32px">The beliefs that <em>drive me.</em></h2>
        <div class="phil-grid" id="philGrid">${philBtnsHtml}</div>
        <div class="ed-branch-spread">
          <div class="branch-col">
            <h5>${Icons.diamond()}<span>Possibility · <span id="philName">${firstPhil.name}</span></span></h5>
            <p class="body-copy" id="philLeft">${firstPhil.left}</p>
          </div>
          <div class="branch-col">
            <h5>${Icons.alert()}<span>Risk</span></h5>
            <p class="body-copy" id="philRight">${firstPhil.right}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="contradictions">
      <div class="container">
        <div class="sec-label">04 / Contradictions</div>
        <h2 class="display-title">What I want <em>× What scares me.</em></h2>
        <div class="contra-stage" id="contraStage" style="--split:50%">
          <div class="contra-pane left">
            <div class="sub">Desire</div>
            <h3>What I Want</h3>
          </div>
          <div class="contra-pane right">
            <div class="sub">Fear</div>
            <h3>What Scares Me</h3>
          </div>
          <div class="contra-divider"><div class="contra-handle">${Icons.arrowsHorizontal()}</div></div>
        </div>
        <div class="contra-meta">
          <span>Recognition</span>
          <span id="pullLbl">DRAG TO FEEL THE TENSION</span>
          <span>Anonymity</span>
        </div>
      </div>
    </section>

    <section class="sec" id="confessions">
      <div class="container">
        <div class="sec-label">05 / Confessions</div>
        <h2 class="display-title">Journal <em>entries.</em></h2>

        <div class="conf-toolbar">
          <div class="filter-bar" id="confFilters">
            <button type="button" class="filter-pill on" data-filter="all">All</button>
            <button type="button" class="filter-pill" data-filter="ambition">Ambition</button>
            <button type="button" class="filter-pill" data-filter="fear">Fear</button>
            <button type="button" class="filter-pill" data-filter="people">People</button>
            <button type="button" class="filter-pill" data-filter="failures">Failures</button>
            <button type="button" class="filter-pill" data-filter="ideas">Ideas</button>
          </div>
          <div class="search-box">
            ${Icons.search()}
            <input type="search" class="search-input" id="confSearch" placeholder="Search entries..." aria-label="Search journal entries" />
          </div>
        </div>

        <div class="entry-list" id="entryList">${entriesHtml}</div>
      </div>
    </section>

    <section class="ed-closing-poster" id="contact" data-ed-group>
      <div class="container ed-closing-inner">
        <div class="ed-closing-meta" data-ed-item>
          <span>DISPATCH NO. 06</span>
          <span class="reg-mark">+</span>
          <span>YOU SAW WHAT I DON'T USUALLY SHOW</span>
        </div>
        <h2 class="ed-closing-display" data-ed-item>SOME THOUGHTS<br /><em>WILL CHANGE.</em></h2>
        <p class="ed-closing-sub" data-ed-item>Some probably should.</p>
        <div class="hero-actions" style="justify-content:center" data-ed-item>
          <a href="/business" class="btn btn-dark-outline" data-nav-phase="architect">
            ${Icons.arrowLeft()}
            <span>Phase 02 · The Architect</span>
          </a>
          <a href="/" class="btn btn-dark-solid" data-nav-phase="person">
            <span>Return to Phase 01</span>
            ${Icons.arrowRight()}
          </a>
        </div>
      </div>
    </section>

    <div class="modal-backdrop" id="whyModal" role="dialog" aria-modal="true" aria-labelledby="whyModalTitle">
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="sec-label" style="margin:0">Why This Exists</span>
          <button type="button" class="glass-toggle" id="whyCloseBtn" aria-label="Close modal">${Icons.close()}</button>
        </div>
        <h3 class="display-title" id="whyModalTitle" style="font-size:2rem">
          For what I <em>don't usually show.</em>
        </h3>
        ${UNFILTERED_DATA.whyThisExists.map((p) => `<p class="body-copy">${p}</p>`).join('')}
        <button type="button" class="btn btn-primary" id="whyContinueBtn" style="align-self:flex-start">
          <span>Continue</span>
          ${Icons.arrowRight()}
        </button>
      </div>
    </div>
  `;
}

export function bindUnfilteredPhase(root: HTMLElement): () => void {
  const ambQ = root.querySelector<HTMLElement>('#ambQ');
  const ambA = root.querySelector<HTMLElement>('#ambA');
  const ambBtns = root.querySelectorAll<HTMLButtonElement>('#ambSteps .amb-step-btn');
  ambBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.ambIdx || '0', 10);
      const item = UNFILTERED_DATA.ambitionQuestions[idx];
      if (!item) return;
      ambBtns.forEach((b) => b.classList.remove('on'));
      btn.classList.add('on');
      if (ambQ) ambQ.textContent = item.q;
      if (ambA) ambA.textContent = item.a;
    });
  });

  const drStage = root.querySelector<HTMLElement>('#drStage');
  const drWords = root.querySelectorAll<HTMLElement>('#drWords .dr-word');
  const onDrMove = (e: PointerEvent) => {
    if (!drStage) return;
    const r = drStage.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
    drStage.style.setProperty('--lx', `${x}%`);
    drStage.style.setProperty('--ly', `${y}%`);
    drWords.forEach((w) => {
      const wr = w.getBoundingClientRect();
      const dx = e.clientX - (wr.left + wr.width / 2);
      const dy = e.clientY - (wr.top + wr.height / 2);
      w.classList.toggle('lit', Math.hypot(dx, dy) < 160);
    });
  };
  drStage?.addEventListener('pointermove', onDrMove, { passive: true });

  const philBtns = root.querySelectorAll<HTMLButtonElement>('#philGrid .phil-btn');
  const philName = root.querySelector<HTMLElement>('#philName');
  const philLeft = root.querySelector<HTMLElement>('#philLeft');
  const philRight = root.querySelector<HTMLElement>('#philRight');
  philBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.philIdx || '0', 10);
      const topic = UNFILTERED_DATA.philosophy[idx];
      if (!topic) return;
      philBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (philName) philName.textContent = topic.name;
      if (philLeft) philLeft.textContent = topic.left;
      if (philRight) philRight.textContent = topic.right;
    });
  });

  const contraStage = root.querySelector<HTMLElement>('#contraStage');
  const pullLbl = root.querySelector<HTMLElement>('#pullLbl');
  let dragging = false;
  const setSplit = (clientX: number) => {
    if (!contraStage) return;
    const r = contraStage.getBoundingClientRect();
    const pct = Math.max(8, Math.min(92, ((clientX - r.left) / Math.max(1, r.width)) * 100));
    contraStage.style.setProperty('--split', `${pct}%`);
    if (pullLbl) {
      if (Math.abs(pct - 50) < 6) pullLbl.textContent = 'THE CONTRADICTION';
      else if (pct < 50) pullLbl.textContent = 'MORE DESIRE →';
      else pullLbl.textContent = '← MORE FEAR';
    }
  };
  const onContraDown = (e: PointerEvent) => {
    dragging = true;
    contraStage?.setPointerCapture(e.pointerId);
    setSplit(e.clientX);
  };
  const onContraMove = (e: PointerEvent) => {
    if (dragging) setSplit(e.clientX);
  };
  const onContraUp = () => {
    dragging = false;
  };
  contraStage?.addEventListener('pointerdown', onContraDown);
  contraStage?.addEventListener('pointermove', onContraMove);
  window.addEventListener('pointerup', onContraUp);

  const entries = root.querySelectorAll<HTMLElement>('#entryList .entry-card');
  const filterBtns = root.querySelectorAll<HTMLButtonElement>('#confFilters .filter-pill');
  const searchInput = root.querySelector<HTMLInputElement>('#confSearch');

  let activeCat = 'all';
  const applyConfFilter = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    entries.forEach((e) => {
      const catOk = activeCat === 'all' || e.dataset.cat === activeCat;
      const searchOk = !q || (e.dataset.search || '').includes(q);
      e.style.display = catOk && searchOk ? '' : 'none';
    });
  };

  entries.forEach((card) => {
    const trig = card.querySelector<HTMLButtonElement>('.entry-trigger');
    trig?.addEventListener('click', () => {
      const willOpen = !card.classList.contains('open');
      entries.forEach((x) => {
        x.classList.remove('open');
        x.querySelector('.entry-trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        card.classList.add('open');
        trig.setAttribute('aria-expanded', 'true');
      }
    });
  });

  filterBtns.forEach((b) => {
    b.addEventListener('click', () => {
      filterBtns.forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      activeCat = b.dataset.filter || 'all';
      applyConfFilter();
    });
  });

  searchInput?.addEventListener('input', applyConfFilter);

  const whyBtn = root.querySelector<HTMLButtonElement>('#whyBtn');
  const whyModal = root.querySelector<HTMLElement>('#whyModal');
  const whyCloseBtn = root.querySelector<HTMLButtonElement>('#whyCloseBtn');
  const whyContinueBtn = root.querySelector<HTMLButtonElement>('#whyContinueBtn');

  const closeModal = () => whyModal?.classList.remove('open');
  whyBtn?.addEventListener('click', () => whyModal?.classList.add('open'));
  whyCloseBtn?.addEventListener('click', closeModal);
  whyContinueBtn?.addEventListener('click', () => {
    closeModal();
    root.querySelector('#ambition')?.scrollIntoView({ behavior: 'smooth' });
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', onKey);

  return () => {
    drStage?.removeEventListener('pointermove', onDrMove);
    contraStage?.removeEventListener('pointerdown', onContraDown);
    contraStage?.removeEventListener('pointermove', onContraMove);
    window.removeEventListener('pointerup', onContraUp);
    document.removeEventListener('keydown', onKey);
  };
}
