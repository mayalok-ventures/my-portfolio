import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Bespoke Editorial & Gallery Motion Engine (GSAP + ScrollTrigger synced with Lenis).
 * Every section carries a distinct architectural or photographic reveal signature.
 * Content remains immediately readable under `prefers-reduced-motion: reduce`.
 */
export function initEditorialMotion(root: HTMLElement): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const isCompactTouch = !finePointer || window.innerWidth < 768;

  const counters = root.querySelectorAll<HTMLElement>('[data-count-to]');
  const progressBar = document.getElementById('storyProgressBar');

  if (reduced) {
    counters.forEach((el) => {
      el.textContent = el.dataset.countTo || '0';
    });
    root.querySelectorAll<HTMLElement>('.spine-fill').forEach((el) => {
      el.style.height = '100%';
    });
    if (progressBar) {
      progressBar.style.transform = 'scaleX(1)';
    }
    return () => {};
  }

  let focusMoveHandler: ((e: PointerEvent) => void) | null = null;
  let coverElRef: HTMLElement | null = null;
  const pointerCleanups: Array<() => void> = [];
  let sysmapRafId = 0;

  const ctx = gsap.context(() => {
    const markCustom = (el: Element | null | undefined) => {
      if (!el) return;
      el.setAttribute('data-custom-reveal', '1');
      el.querySelectorAll('[data-ed-item], [data-curtain-img]').forEach((child) => {
        child.setAttribute('data-custom-reveal', '1');
      });
    };

    // -------------------------------------------------------------------------
    // 1. COVER HERO OPENING SEQUENCE
    // -------------------------------------------------------------------------
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    const revealLines = root.querySelectorAll('.ed-reveal-line');
    if (revealLines.length) {
      tl.fromTo(
        revealLines,
        { yPercent: 28, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.075,
          clearProps: 'transform,opacity',
        },
        0.04
      );
    }

    const coverPortrait = root.querySelector('.ed-cover-photo');
    if (coverPortrait) {
      tl.fromTo(
        coverPortrait,
        { clipPath: 'inset(10% 0% 0% 0%)', scale: 1.06, opacity: 0.45 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          opacity: 1,
          duration: 0.98,
          ease: 'expo.out',
          clearProps: 'transform,opacity,clipPath',
        },
        0.06
      );
    }

    const focusBox = root.querySelector('.focus-frame');
    if (focusBox) {
      tl.fromTo(
        focusBox,
        { scale: 1.24, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'opacity',
        },
        0.32
      );
    }

    // -------------------------------------------------------------------------
    // 2. TOP PROGRESS RAIL & PARALLAX TYPOGRAPHY
    // -------------------------------------------------------------------------
    const phaseView = root.querySelector<HTMLElement>('#phaseView') || root;
    if (progressBar) {
      gsap.fromTo(
        progressBar,
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: 'left center',
          ease: 'none',
          scrollTrigger: {
            trigger: phaseView,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.25,
          },
        }
      );
    }

    root.querySelectorAll<HTMLElement>('[data-story-words]').forEach((el) => {
      if (isCompactTouch) {
        gsap.fromTo(
          el,
          { y: 12, opacity: 0.3 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: el, start: 'top 94%', once: true },
          }
        );
        return;
      }

      const rawText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!rawText) return;
      if (!el.getAttribute('aria-label')) {
        el.setAttribute('aria-label', rawText);
      }
      const words = rawText.split(' ');
      el.innerHTML = words
        .map(
          (word, idx) =>
            `<span class="story-word" aria-hidden="true">${word}${idx < words.length - 1 ? ' ' : ''}</span>`
        )
        .join('');

      const wordEls = el.querySelectorAll<HTMLElement>('.story-word');
      if (wordEls.length) {
        gsap.fromTo(
          wordEls,
          { opacity: 0.42 },
          {
            opacity: 1,
            stagger: 0.06,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top 93%',
              end: 'bottom 68%',
              scrub: 0.45,
            },
          }
        );
      }
    });

    root.querySelectorAll<HTMLElement>('[data-story-heading]').forEach((heading) => {
      gsap.fromTo(
        heading,
        { clipPath: 'inset(0% 0% 24% 0%)', y: 14, opacity: 0.35 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
          opacity: 1,
          duration: 0.52,
          ease: 'power3.out',
          clearProps: 'transform,opacity,clipPath',
          scrollTrigger: {
            trigger: heading,
            start: 'top 97%',
            once: true,
          },
        }
      );
    });

    if (finePointer && window.innerWidth >= 768) {
      root.querySelectorAll<HTMLElement>('[data-parallax-y]').forEach((el) => {
        const dist = parseFloat(el.dataset.parallaxY || '-48');
        gsap.to(el, {
          y: dist,
          ease: 'none',
          scrollTrigger: {
            trigger: el.closest('section') || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.9,
          },
        });
      });
    }

    // -------------------------------------------------------------------------
    // 3. PHASE 01 (THE PERSON) — UNIQUE CHAPTER SIGNATURES
    // -------------------------------------------------------------------------

    // #home right stats rail: Alternating left/right glass-pane mask wipes
    const personHeroStats = root.querySelectorAll<HTMLElement>('#home .ed-stats-rail .ed-ledger-stat');
    if (personHeroStats.length) {
      personHeroStats.forEach((card, idx) => {
        markCustom(card);
        const fromClip = idx % 2 === 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)';
        tl.fromTo(
          card,
          { clipPath: fromClip, opacity: 0.35 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.68,
            ease: 'expo.out',
            clearProps: 'opacity,clipPath',
          },
          0.16 + idx * 0.08
        );
      });
    }

    // #about manifesto spread: Opposing column convergence
    const aboutCopy = root.querySelector<HTMLElement>('#about .ed-manifesto-copy');
    const aboutSheet = root.querySelector<HTMLElement>('#about .ed-approach-sheet');
    if (aboutCopy && aboutSheet) {
      markCustom(aboutCopy);
      markCustom(aboutSheet);
      gsap.fromTo(
        aboutCopy,
        { x: -34, opacity: 0.15 },
        {
          x: 0,
          opacity: 1,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '#about .ed-manifesto-spread', start: 'top 90%', once: true },
        }
      );
      gsap.fromTo(
        aboutSheet,
        { x: 34, opacity: 0.15 },
        {
          x: 0,
          opacity: 1,
          duration: 0.82,
          delay: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '#about .ed-manifesto-spread', start: 'top 90%', once: true },
        }
      );
    }

    // #about role pillars: Diagonal parallelogram slit reveal + counter-tilt settle
    const aboutRoleCards = root.querySelectorAll<HTMLElement>('#about .ed-broadsheet-col');
    if (aboutRoleCards.length) {
      aboutRoleCards.forEach((card, idx) => {
        markCustom(card);
        gsap.fromTo(
          card,
          {
            clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)',
            rotateZ: idx % 2 === 0 ? -1.4 : 1.4,
            opacity: 0.35,
          },
          {
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
            rotateZ: 0,
            opacity: 1,
            duration: 0.72,
            delay: idx * 0.06,
            ease: 'expo.out',
            clearProps: 'transform,opacity,clipPath',
            scrollTrigger: { trigger: '#about .ed-broadsheet-strip', start: 'top 92%', once: true },
          }
        );
      });
    }

    // #craft-interlude: Cinematic iris letterbox aperture
    const personElastic = root.querySelector<HTMLElement>('#craft-interlude .ed-elastic-stage');
    if (personElastic) {
      markCustom(personElastic);
      gsap.fromTo(
        personElastic,
        { clipPath: 'inset(16% 10% 16% 10%)', scale: 0.94, opacity: 0.35 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          opacity: 1,
          duration: 0.92,
          ease: 'expo.out',
          clearProps: 'transform,opacity,clipPath',
          scrollTrigger: { trigger: personElastic, start: 'top 90%', once: true },
        }
      );
    }

    // #education: Split-ledger hinge unfold (left-hinged vs right-hinged)
    const eduRows = root.querySelectorAll<HTMLElement>('#education .ed-edu-row');
    if (eduRows.length) {
      eduRows.forEach((card, idx) => {
        markCustom(card);
        const fromLeft = idx % 2 === 0;
        gsap.fromTo(
          card,
          {
            rotateY: fromLeft ? -12 : 12,
            transformOrigin: fromLeft ? 'left center' : 'right center',
            transformPerspective: 1100,
            opacity: 0.35,
          },
          {
            rotateY: 0,
            opacity: 1,
            duration: 0.64,
            delay: idx * 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: '#education .ed-edu-ledger', start: 'top 94%', once: true },
          }
        );
      });
    }

    // #capabilities: Horizontal louvre glass wipe + icon chip pop + center-out logo split
    const capRows = root.querySelectorAll<HTMLElement>('#capabilities .ed-capability-row');
    if (capRows.length) {
      capRows.forEach((row, idx) => {
        markCustom(row);
        const badge = row.querySelector<HTMLElement>('.glass-icon-badge');
        gsap.fromTo(
          row,
          { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.45 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.68,
            delay: idx * 0.055,
            ease: 'expo.out',
            clearProps: 'opacity,clipPath',
            scrollTrigger: { trigger: '#capabilities .ed-skills-ledger', start: 'top 95%', once: true },
          }
        );
        if (badge) {
          gsap.fromTo(
            badge,
            { scale: 0.72, opacity: 0.35 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.5,
              delay: idx * 0.055 + 0.14,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: '#capabilities .ed-skills-ledger', start: 'top 95%', once: true },
            }
          );
        }
      });
    }

    const marqueeWrap = root.querySelector<HTMLElement>('#capabilities .ed-tool-marquee-wrap');
    if (marqueeWrap) {
      gsap.fromTo(
        marqueeWrap,
        { clipPath: 'inset(0% 44% 0% 44%)', opacity: 0.35 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.85,
          ease: 'expo.out',
          clearProps: 'opacity,clipPath',
          scrollTrigger: { trigger: marqueeWrap, start: 'top 94%', once: true },
        }
      );
    }

    // -------------------------------------------------------------------------
    // 4. PHASE 02 (THE ARCHITECT) — BESPOKE GALLERY & ARCHIVE ANIMATIONS
    // -------------------------------------------------------------------------

    // #hero Phase 02: Opposing giant banner scroll drift + skewed metrics wave + SVG circuit draw
    const archBanner = root.querySelector<HTMLElement>('.ed-cover-phase2 .ed-giant-banner');
    if (archBanner) {
      const solid = archBanner.querySelector<HTMLElement>('.banner-solid');
      const outline = archBanner.querySelector<HTMLElement>('.banner-outline');
      if (solid) {
        gsap.to(solid, {
          x: -26,
          ease: 'none',
          scrollTrigger: { trigger: archBanner, start: 'top 30%', end: 'bottom top', scrub: 0.7 },
        });
      }
      if (outline) {
        gsap.to(outline, {
          x: 26,
          ease: 'none',
          scrollTrigger: { trigger: archBanner, start: 'top 30%', end: 'bottom top', scrub: 0.7 },
        });
      }
    }

    const archMetrics = root.querySelectorAll<HTMLElement>('.ed-cover-phase2 .ed-stats-rail .ed-ledger-stat');
    if (archMetrics.length) {
      archMetrics.forEach((card, idx) => {
        markCustom(card);
        tl.fromTo(
          card,
          { x: -18, y: 18, skewX: -4, opacity: 0.15 },
          {
            x: 0,
            y: 0,
            skewX: 0,
            opacity: 1,
            duration: 0.62,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0.18 + idx * 0.06
        );
      });
    }

    const sysmapStage = root.querySelector<HTMLElement>('#sysmapStage');
    if (sysmapStage) {
      sysmapRafId = window.requestAnimationFrame(() => {
        const paths = sysmapStage.querySelectorAll<SVGPathElement>('.sysmap-conn');
        const nodes = sysmapStage.querySelectorAll<HTMLElement>('.sys-node');
        paths.forEach((p, idx) => {
          const len = p.getTotalLength();
          gsap.fromTo(
            p,
            { strokeDasharray: len, strokeDashoffset: len, opacity: 0.25 },
            {
              strokeDashoffset: 0,
              opacity: 1,
              duration: 0.85,
              delay: 0.14 + idx * 0.055,
              ease: 'power2.out',
              clearProps: 'strokeDasharray,strokeDashoffset,opacity',
            }
          );
        });
        if (nodes.length) {
          gsap.fromTo(
            nodes,
            { scale: 0.86, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.55,
              stagger: 0.045,
              delay: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }
      });
    }

    // #live-platforms (CRM Lookbook): Center-out film-gate slit + vertical inner image parallax
    const crmPlates = root.querySelectorAll<HTMLElement>('#live-platforms .ed-plate');
    crmPlates.forEach((plate, idx) => {
      markCustom(plate);
      const media = plate.querySelector<HTMLElement>('.plate-media');
      const img = media?.querySelector<HTMLImageElement>('img');
      gsap.fromTo(
        plate,
        { y: 24, opacity: 0.3 },
        {
          y: 0,
          opacity: 1,
          duration: 0.68,
          delay: idx * 0.05,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: plate, start: 'top 92%', once: true },
        }
      );
      if (media) {
        gsap.fromTo(
          media,
          { clipPath: 'inset(0% 46% 0% 46%)', opacity: 0.55 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.88,
            ease: 'expo.out',
            clearProps: 'opacity,clipPath',
            scrollTrigger: { trigger: plate, start: 'top 90%', once: true },
          }
        );
      }
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.14 },
          {
            scale: 1.0,
            duration: 1.05,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: { trigger: plate, start: 'top 90%', once: true },
          }
        );
        gsap.to(img, {
          yPercent: 5,
          ease: 'none',
          scrollTrigger: { trigger: plate, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
        });
      }
    });

    // #frontend-ui (3 EdTech UIs Gallery): Triptych Wing Fan-Out
    const uiCards = root.querySelectorAll<HTMLElement>('#frontend-ui .ed-web-card');
    if (uiCards.length) {
      uiCards.forEach((card, idx) => {
        markCustom(card);
        const media = card.querySelector<HTMLElement>('.web-card-media');
        const img = media?.querySelector<HTMLImageElement>('img');
        if (idx % 3 === 1) {
          gsap.fromTo(
            card,
            { clipPath: 'inset(24% 0% 24% 0%)', y: 20, opacity: 0.35 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              opacity: 1,
              duration: 0.72,
              delay: 0.08,
              ease: 'expo.out',
              clearProps: 'transform,opacity,clipPath',
              scrollTrigger: { trigger: '#frontend-ui .ed-ui-grid', start: 'top 93%', once: true },
            }
          );
        } else {
          const fromLeft = idx % 3 === 0;
          gsap.fromTo(
            card,
            {
              rotateY: fromLeft ? 14 : -14,
              x: fromLeft ? -36 : 36,
              opacity: 0.25,
              transformPerspective: 1100,
            },
            {
              rotateY: 0,
              x: 0,
              opacity: 1,
              duration: 0.72,
              delay: idx * 0.06,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: '#frontend-ui .ed-ui-grid', start: 'top 93%', once: true },
            }
          );
        }
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.1 },
            {
              scale: 1,
              duration: 0.9,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: '#frontend-ui .ed-ui-grid', start: 'top 93%', once: true },
            }
          );
        }
      });
    }

    // #full-websites (5 Websites Gallery): Alternating opposing curtain wipes + masonry drift
    const siteCards = root.querySelectorAll<HTMLElement>('#full-websites .ed-web-card');
    if (siteCards.length) {
      siteCards.forEach((card, idx) => {
        markCustom(card);
        const media = card.querySelector<HTMLElement>('.web-card-media');
        const img = media?.querySelector<HTMLImageElement>('img');
        const isEven = idx % 2 === 0;

        gsap.fromTo(
          card,
          { clipPath: isEven ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)', opacity: 0.35 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.78,
            delay: (idx % 2) * 0.08,
            ease: 'expo.out',
            clearProps: 'opacity,clipPath',
            scrollTrigger: { trigger: card, start: 'top 94%', once: true },
          }
        );

        if (img) {
          gsap.fromTo(
            img,
            { xPercent: isEven ? -6 : 6, scale: 1.12 },
            {
              xPercent: 0,
              scale: 1.0,
              duration: 0.95,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: card, start: 'top 94%', once: true },
            }
          );
        }
      });

      const mmSites = gsap.matchMedia();
      mmSites.add('(min-width: 1024px)', () => {
        siteCards.forEach((card, idx) => {
          if (idx % 2 === 1) {
            gsap.to(card, {
              y: -18,
              ease: 'none',
              scrollTrigger: {
                trigger: '#full-websites .ed-web-grid',
                start: 'top 80%',
                end: 'bottom 25%',
                scrub: 0.85,
              },
            });
          }
        });
      });
    }

    // #landing-pages (4 Landing Pages Gallery): Camera lens aperture develop reveal
    const lpCards = root.querySelectorAll<HTMLElement>('#landing-pages .ed-web-card');
    if (lpCards.length) {
      lpCards.forEach((card, idx) => {
        markCustom(card);
        const media = card.querySelector<HTMLElement>('.web-card-media');
        const img = media?.querySelector<HTMLImageElement>('img');
        gsap.fromTo(
          card,
          { clipPath: 'inset(14% 12% 14% 12% round 10px)', scale: 0.93, opacity: 0.35 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 6px)',
            scale: 1,
            opacity: 1,
            duration: 0.74,
            delay: (idx % 2) * 0.08,
            ease: 'expo.out',
            clearProps: 'transform,opacity,clipPath',
            scrollTrigger: { trigger: card, start: 'top 94%', once: true },
          }
        );
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.14 },
            {
              scale: 1.0,
              duration: 0.92,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: card, start: 'top 94%', once: true },
            }
          );
        }
      });
    }

    // Interactive optical tilt depth on Frontend UI & Landing Page gallery cards (desktop fine pointer)
    if (finePointer) {
      const tiltCards = [
        ...Array.from(root.querySelectorAll<HTMLElement>('#frontend-ui .ed-web-card')),
        ...Array.from(root.querySelectorAll<HTMLElement>('#landing-pages .ed-web-card')),
      ];
      tiltCards.forEach((card) => {
        const rotX = gsap.quickTo(card, 'rotateX', { duration: 0.35, ease: 'power3.out' });
        const rotY = gsap.quickTo(card, 'rotateY', { duration: 0.35, ease: 'power3.out' });
        card.style.transformStyle = 'preserve-3d';
        const onMove = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
          const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
          rotX(-ny * 4.5);
          rotY(nx * 5.0);
        };
        const onLeave = () => {
          rotX(0);
          rotY(0);
        };
        card.addEventListener('pointermove', onMove, { passive: true });
        card.addEventListener('pointerleave', onLeave, { passive: true });
        pointerCleanups.push(() => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
        });
      });
    }

    // #system-interlude: Cinema-scope horizontal letterbox unroll
    const archElastic = root.querySelector<HTMLElement>('#system-interlude .ed-elastic-stage');
    if (archElastic) {
      markCustom(archElastic);
      gsap.fromTo(
        archElastic,
        { clipPath: 'inset(22% 0% 22% 0%)', opacity: 0.35 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.88,
          ease: 'expo.out',
          clearProps: 'opacity,clipPath',
          scrollTrigger: { trigger: archElastic, start: 'top 90%', once: true },
        }
      );
    }

    // #creative-studio Drawing Book: 3D studio table lay-flat aperture
    const sketchbook = root.querySelector<HTMLElement>('#creative-studio .sketchbook-wrapper');
    if (sketchbook) {
      gsap.fromTo(
        sketchbook,
        { clipPath: 'inset(0% 10% 0% 10%)', rotateX: 15, scale: 0.93, opacity: 0.35, transformPerspective: 1400 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          rotateX: 0,
          scale: 1,
          opacity: 1,
          duration: 0.88,
          ease: 'expo.out',
          clearProps: 'transform,opacity,clipPath',
          scrollTrigger: { trigger: sketchbook, start: 'top 90%', once: true },
        }
      );
    }

    // #writing: Broadsheet top-down hairline unfold + domino topic chip wave
    const writingFeature = root.querySelector<HTMLElement>('#writing .ed-writing-feature');
    if (writingFeature) {
      markCustom(writingFeature);
      gsap.fromTo(
        writingFeature,
        { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.4 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.78,
          ease: 'expo.out',
          clearProps: 'opacity,clipPath',
          scrollTrigger: { trigger: writingFeature, start: 'top 92%', once: true },
        }
      );
    }
    const writingChips = root.querySelectorAll<HTMLElement>('#writing .topic-chip');
    if (writingChips.length) {
      gsap.fromTo(
        writingChips,
        { scale: 0.84, y: 12, opacity: 0 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          duration: 0.48,
          stagger: 0.06,
          delay: 0.16,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '#writing .ed-writing-feature', start: 'top 92%', once: true },
        }
      );
    }

    // #testimonials: Alternating depth wave + circular avatar aperture wipe
    const testimonialCols = root.querySelectorAll<HTMLElement>('#testimonials .ed-testimonial-col');
    if (testimonialCols.length) {
      testimonialCols.forEach((col, idx) => {
        markCustom(col);
        const avatar = col.querySelector<HTMLImageElement>('.testimonial-person img');
        gsap.fromTo(
          col,
          { y: idx % 2 === 1 ? -22 : 30, opacity: 0.2 },
          {
            y: 0,
            opacity: 1,
            duration: 0.74,
            delay: idx * 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: '#testimonials .ed-testimonial-grid', start: 'top 92%', once: true },
          }
        );
        if (avatar) {
          gsap.fromTo(
            avatar,
            { clipPath: 'circle(0% at 50% 50%)' },
            {
              clipPath: 'circle(72% at 50% 50%)',
              duration: 0.78,
              delay: idx * 0.09 + 0.15,
              ease: 'expo.out',
              clearProps: 'clipPath',
              scrollTrigger: { trigger: '#testimonials .ed-testimonial-grid', start: 'top 92%', once: true },
            }
          );
        }
      });
    }

    // #experience: Emerge-from-spine reveal on chronology rows
    const expRows = root.querySelectorAll<HTMLElement>('#experience .ed-chrono-row');
    if (expRows.length) {
      expRows.forEach((row, idx) => {
        markCustom(row);
        gsap.fromTo(
          row,
          { x: -24, clipPath: 'inset(0% 16% 0% 0%)', opacity: 0.3 },
          {
            x: 0,
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.65,
            delay: idx * 0.04,
            ease: 'power3.out',
            clearProps: 'transform,opacity,clipPath',
            scrollTrigger: { trigger: row, start: 'top 93%', once: true },
          }
        );
      });
    }

    // -------------------------------------------------------------------------
    // 5. PHASE 03 (THE UNFILTERED) DOM-ONLY REVEALS
    // -------------------------------------------------------------------------
    const ambSpread = root.querySelector<HTMLElement>('#ambition .ed-ambition-spread');
    if (ambSpread) {
      gsap.fromTo(
        ambSpread,
        { scale: 0.95, y: 24, opacity: 0.25 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: ambSpread, start: 'top 88%', once: true },
        }
      );
    }
    const drStage = root.querySelector<HTMLElement>('#darkroom .darkroom-stage');
    if (drStage) {
      gsap.fromTo(
        drStage,
        { clipPath: 'inset(14% 0% 14% 0%)', opacity: 0.3 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.95,
          ease: 'expo.out',
          clearProps: 'opacity,clipPath',
          scrollTrigger: { trigger: drStage, start: 'top 88%', once: true },
        }
      );
    }
    const philBtns = root.querySelectorAll<HTMLElement>('#philosophy .phil-btn');
    if (philBtns.length) {
      gsap.fromTo(
        philBtns,
        { rotateX: 9, y: 22, opacity: 0, transformPerspective: 900 },
        {
          rotateX: 0,
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '#philosophy .phil-grid', start: 'top 88%', once: true },
        }
      );
    }
    const contraStage = root.querySelector<HTMLElement>('#contradictions .contra-stage');
    if (contraStage) {
      gsap.fromTo(
        contraStage,
        { clipPath: 'inset(0% 20% 0% 20%)', opacity: 0.3 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.92,
          ease: 'expo.out',
          clearProps: 'opacity,clipPath',
          scrollTrigger: { trigger: contraStage, start: 'top 88%', once: true },
        }
      );
    }
    const entryRows = root.querySelectorAll<HTMLElement>('#confessions .ed-entry-row');
    if (entryRows.length) {
      gsap.fromTo(
        entryRows,
        { x: -20, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '#confessions .entry-list', start: 'top 88%', once: true },
        }
      );
    }

    // -------------------------------------------------------------------------
    // 6. FALLBACKS FOR ANY REMAINING UNMARKED CURTAINS / GROUPS
    // -------------------------------------------------------------------------
    root
      .querySelectorAll<HTMLElement>('[data-curtain-img]:not([data-custom-reveal])')
      .forEach((wrap) => {
        const img = wrap.querySelector('img');
        gsap.fromTo(
          wrap,
          { clipPath: 'inset(0% 0% 18% 0%)', opacity: 0.45 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'opacity,clipPath',
            scrollTrigger: { trigger: wrap, start: 'top 90%', once: true },
          }
        );
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.1 },
            {
              scale: 1.0,
              duration: 1.0,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: wrap, start: 'top 90%', once: true },
            }
          );
        }
      });

    root.querySelectorAll<HTMLElement>('[data-ed-group]').forEach((group) => {
      const items = group.querySelectorAll('[data-ed-item]:not([data-custom-reveal])');
      if (!items.length) return;
      gsap.fromTo(
        items,
        { y: 16, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.05,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: group, start: 'top 93%', once: true },
        }
      );
    });

    // Chronology spine scrub
    const journeySec = root.querySelector<HTMLElement>('#journey, #experience');
    const spineFill = root.querySelector<HTMLElement>('.spine-fill');
    if (journeySec && spineFill) {
      gsap.fromTo(
        spineFill,
        { scaleY: 0 },
        {
          scaleY: 1,
          transformOrigin: 'top center',
          ease: 'none',
          scrollTrigger: {
            trigger: journeySec,
            start: 'top 72%',
            end: 'bottom 78%',
            scrub: 0.65,
          },
        }
      );
    }

    root
      .querySelectorAll<HTMLElement>('#journey .ed-chrono-row, #experience .ed-chrono-row')
      .forEach((row) => {
        ScrollTrigger.create({
          trigger: row,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => row.classList.add('is-active'),
          onLeave: () => row.classList.remove('is-active'),
          onEnterBack: () => row.classList.add('is-active'),
          onLeaveBack: () => row.classList.remove('is-active'),
        });
      });

    // Desktop sticky layered CRM plate stack
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1141px) and (prefers-reduced-motion: no-preference)', () => {
      root.querySelectorAll<HTMLElement>('[data-sticky-stack]').forEach((stack) => {
        const plates = Array.from(stack.querySelectorAll<HTMLElement>('.ed-plate'));
        for (let i = 0; i < plates.length - 1; i++) {
          const current = plates[i];
          const next = plates[i + 1];
          gsap.fromTo(
            current,
            { scale: 1, opacity: 1, filter: 'brightness(1)' },
            {
              scale: 0.94,
              opacity: 0.34,
              filter: 'brightness(0.62)',
              transformOrigin: 'top center',
              ease: 'none',
              scrollTrigger: {
                trigger: next,
                start: 'top 88%',
                end: 'top 20%',
                scrub: 0.6,
              },
            }
          );
        }
      });
    });

    // Closing poster parallax handoff
    if (finePointer && window.innerWidth >= 768) {
      const closingPoster = root.querySelector<HTMLElement>('.ed-closing-poster');
      const closingInner = root.querySelector<HTMLElement>('.ed-closing-inner');
      if (closingPoster && closingInner) {
        gsap.fromTo(
          closingInner,
          { y: -32 },
          {
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: closingPoster,
              start: 'top bottom',
              end: 'top 35%',
              scrub: 0.7,
            },
          }
        );
      }
    }

    // Count-up tabular numerals
    counters.forEach((el) => {
      const raw = el.dataset.countTo || '0';
      const targetVal = parseFloat(raw);
      const isDecimal = raw.includes('.');
      const obj = { v: 0 };
      gsap.to(obj, {
        v: targetVal,
        duration: 1.0,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 94%',
          once: true,
        },
        onUpdate: () => {
          if (isDecimal) {
            el.textContent = obj.v.toFixed(1);
          } else if (targetVal >= 1000) {
            el.textContent = Math.round(obj.v).toLocaleString('en-US');
          } else {
            el.textContent = String(Math.round(obj.v));
          }
        },
        onComplete: () => {
          el.textContent =
            !isDecimal && targetVal >= 1000
              ? targetVal.toLocaleString('en-US')
              : raw;
        },
      });
    });

    // Interactive Pointer Offset on VOGUE Crimson Focus Frame
    if (finePointer) {
      coverElRef = root.querySelector<HTMLElement>('.ed-cover-stage');
      if (coverElRef && focusBox) {
        const xTo = gsap.quickTo(focusBox, 'x', { duration: 0.45, ease: 'power3.out' });
        const yTo = gsap.quickTo(focusBox, 'y', { duration: 0.45, ease: 'power3.out' });
        focusMoveHandler = (e: PointerEvent) => {
          if (!coverElRef) return;
          const r = coverElRef.getBoundingClientRect();
          const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
          const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
          xTo(nx * 14);
          yTo(ny * 10);
        };
        coverElRef.addEventListener('pointermove', focusMoveHandler, { passive: true });
      }
    }
  }, root);

  window.setTimeout(() => ScrollTrigger.refresh(), 160);

  return () => {
    if (sysmapRafId) window.cancelAnimationFrame(sysmapRafId);
    pointerCleanups.forEach((fn) => fn());
    if (coverElRef && focusMoveHandler) {
      coverElRef.removeEventListener('pointermove', focusMoveHandler);
    }
    ctx.revert();
  };
}
