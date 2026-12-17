import { PERSON_DATA } from '../data/portfolioData';
import { Icons } from '../components/Icons';
import { renderSoftwareLogoStrips } from '../components/ToolLogos';
import { mountRippleDistortion } from '../components/RippleDistortion';
import { mountElasticMesh } from '../components/ElasticMesh';

export function renderPersonPhase(): string {
  const highlightsHtml = PERSON_DATA.identityHighlights
    .map(
      (item, idx) => `
        <div class="ed-ledger-stat glass-icon-card" data-ed-item>
          <div class="glass-stat-head">
            <span class="glass-icon-badge" aria-hidden="true">${Icons[item.icon]()}</span>
            <div class="stat-idx">0${idx + 1} · ${item.label.toUpperCase()}</div>
          </div>
          <div class="stat-val">${item.value}</div>
          <div class="stat-lbl">${item.sub}</div>
        </div>
      `
    )
    .join('');

  const approachHtml = PERSON_DATA.workApproach
    .map(
      (step) => `
      <div class="approach-row">
        <span class="approach-num">${step.step}</span>
        <div>
          <h3 class="approach-title">${step.title}</h3>
          <p class="approach-desc">${step.detail}</p>
        </div>
      </div>`
    )
    .join('');

  const rolesHtml = PERSON_DATA.roles
    .map(
      (r, idx) => `
      <article class="ed-broadsheet-col glass-icon-card" data-ed-item>
        <div class="role-head">
          <span class="glass-icon-badge" aria-hidden="true">${Icons[r.icon]()}</span>
          <span class="plate-num">0${idx + 1}</span>
        </div>
        <h3>${r.title}</h3>
        <p>${r.desc}</p>
      </article>`
    )
    .join('');

  const aboutHtml = PERSON_DATA.aboutParagraphs
    .map(
      (p, idx) =>
        `<p class="body-copy ${idx === 0 ? 'about-lead' : ''}" ${idx > 0 ? 'data-story-words' : ''}>${p}</p>`
    )
    .join('');

  const educationHtml = PERSON_DATA.education
    .map(
      (ed) => `
      <div class="ed-edu-row glass-icon-card" data-ed-item>
        <span class="glass-icon-badge" aria-hidden="true">${Icons[ed.icon]()}</span>
        <div>
          <span class="edu-period">${ed.period}</span>
          <h3 class="edu-degree">${ed.degree}</h3>
          <div class="edu-detail">${ed.detail}</div>
        </div>
      </div>`
    )
    .join('');

  const capabilitiesHtml = PERSON_DATA.capabilities
    .map(
      (cap, idx) => `
      <div class="ed-skill-row ed-capability-row glass-icon-card" data-ed-item>
        <div class="cap-badge-cell">
          <span class="glass-icon-badge" aria-hidden="true">${Icons[cap.icon]()}</span>
          <span class="skill-idx">0${idx + 1}</span>
        </div>
        <h3 class="skill-name">${cap.name}</h3>
        <div class="cap-stack">${cap.stack}</div>
        <div class="cap-tier-wrap">
          <span class="ed-cap-tier">${cap.tier}</span>
        </div>
      </div>`
    )
    .join('');

  return `
    <!-- COVER SPREAD: Kunal Pratap Singh Identity over Frosted Glass Hand Stage -->
    <section class="ed-cover" id="home" data-chapter="ACT I · THE PERSON">
      <div class="container">
        <div class="ed-cover-stage">
          <!-- Layer 1: Colossal Solid Condensed Wordmark Behind Portrait -->
          <div class="ed-masthead-back" aria-hidden="true" data-parallax-y="-26">
            <span>${PERSON_DATA.nameLines[0].toUpperCase()}</span>
          </div>

          <!-- Centerpiece Real Portrait with OGL RippleDistortion & VOGUE Focus Frame -->
          <div class="ed-portrait-col">
            <div class="ed-cover-photo">
              <img src="${PERSON_DATA.heroImage}" alt="${PERSON_DATA.nameLines.join(' ')}" fetchpriority="high" decoding="async" />
              <div class="ed-ripple-host" id="coverRippleHost"></div>
              <div class="focus-frame" aria-hidden="true">
                <span class="focus-label">focus</span>
              </div>
            </div>
            <div class="ed-cutout-tag" aria-hidden="true">
              <span class="cutout-solid">SHIP</span>
              <span class="cutout-red">PRODUCT · GROWTH · OPS</span>
            </div>
          </div>

          <!-- Layer 2: Hollow Outlined Typography Intersecting OVER Portrait -->
          <div class="ed-masthead-front" aria-hidden="true" data-parallax-y="-26">
            <span>${PERSON_DATA.nameLines[0].toUpperCase()}</span>
          </div>

          <!-- Left Margin Personal Positioning -->
          <div class="ed-cover-left">
            <div class="ed-split-year ed-reveal-line" aria-label="2026">
              <span>20</span>
              <span class="yr-red">26</span>
              <small>${PERSON_DATA.location.toUpperCase()}</small>
            </div>

            <div class="ed-thesis-tag ed-reveal-line">
              <span class="tag-badge">FOCUS</span>
              <span class="rot-pill" id="rotThesis">${PERSON_DATA.rotatingLines[0]}</span>
            </div>

            <h1 class="ed-cover-subhead ed-reveal-line">
              ${PERSON_DATA.nameLines[0]} <em>${PERSON_DATA.nameLines[1]}</em>
            </h1>

            <p class="body-copy ed-reveal-line">${PERSON_DATA.heroDesc}</p>

            <div class="hero-actions ed-reveal-line">
              <a href="/business" class="btn btn-primary" data-nav-phase="architect">
                <span>Explore Work</span>
                ${Icons.arrowRight()}
              </a>
              <a href="#contact" class="btn btn-editorial">
                <span>Contact</span>
                ${Icons.arrowDown()}
              </a>
            </div>
          </div>

          <!-- Right Margin: Optical Glass Icon Ledger over Living Water & 3D Hand -->
          <div class="ed-cover-right">
            <div class="ed-stats-rail" data-ed-group>${highlightsHtml}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- SPREAD 02: NARRATIVE & HOW I WORK -->
    <section class="sec" id="about" data-chapter="ACT II · PERSPECTIVE">
      <div class="container">
        <div class="ed-manifesto-spread">
          <div class="ed-vertical-spine" aria-hidden="true" data-parallax-y="-44">
            <span>B</span><span>U</span><span>I</span><span>L</span><span>D</span>
          </div>

          <div class="ed-manifesto-copy" data-ed-group>
            <div class="sec-label" data-ed-item>02 / Who I Am &amp; How I Work</div>
            <h2 class="display-title" data-story-heading>Creative Meets <em>Execution.</em></h2>
            <div class="ed-essay-cols" data-ed-item>
              ${aboutHtml}
            </div>
            <blockquote class="ed-pull-quote" data-story-words>
              "${PERSON_DATA.pullQuote}"
            </blockquote>
          </div>

          <aside class="ed-approach-sheet" data-ed-item aria-label="Working Philosophy">
            <div class="approach-head">
              <span class="sec-label" style="margin:0">Working Philosophy</span>
              <span class="reg-mark">+</span>
            </div>
            <div class="approach-list">
              ${approachHtml}
            </div>
            <div class="approach-foot">
              <span>${PERSON_DATA.location.toUpperCase()}</span>
              <span>PRACTICAL · ACCOUNTABLE</span>
            </div>
          </aside>
        </div>

        <div class="ed-broadsheet-strip" data-ed-group>${rolesHtml}</div>
      </div>
    </section>

    <!-- ACT III: TACTILE CRAFT INTERLUDE (Interactive 3D Chrome ElasticMesh) -->
    <section class="sec ed-elastic-interlude" id="craft-interlude" data-chapter="ACT III · CRAFT ETHOS">
      <div class="container">
        <div class="ed-elastic-header" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">03 / Operating Principle</div>
            <h2 class="display-title" data-story-heading>Software built for <em>real friction.</em></h2>
          </div>
          <div class="ed-elastic-hint" data-ed-item>
            <span class="reg-mark">+</span>
            <span>DRAG · STRETCH · POKE</span>
          </div>
        </div>

        <div class="ed-elastic-stage" id="personElasticStage" role="img" aria-label="SHIP.">
          <span class="ed-elastic-fallback" aria-hidden="true">SHIP.</span>
        </div>

        <div class="ed-elastic-footer">
          <p class="ed-elastic-caption" data-story-words>
            Pull, stretch, or poke — reliable systems absorb real operational friction and hold their shape.
          </p>
          <span class="sec-folio">INTERACTIVE WEBGL2</span>
        </div>
      </div>
    </section>

    <!-- SPREAD 04: EDUCATION & CREDENTIALS -->
    <section class="sec" id="education" data-chapter="ACT IV · CREDENTIALS">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">04 / Education &amp; Training</div>
            <h2 class="display-title" data-story-heading>Academic track <em>&amp; credentials.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>2021 — PRESENT</div>
        </div>

        <div class="ed-edu-ledger ed-edu-spread" data-ed-group>${educationHtml}</div>
      </div>
    </section>

    <!-- SPREAD 05: CORE CAPABILITIES (Credible Qualitative Tiers — No Arbitrary Percentages) -->
    <section class="sec" id="capabilities" data-chapter="ACT V · CAPABILITIES">
      <div class="container">
        <div class="sec-head-row" data-ed-group>
          <div data-ed-item>
            <div class="sec-label">05 / Core Capabilities</div>
            <h2 class="display-title" data-story-heading>Where I <em>deliver.</em></h2>
          </div>
          <div class="sec-folio" data-ed-item>STRENGTHS · TOOLS · EXECUTION</div>
        </div>

        <div class="ed-skills-ledger" data-ed-group>${capabilitiesHtml}</div>

        ${renderSoftwareLogoStrips()}
      </div>
    </section>

    <!-- SPREAD 06: MONUMENTAL PAPER-CONTRAST CLOSING POSTER -->
    <section class="ed-closing-poster" id="contact" data-chapter="FINALE · CONNECT" data-ed-group>
      <div class="container ed-closing-inner">
        <div class="ed-closing-meta" data-ed-item>
          <span>${PERSON_DATA.location.toUpperCase()}</span>
          <span class="reg-mark">+</span>
          <span>PRODUCT · GROWTH · OPERATIONS</span>
        </div>

        <h2 class="ed-closing-display" data-ed-item>
          READY TO BUILD<br /><em>&amp; EXECUTE.</em>
        </h2>

        <p class="ed-closing-sub" data-ed-item>
          ${PERSON_DATA.email} · ${PERSON_DATA.phone}
        </p>

        <div class="hero-actions" style="justify-content:center" data-ed-item>
          <a href="/business" class="btn btn-dark-solid" data-nav-phase="architect">
            <span>Explore Selected Work</span>
            ${Icons.arrowRight()}
          </a>
          <a href="mailto:${PERSON_DATA.email}" class="btn btn-dark-outline">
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
        </div>
      </div>
    </section>
  `;
}

export function bindPersonPhase(root: HTMLElement): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rotEl = root.querySelector<HTMLElement>('#rotThesis');
  let i = 0;
  const timer = reduced
    ? 0
    : window.setInterval(() => {
        if (!rotEl) return;
        i = (i + 1) % PERSON_DATA.rotatingLines.length;
        rotEl.textContent = PERSON_DATA.rotatingLines[i];
      }, 2500);

  const cleanups: Array<() => void> = [];

  const coverRippleHost = root.querySelector<HTMLElement>('#coverRippleHost');
  if (coverRippleHost) {
    cleanups.push(
      mountRippleDistortion(coverRippleHost, {
        src: PERSON_DATA.heroImage,
        brushSize: 135,
        strength: 0.14,
        swirl: 0.85,
        rings: 3,
        spread: 4.5,
        fade: 2.6,
        spacing: 14,
        glint: 0.28,
        tint: '#d92630',
        tintAmount: 0.16,
        highlightColor: '#f2ece1',
        grayscale: true,
        trigger: 'both',
        clickStrength: 1.8,
        quality: 'medium',
      })
    );
  }

  const personElasticStage = root.querySelector<HTMLElement>('#personElasticStage');
  if (personElasticStage) {
    cleanups.push(
      mountElasticMesh(personElasticStage, {
        text: 'SHIP.',
        fontFamily: "'Space Grotesk', system-ui, sans-serif",
        fontWeight: 900,
        material: 'chrome',
        color: '#f2ece1',
        theme: 'dark',
        inflate: 1.05,
        stiffness: 0.5,
        wobble: 0.62,
        grabRadius: 76,
        stretch: 0.55,
        press: 0.55,
        shadow: 0.65,
        intro: true,
      })
    );
  }

  return () => {
    if (timer) window.clearInterval(timer);
    cleanups.forEach((fn) => fn());
  };
}
