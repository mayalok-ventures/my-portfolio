import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ARCHITECT_DATA, PERSON_DATA } from '../data/portfolioData';
import { Icons } from '../components/Icons';
import { mountElasticMesh } from '../components/ElasticMesh';
import { bindDesignSketchbook, renderDesignSketchbook } from '../components/DesignSketchbook';
import type { ModelViewerHandle } from '../components/ModelViewer3D';

interface LightboxEntry {
  src: string;
  title: string;
  meta: string;
  desc?: string;
}

export function renderArchitectPhase(): string {
  const metricsHtml = ARCHITECT_DATA.heroMetrics
    .map(
      (m, idx) => `
      <div class="ed-ledger-stat glass-icon-card" data-ed-item>
        <div class="glass-stat-head">
          <span class="glass-icon-badge" aria-hidden="true">${Icons[m.icon]()}</span>
          <div class="stat-idx">0${idx + 1}</div>
        </div>
        <div class="stat-val"><span class="tabular" data-count-to="${m.value}">0</span><span class="suf">${m.suffix}</span></div>
        <div class="stat-lbl">${m.label}</div>
      </div>`
    )
    .join('');

  const crmSoftwareHtml = ARCHITECT_DATA.crmAndSoftware
    .map(
      (w, idx) => `
      <article class="ed-plate ${idx % 2 === 1 ? 'reverse' : ''}" style="--plate-idx:${idx}" data-ed-item>
        <div class="plate-media" data-curtain-img>
          <img src="${w.image}" alt="${w.name} screenshot" loading="lazy" decoding="async" />
          <div class="plate-caption-strip">
            <span>PLATE 0${idx + 1} · ${w.workType.toUpperCase()}</span>
            <span>${w.domain.toUpperCase()}</span>
          </div>
        </div>
        <div class="plate-info">
          <div class="plate-num-bg" aria-hidden="true">0${idx + 1}</div>
          <div class="plate-role">${w.role}</div>
          <h3 class="plate-name">${w.name}</h3>
          <p class="plate-desc">${w.desc}</p>
          <div class="plate-meta-rule">
            <span>${w.status}</span>
            <span class="reg-mark">+</span>
            <a href="${w.url}" target="_blank" rel="noopener noreferrer" class="plate-live-link">
              <span>${w.domain}</span>
              ${Icons.arrowUpRight()}
            </a>
          </div>
        </div>
      </article>`
    )
    .join('');

  const frontendUiHtml = ARCHITECT_DATA.frontendUiWork
    .map(
      (item, idx) => `
      <article class="ed-web-card" data-ed-item>
        <div class="web-card-media" data-curtain-img>
          <img src="${item.image}" alt="${item.name} frontend UI screenshot" loading="lazy" decoding="async" />
          <div class="plate-caption-strip">
            <span>0${idx + 1} · UI DESIGN</span>
            <span>${item.domain.toUpperCase()}</span>
          </div>
        </div>
        <div class="web-card-body">
          <div class="plate-role">${item.role} · ${item.status}</div>
          <h3 class="web-card-title">${item.name}</h3>
          <p class="body-copy">${item.desc}</p>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="plate-live-link">
            <span>Visit ${item.domain}</span>
            ${Icons.arrowUpRight()}
          </a>
        </div>
      </article>`
    )
    .join('');

  const fullWebsitesHtml = ARCHITECT_DATA.fullWebsites
    .map(
      (item, idx) => `
      <article class="ed-web-card" data-ed-item>
        <div class="web-card-media" data-curtain-img>
          <img src="${item.image}" alt="${item.name} website screenshot" loading="lazy" decoding="async" />
          <div class="plate-caption-strip">
            <span>0${idx + 1} · ${item.status}</span>
            <span>${item.domain.toUpperCase()}</span>
          </div>
        </div>
        <div class="web-card-body">
          <div class="plate-role">${item.workType}</div>
          <h3 class="web-card-title">${item.name}</h3>
          <p class="body-copy">${item.desc}</p>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="plate-live-link">
            <span>Visit ${item.domain}</span>
            ${Icons.arrowUpRight()}
          </a>
        </div>
      </article>`
    )
    .join('');

  const landingPagesHtml = ARCHITECT_DATA.landingPages
    .map(
      (item, idx) => `
      <article class="ed-web-card" data-ed-item>
        <div class="web-card-media" data-curtain-img>
          <img src="${item.image}" alt="${item.name} landing page screenshot" loading="lazy" decoding="async" />
          <div class="plate-caption-strip">
            <span>0${idx + 1} · ${item.status}</span>
            <span>${item.domain.toUpperCase()}</span>
          </div>
        </div>
        <div class="web-card-body">
          <div class="plate-role">${item.workType}</div>
          <h3 class="web-card-title">${item.name}</h3>
          <p class="body-copy">${item.desc}</p>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="plate-live-link">
            <span>Open ${item.domain}</span>
            ${Icons.arrowUpRight()}
          </a>
        </div>
      </article>`
    )
    .join('');

  const sketchbookHtml = renderDesignSketchbook(ARCHITECT_DATA.creativeWork);

  const work3dHtml = ARCHITECT_DATA.work3d
    .map(
      (m, idx) => `
      <button
        type="button"
        class="ed-3d-item"
        data-model-idx="${idx}"
        data-ed-item
      >
        <div class="study3d-media">
          <img src="${m.image}" alt="${m.title} 3D render" loading="lazy" decoding="async" />
          <div class="plate-caption-strip">
            <span>STUDY 0${idx + 1} · ${m.fileSizeLabel}</span>
            <span>OPEN 3D VIEWER +</span>
          </div>
        </div>
        <div class="study3d-meta">
          <div class="plate-role">${m.medium}</div>
          <h3 class="study3d-title">${m.title}</h3>
          <p class="body-copy">${m.desc}</p>
        </div>
      </button>`
    )
    .join('');

  const article = ARCHITECT_DATA.publishedWriting;

  const testimonialsHtml = ARCHITECT_DATA.testimonials
    .map(
      (t) => `
      <article class="ed-testimonial-col" data-ed-item>
        <p class="testimonial-quote">"${t.quote}"</p>
        <div class="testimonial-person">
          <img src="${t.avatar}" alt="${t.name}" loading="lazy" decoding="async" />
          <div>
            <h3 class="testimonial-name">${t.name}</h3>
            <div class="testimonial-role">${t.role}</div>
          </div>
        </div>
      </article>`
    )
    .join('');

  const experienceHtml = ARCHITECT_DATA.experience
    .map(
      (j) => `
      <article class="ed-chrono-row" data-ed-item>
        <div class="chrono-marker" aria-hidden="true"><span></span></div>
        <div class="chrono-year" data-parallax-y="-12">${j.year}</div>
        <div class="chrono-copy">
          <span class="chrono-idx">${j.period} · ${j.company}</span>
          <h3 class="chrono-title">${j.title}</h3>
          <p class="chrono-desc">${j.desc}</p>
        </div>
      </article>`
    )
    .join('');

  return `
    <!-- EDITION 02 COVER SPREAD: SELECTED WORK & EXECUTION ARCHIVE -->
    <section class="ed-cover ed-cover-phase2" id="hero" data-chapter="ACT I · WORK ARCHIVE">
      <div class="container">
        <h1 class="ed-giant-banner" data-parallax-y="-18">
          <span class="banner-solid">THE</span>
          <span class="banner-outline">ARCHITECT</span>
        </h1>

        <div class="ed-arch-split">
          <div class="ed-arch-left">
            <div class="ed-split-year ed-reveal-line">
              <span>ED.</span>
              <span class="yr-red">02</span>
              <small>WORK ARCHIVE</small>
            </div>
            <div class="ed-thesis-tag ed-reveal-line">
              <span class="tag-badge">PROOF</span>
              <span class="rot-pill">${ARCHITECT_DATA.tagline}</span>
            </div>
            <p class="body-copy ed-reveal-line">${ARCHITECT_DATA.heroDesc}</p>
            <div class="hero-actions ed-reveal-line">
              <a href="#live-platforms" class="btn btn-primary">
                <span>CRM &amp; Software</span>
                ${Icons.arrowRight()}
              </a>
              <a href="#creative-studio" class="btn btn-editorial">
                <span>Design &amp; 3D</span>
                ${Icons.arrowDown()}
              </a>
            </div>
            <div class="ed-stats-rail horizontal" data-ed-group>${metricsHtml}</div>
          </div>

          <div class="ed-arch-drafting">
            <div class="draft-head">
              <span class="sec-label" style="margin:0">Execution Architecture</span>
              <span class="reg-mark">+</span>
            </div>
            <div class="sysmap-stage" id="sysmapStage">
              <svg viewBox="0 0 600 420" preserveAspectRatio="none" id="sysSvg"></svg>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ACT II: CRM SOFTWARE BUILT (Sticky Editorial Lookbook) -->
    <section class="sec" id="live-platforms" data-chapter="ACT II · CRM SOFTWARE">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">02 / CRM Software Built</div>
            <h2 class="display-title" data-story-heading>Production systems <em>engineered end-to-end.</em></h2>
          </div>
          <p class="body-copy" style="max-width:44ch" data-story-words>
            Multi-tenant CRM systems built for real estate teams and admissions counselors.
          </p>
        </div>

        <div class="ed-work-lookbook" data-sticky-stack data-ed-group>${crmSoftwareHtml}</div>
      </div>
    </section>

    <!-- ACT III: FRONTEND UI DESIGN -->
    <section class="sec" id="frontend-ui" data-chapter="ACT III · FRONTEND UI">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">03 / Frontend UI Design</div>
            <h2 class="display-title" data-story-heading>Interfaces crafted for <em>product clarity.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>3 LIVE EDTECH INTERFACES</div>
        </div>

        <div class="ed-ui-grid" data-ed-group>${frontendUiHtml}</div>
      </div>
    </section>

    <!-- ACT IV: FULL WEBSITES DESIGNED -->
    <section class="sec" id="full-websites" data-chapter="ACT IV · FULL WEBSITES">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">04 / Full Websites Designed</div>
            <h2 class="display-title" data-story-heading>Complete multi-page <em>web architecture.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>5 DESIGNED WEBSITES</div>
        </div>

        <div class="ed-web-grid" data-ed-group>${fullWebsitesHtml}</div>
      </div>
    </section>

    <!-- ACT V: LANDING PAGES BUILT -->
    <section class="sec" id="landing-pages" data-chapter="ACT V · LANDING PAGES">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">05 / Landing Pages Built</div>
            <h2 class="display-title" data-story-heading>Focused funnels <em>&amp; event launches.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>4 LIVE LANDING PAGES</div>
        </div>

        <div class="ed-web-grid" data-ed-group>${landingPagesHtml}</div>
      </div>
    </section>

    <!-- ACT VI: TACTILE SYSTEMS INTERLUDE (Emerald Chrome ElasticMesh) -->
    <section class="sec ed-elastic-interlude" id="system-interlude" data-chapter="ACT VI · ELASTIC SYSTEMS">
      <div class="container">
        <div class="ed-elastic-header" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">06 / Tactile Craft</div>
            <h2 class="display-title" data-story-heading>Elastic operations <em>under pressure.</em></h2>
          </div>
          <div class="ed-elastic-hint" data-ed-item>
            <span class="reg-mark">+</span>
            <span>DRAG · STRETCH · POKE</span>
          </div>
        </div>

        <div class="ed-elastic-stage" id="archElasticStage" role="img" aria-label="SCALE.">
          <span class="ed-elastic-fallback" aria-hidden="true">SCALE.</span>
        </div>

        <div class="ed-elastic-footer">
          <p class="ed-elastic-caption" data-story-words>
            Durable GTM, CRM, and design workflows absorb live operational stress and snap cleanly into place.
          </p>
          <span class="sec-folio">INTERACTIVE WEBGL2</span>
        </div>
      </div>
    </section>

    <!-- ACT VII: VISUAL & 3D STUDIO (Drawing Book <-> Interactive 3D Models Switch) -->
    <section class="sec" id="creative-studio" data-chapter="ACT VII · VISUAL & 3D STUDIO">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">07 / Visual &amp; 3D Studio</div>
            <h2 class="display-title" data-story-heading id="studioHeading">Drawing book <em>&amp; 3D models.</em></h2>
          </div>

          <div class="studio-switch-bar" id="studioModeSwitch" role="tablist" aria-label="Switch between Graphic Designs Drawing Book and 3D Models" data-ed-item>
            <button type="button" role="tab" class="studio-switch-btn active" id="switchDesignBtn" data-studio-tab="design" aria-selected="true">
              <span>Graphic Designs</span>
              <span class="studio-count-pill">${ARCHITECT_DATA.creativeWork.length}</span>
            </button>
            <button type="button" role="tab" class="studio-switch-btn" id="switch3dBtn" data-studio-tab="3d" aria-selected="false">
              <span>3D Models</span>
              <span class="studio-count-pill">${ARCHITECT_DATA.work3d.length}</span>
            </button>
          </div>
        </div>

        <div class="studio-panel" id="studioPanelDesign" role="tabpanel" aria-labelledby="switchDesignBtn">
          ${sketchbookHtml}
        </div>

        <div class="studio-panel" id="studioPanel3d" role="tabpanel" aria-labelledby="switch3dBtn" hidden>
          <div class="sec-head-row" style="margin-bottom:24px;padding-bottom:14px;border-bottom:1px solid var(--rule)">
            <p class="body-copy" style="margin:0;max-width:56ch">
              Click any 3D study to open the interactive WebGL viewer — drag to orbit, scroll or pinch to zoom, right-drag to pan, and inspect topology cleanly.
            </p>
            <div class="sec-folio">6 REAL .GLB MODELS · ORBIT &amp; ZOOM</div>
          </div>
          <div class="ed-3d-grid">${work3dHtml}</div>
        </div>
      </div>
    </section>

    <!-- ACT VIII: PUBLISHED WRITING / THOUGHT LEADERSHIP -->
    <section class="sec" id="writing" data-chapter="ACT VIII · PUBLISHED WRITING">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">08 / Thought Leadership</div>
            <h2 class="display-title" data-story-heading>Published <em>writing.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>${article.publication.toUpperCase()}</div>
        </div>

        <article class="ed-writing-feature" data-ed-group>
          <div class="writing-meta" data-ed-item>
            <span class="tag-badge">${article.publication.toUpperCase()}</span>
            <span class="writing-cat">${article.category}</span>
          </div>
          <h3 class="writing-title" data-ed-item>${article.title}</h3>
          <p class="body-copy writing-summary" data-ed-item>${article.summary}</p>
          <div class="writing-topics" data-ed-item>
            ${article.topics.map((t) => `<span class="topic-chip">${t}</span>`).join('')}
          </div>
          <div class="writing-actions" data-ed-item>
            <a href="${article.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
              <span>Read on Cyber Defense Magazine</span>
              ${Icons.arrowUpRight()}
            </a>
          </div>
        </article>
      </div>
    </section>

    <!-- ACT IX: CLIENT & AGENCY TESTIMONIALS -->
    <section class="sec" id="testimonials" data-chapter="ACT IX · ENDORSEMENTS">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">09 / Social Proof</div>
            <h2 class="display-title" data-story-heading>Client &amp; agency <em>notes.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>VERIFIED ENDORSEMENTS</div>
        </div>

        <div class="ed-testimonial-grid" data-ed-group>${testimonialsHtml}</div>
      </div>
    </section>

    <!-- ACT X: VERIFIED EXPERIENCE TIMELINE (2024–2026) -->
    <section class="sec" id="experience" data-chapter="ACT X · EXPERIENCE">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">10 / Verified Experience</div>
            <h2 class="display-title" data-story-heading>Roles &amp; <em>execution history.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>2024 — 2026</div>
        </div>

        <div class="ed-chrono-wrap" data-ed-group>
          <div class="spine-rail" aria-hidden="true"><div class="spine-fill"></div></div>
          ${experienceHtml}
        </div>
      </div>
    </section>

    <!-- FINALE: DIRECT CONTACT & EDITION SWITCHING -->
    <section class="ed-closing-poster" id="contact" data-chapter="FINALE · INQUIRE" data-ed-group>
      <div class="container ed-closing-inner">
        <div class="ed-closing-meta" data-ed-item>
          <span>${PERSON_DATA.location.toUpperCase()}</span>
          <span class="reg-mark">+</span>
          <span>OPEN FOR PRODUCT, GROWTH &amp; OPS OWNERSHIP</span>
        </div>
        <h2 class="ed-closing-display" data-ed-item>EXECUTION THAT<br /><em>SHIPS FAST.</em></h2>
        <p class="ed-closing-sub" data-ed-item>
          ${PERSON_DATA.email} · ${PERSON_DATA.phone}
        </p>
        <div class="hero-actions" style="justify-content:center" data-ed-item>
          <a href="mailto:${PERSON_DATA.email}" class="btn btn-dark-solid">
            <span>Email Kunal</span>
            ${Icons.arrowRight()}
          </a>
          <a href="${PERSON_DATA.phoneHref}" class="btn btn-dark-outline">
            <span>Call ${PERSON_DATA.phone}</span>
            ${Icons.arrowUpRight()}
          </a>
          <a href="${PERSON_DATA.linkedinUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-dark-outline">
            <span>LinkedIn</span>
            ${Icons.arrowUpRight()}
          </a>
          <a href="${PERSON_DATA.instagramUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-dark-outline">
            <span>Instagram</span>
            ${Icons.arrowUpRight()}
          </a>
          <a href="/" class="btn btn-dark-outline" data-nav-phase="person">
            ${Icons.arrowLeft()}
            <span>Phase 01 · The Person</span>
          </a>
          <a href="/vision" class="btn btn-dark-outline" data-nav-phase="unfiltered">
            <span>Phase 03 · The Unfiltered</span>
            ${Icons.arrowRight()}
          </a>
        </div>
      </div>
    </section>

    <!-- EDITORIAL FULLSCREEN LIGHTBOX (Drawing Book Plates) -->
    <div class="modal-backdrop" id="workLightbox" role="dialog" aria-modal="true" aria-labelledby="lbTitle">
      <div class="modal-card ed-lightbox-card">
        <div class="ed-lightbox-top">
          <div>
            <div class="plate-role" id="lbMeta" style="margin:0 0 4px"></div>
            <h3 class="display-title" id="lbTitle" style="font-size:1.55rem"></h3>
          </div>
          <button type="button" class="glass-toggle" id="lbCloseBtn" aria-label="Close preview">${Icons.close()}</button>
        </div>
        <div class="ed-lightbox-frame" id="lbFrame"></div>
        <div class="ed-lightbox-foot">
          <p class="body-copy" id="lbDesc" style="margin:0;font-size:0.88rem"></p>
          <div class="ed-lightbox-nav">
            <button type="button" class="glass-toggle" id="lbPrevBtn" aria-label="Previous item">${Icons.arrowLeft()}</button>
            <button type="button" class="glass-toggle" id="lbNextBtn" aria-label="Next item">${Icons.arrowRight()}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- INTERACTIVE 3D MODEL VIEWER MODAL -->
    <div class="modal-backdrop" id="modelViewerModal" role="dialog" aria-modal="true" aria-labelledby="m3dTitle" data-lenis-prevent>
      <div class="modal-card model3d-modal-card">
        <div class="ed-lightbox-top">
          <div>
            <div class="plate-role" id="m3dMeta" style="margin:0 0 4px"></div>
            <h3 class="display-title" id="m3dTitle" style="font-size:1.55rem"></h3>
          </div>
          <button type="button" class="glass-toggle" id="m3dCloseBtn" aria-label="Close 3D model viewer">${Icons.close()}</button>
        </div>

        <div class="model3d-canvas-wrap">
          <div class="model3d-canvas-host" id="m3dCanvasHost" data-lenis-prevent></div>
          <div class="model3d-loading" id="m3dLoading">Loading 3D geometry...</div>
        </div>

        <div class="model3d-hud">
          <div class="model3d-hud-group">
            <button type="button" class="glass-toggle model3d-hud-btn" id="m3dResetBtn">Reset View</button>
            <button type="button" class="glass-toggle model3d-hud-btn on" id="m3dRotateBtn">Auto-Rotate</button>
            <button type="button" class="glass-toggle model3d-hud-btn" id="m3dWireBtn">Wireframe</button>
            <button type="button" class="glass-toggle model3d-hud-btn" id="m3dZoomInBtn" aria-label="Zoom in">+</button>
            <button type="button" class="glass-toggle model3d-hud-btn" id="m3dZoomOutBtn" aria-label="Zoom out">-</button>
          </div>
          <div class="model3d-hud-group">
            <button type="button" class="glass-toggle model3d-hud-btn" id="m3dPrevBtn" aria-label="Previous 3D model">${Icons.arrowLeft()}</button>
            <button type="button" class="glass-toggle model3d-hud-btn" id="m3dNextBtn" aria-label="Next 3D model">${Icons.arrowRight()}</button>
          </div>
        </div>

        <div class="ed-lightbox-foot" style="padding-top:4px;border-top:1px solid var(--rule)">
          <p class="body-copy" id="m3dDesc" style="margin:0;font-size:0.86rem"></p>
          <span class="model3d-hint">LEFT-DRAG ROTATE · WHEEL/PINCH ZOOM · RIGHT-DRAG PAN</span>
        </div>
      </div>
    </div>
  `;
}

export function bindArchitectPhase(root: HTMLElement): () => void {
  // 1. Build System Execution Map
  const stage = root.querySelector<HTMLElement>('#sysmapStage');
  const svg = root.querySelector<SVGSVGElement>('#sysSvg');
  if (stage && svg) {
    const VB_W = 600;
    const VB_H = 420;
    const getPos = (id: string) => {
      const n = ARCHITECT_DATA.sysNodes.find((x) => x.id === id)!;
      return { x: (n.x / 100) * VB_W, y: (n.y / 100) * VB_H };
    };

    ARCHITECT_DATA.sysConns.forEach(([from, to]) => {
      const a = getPos(from);
      const b = getPos(to);
      const midY = (a.y + b.y) / 2;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`);
      path.setAttribute('class', 'sysmap-conn');
      path.dataset.from = from;
      path.dataset.to = to;
      svg.appendChild(path);
    });

    ARCHITECT_DATA.sysNodes.forEach((n) => {
      const el = document.createElement('div');
      el.className = `sys-node ${n.type === 'mother' ? 'mother' : ''}`;
      el.style.left = `${n.x}%`;
      el.style.top = `${n.y}%`;
      el.innerHTML = `<div class="nname">${n.name}</div><div class="nrole">${n.role}</div>`;
      el.addEventListener('mouseenter', () => {
        el.classList.add('hi');
        svg.querySelectorAll<SVGPathElement>('.sysmap-conn').forEach((c) => {
          if (c.dataset.from === n.id || c.dataset.to === n.id) c.classList.add('lit');
        });
      });
      el.addEventListener('mouseleave', () => {
        el.classList.remove('hi');
        svg.querySelectorAll('.sysmap-conn').forEach((c) => c.classList.remove('lit'));
      });
      stage.appendChild(el);
    });
  }

  // 2. Studio Switcher (Graphic Designs Drawing Book <-> Interactive 3D Models)
  const switchDesignBtn = root.querySelector<HTMLButtonElement>('#switchDesignBtn');
  const switch3dBtn = root.querySelector<HTMLButtonElement>('#switch3dBtn');
  const panelDesign = root.querySelector<HTMLElement>('#studioPanelDesign');
  const panel3d = root.querySelector<HTMLElement>('#studioPanel3d');

  const setStudioTab = (tab: 'design' | '3d') => {
    const isDesign = tab === 'design';
    switchDesignBtn?.classList.toggle('active', isDesign);
    switch3dBtn?.classList.toggle('active', !isDesign);
    switchDesignBtn?.setAttribute('aria-selected', String(isDesign));
    switch3dBtn?.setAttribute('aria-selected', String(!isDesign));
    if (panelDesign) panelDesign.hidden = !isDesign;
    if (panel3d) panel3d.hidden = isDesign;
    if (!isDesign && panel3d && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const items = panel3d.querySelectorAll<HTMLElement>('.ed-3d-item');
      if (items.length) {
        gsap.fromTo(
          items,
          {
            rotateY: (i: number) => (i % 2 === 0 ? -12 : 12),
            scale: 0.88,
            y: 26,
            opacity: 0,
            transformPerspective: 1100,
          },
          {
            rotateY: 0,
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: { amount: 0.28, from: 'center' },
            ease: 'expo.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    }
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };

  switchDesignBtn?.addEventListener('click', () => setStudioTab('design'));
  switch3dBtn?.addEventListener('click', () => setStudioTab('3d'));

  // 3. Editorial Fullscreen Lightbox for Drawing Book Plates
  const lb = root.querySelector<HTMLElement>('#workLightbox');
  const lbFrame = root.querySelector<HTMLElement>('#lbFrame');
  const lbTitle = root.querySelector<HTMLElement>('#lbTitle');
  const lbMeta = root.querySelector<HTMLElement>('#lbMeta');
  const lbDesc = root.querySelector<HTMLElement>('#lbDesc');
  const lbCloseBtn = root.querySelector<HTMLButtonElement>('#lbCloseBtn');
  const lbPrevBtn = root.querySelector<HTMLButtonElement>('#lbPrevBtn');
  const lbNextBtn = root.querySelector<HTMLButtonElement>('#lbNextBtn');

  const creativeEntries: LightboxEntry[] = ARCHITECT_DATA.creativeWork.map((c) => ({
    src: c.image,
    title: c.title,
    meta: c.categoryLabel,
  }));

  let activeIndex = 0;

  const renderLightbox = () => {
    const item = creativeEntries[activeIndex];
    if (!item || !lbFrame || !lbTitle || !lbMeta || !lbDesc) return;
    let img = lbFrame.querySelector<HTMLImageElement>('#lbImg');
    if (!img) {
      img = document.createElement('img');
      img.id = 'lbImg';
      lbFrame.appendChild(img);
    }
    img.src = item.src;
    img.alt = item.title;
    lbTitle.textContent = item.title;
    lbMeta.textContent = item.meta;
    lbDesc.textContent = item.desc || '';
  };

  const openLightbox = (idx: number) => {
    activeIndex = Math.max(0, Math.min(creativeEntries.length - 1, idx));
    renderLightbox();
    lb?.classList.add('open');
  };

  const closeLightbox = () => {
    lb?.classList.remove('open');
    if (lbFrame) lbFrame.replaceChildren();
  };

  const sketchbookCtrl = bindDesignSketchbook(root, ARCHITECT_DATA.creativeWork, (idx) => {
    openLightbox(idx);
  });

  const onStep = (dir: number) => {
    if (!creativeEntries.length) return;
    activeIndex = (activeIndex + dir + creativeEntries.length) % creativeEntries.length;
    renderLightbox();
  };

  lbCloseBtn?.addEventListener('click', closeLightbox);
  lbPrevBtn?.addEventListener('click', () => onStep(-1));
  lbNextBtn?.addEventListener('click', () => onStep(1));
  const onBackdropClick = (e: MouseEvent) => {
    if (e.target === lb) closeLightbox();
  };
  lb?.addEventListener('click', onBackdropClick);

  // 4. Interactive 3D Model Viewer Modal
  const m3dModal = root.querySelector<HTMLElement>('#modelViewerModal');
  const m3dHost = root.querySelector<HTMLElement>('#m3dCanvasHost');
  const m3dLoading = root.querySelector<HTMLElement>('#m3dLoading');
  const m3dTitle = root.querySelector<HTMLElement>('#m3dTitle');
  const m3dMeta = root.querySelector<HTMLElement>('#m3dMeta');
  const m3dDesc = root.querySelector<HTMLElement>('#m3dDesc');
  const m3dCloseBtn = root.querySelector<HTMLButtonElement>('#m3dCloseBtn');
  const m3dResetBtn = root.querySelector<HTMLButtonElement>('#m3dResetBtn');
  const m3dRotateBtn = root.querySelector<HTMLButtonElement>('#m3dRotateBtn');
  const m3dWireBtn = root.querySelector<HTMLButtonElement>('#m3dWireBtn');
  const m3dZoomInBtn = root.querySelector<HTMLButtonElement>('#m3dZoomInBtn');
  const m3dZoomOutBtn = root.querySelector<HTMLButtonElement>('#m3dZoomOutBtn');
  const m3dPrevBtn = root.querySelector<HTMLButtonElement>('#m3dPrevBtn');
  const m3dNextBtn = root.querySelector<HTMLButtonElement>('#m3dNextBtn');

  let activeModelIdx = 0;
  let activeViewer: ModelViewerHandle | null = null;
  let autoRotateOn = true;
  let wireframeOn = false;
  let loadSeq = 0;

  const disposeViewer = () => {
    activeViewer?.dispose();
    activeViewer = null;
  };

  const openModelViewer = async (idx: number) => {
    const models = ARCHITECT_DATA.work3d;
    activeModelIdx = (idx + models.length) % models.length;
    const item = models[activeModelIdx];
    if (!item || !m3dModal || !m3dHost) return;

    const seq = ++loadSeq;
    disposeViewer();
    autoRotateOn = true;
    wireframeOn = false;
    m3dRotateBtn?.classList.add('on');
    m3dWireBtn?.classList.remove('on');

    if (m3dMeta) m3dMeta.textContent = `${item.medium} · ${item.fileSizeLabel}`;
    if (m3dTitle) m3dTitle.textContent = item.title;
    if (m3dDesc) m3dDesc.textContent = item.desc;
    if (m3dLoading) {
      m3dLoading.textContent = `Loading 3D geometry (${item.fileSizeLabel})...`;
      m3dLoading.hidden = false;
    }

    m3dModal.classList.add('open');

    const mod = await import('../components/ModelViewer3D');
    if (seq !== loadSeq || !m3dModal.classList.contains('open')) return;

    activeViewer = mod.mountModelViewer3D(m3dHost, {
      modelUrl: item.modelUrl,
      onProgress: (pct) => {
        if (m3dLoading && seq === loadSeq) {
          m3dLoading.textContent = `Loading 3D geometry (${pct}%)...`;
        }
      },
      onLoaded: () => {
        if (m3dLoading && seq === loadSeq) m3dLoading.hidden = true;
      },
      onError: (msg) => {
        if (m3dLoading && seq === loadSeq) {
          m3dLoading.textContent = `Failed to load 3D model: ${msg}`;
          m3dLoading.hidden = false;
        }
      },
    });
  };

  const closeModelViewer = () => {
    loadSeq += 1;
    m3dModal?.classList.remove('open');
    disposeViewer();
  };

  root.querySelectorAll<HTMLButtonElement>('[data-model-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.modelIdx || '0', 10);
      void openModelViewer(idx);
    });
  });

  m3dCloseBtn?.addEventListener('click', closeModelViewer);
  const onM3dBackdropClick = (e: MouseEvent) => {
    if (e.target === m3dModal) closeModelViewer();
  };
  m3dModal?.addEventListener('click', onM3dBackdropClick);

  m3dResetBtn?.addEventListener('click', () => activeViewer?.resetCamera());
  m3dRotateBtn?.addEventListener('click', () => {
    autoRotateOn = !autoRotateOn;
    m3dRotateBtn.classList.toggle('on', autoRotateOn);
    activeViewer?.setAutoRotate(autoRotateOn);
  });
  m3dWireBtn?.addEventListener('click', () => {
    wireframeOn = !wireframeOn;
    m3dWireBtn.classList.toggle('on', wireframeOn);
    activeViewer?.setWireframe(wireframeOn);
  });
  m3dZoomInBtn?.addEventListener('click', () => activeViewer?.zoomBy(0.8));
  m3dZoomOutBtn?.addEventListener('click', () => activeViewer?.zoomBy(1.25));
  m3dPrevBtn?.addEventListener('click', () => void openModelViewer(activeModelIdx - 1));
  m3dNextBtn?.addEventListener('click', () => void openModelViewer(activeModelIdx + 1));

  const onKeyDown = (e: KeyboardEvent) => {
    if (m3dModal?.classList.contains('open')) {
      if (e.key === 'Escape') closeModelViewer();
      else if (e.key === 'ArrowLeft') void openModelViewer(activeModelIdx - 1);
      else if (e.key === 'ArrowRight') void openModelViewer(activeModelIdx + 1);
      return;
    }
    if (!lb?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') onStep(-1);
    else if (e.key === 'ArrowRight') onStep(1);
  };
  document.addEventListener('keydown', onKeyDown);

  // 5. Mount Emerald Chrome ElasticMesh
  const cleanups: Array<() => void> = [sketchbookCtrl.destroy, disposeViewer];
  const archElasticStage = root.querySelector<HTMLElement>('#archElasticStage');
  if (archElasticStage) {
    cleanups.push(
      mountElasticMesh(archElasticStage, {
        text: 'SCALE.',
        fontFamily: "'Space Grotesk', system-ui, sans-serif",
        fontWeight: 900,
        material: 'chrome',
        color: '#22c55e',
        theme: 'dark',
        inflate: 1.0,
        stiffness: 0.54,
        wobble: 0.58,
        grabRadius: 74,
        stretch: 0.52,
        press: 0.55,
        shadow: 0.6,
        intro: true,
      })
    );
  }

  return () => {
    lb?.removeEventListener('click', onBackdropClick);
    m3dModal?.removeEventListener('click', onM3dBackdropClick);
    document.removeEventListener('keydown', onKeyDown);
    cleanups.forEach((fn) => fn());
  };
}
