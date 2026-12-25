/* ==========================================================================
   Espresso Minimalist — Vanilla JS, Lenis & GSAP ScrollTrigger Interactions
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';

  let lenis = null;

  if (hasGSAP && hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  /* --------------------------------------------------------------------------
     1. Smooth Scroll (Lenis + GSAP ScrollTrigger Sync)
     -------------------------------------------------------------------------- */
  function initSmoothScroll() {
    if (!prefersReducedMotion && hasLenis) {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        smoothWheel: true,
        touchMultiplier: 1.4,
      });

      if (hasGSAP && hasScrollTrigger) {
        lenis.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    }

    // Intercept in-page anchor links for clean offset scrolling
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const targetId = link.getAttribute('href');
        if (!targetId || targetId === '#') return;
        const targetEl = document.querySelector(targetId);
        if (!targetEl) return;

        event.preventDefault();
        closeDrawer();

        if (lenis) {
          lenis.scrollTo(targetEl, { offset: -76 });
        } else {
          const top = targetEl.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     2. Sticky Header & Mobile Drawer
     -------------------------------------------------------------------------- */
  const drawer = document.getElementById('mobile-drawer');
  const menuToggle = document.getElementById('menu-toggle');

  function openDrawer() {
    if (!drawer || !menuToggle) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (!drawer || !menuToggle) return;
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    if (!document.getElementById('reservation-modal')?.classList.contains('is-open')) {
      if (lenis) lenis.start();
      document.body.style.overflow = '';
    }
  }

  function initHeader() {
    const header = document.querySelector('.site-header');
    if (header) {
      const updateHeader = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 24);
      };
      updateHeader();
      window.addEventListener('scroll', updateHeader, { passive: true });
    }

    if (menuToggle && drawer) {
      menuToggle.addEventListener('click', () => {
        const isOpen = drawer.classList.contains('is-open');
        if (isOpen) closeDrawer();
        else openDrawer();
      });

      drawer.querySelectorAll('[data-close-drawer]').forEach((el) => {
        el.addEventListener('click', closeDrawer);
      });
    }
  }

  /* --------------------------------------------------------------------------
     3. Magnetic Buttons (Fine Pointer Only)
     -------------------------------------------------------------------------- */
  function initMagneticButtons() {
    if (prefersReducedMotion || !hasFinePointer) return;

    const maxOffset = 6;
    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('pointermove', (event) => {
        const rect = btn.getBoundingClientRect();
        const relX = (event.clientX - rect.left) / rect.width - 0.5;
        const relY = (event.clientY - rect.top) / rect.height - 0.5;
        const x = relX * maxOffset * 2;
        const y = relY * maxOffset * 2;

        if (hasGSAP) {
          window.gsap.to(btn, { x, y, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
        } else {
          btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        }
      });

      btn.addEventListener('pointerleave', () => {
        if (hasGSAP) {
          window.gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
        } else {
          btn.style.transform = '';
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. Hero Entrance & Subtle Scroll Zoom
     -------------------------------------------------------------------------- */
  function initHeroAnimation() {
    if (prefersReducedMotion || !hasGSAP) return;

    const mm = window.gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      window.gsap.from('.hero-stagger', {
        y: 26,
        opacity: 0,
        duration: 0.9,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      window.gsap.from('.hero-media-reveal', {
        y: 34,
        opacity: 0,
        duration: 1.05,
        delay: 0.22,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (hasScrollTrigger) {
        window.gsap.fromTo(
          '.hero__img',
          { scale: 1 },
          {
            scale: 1.1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero__media',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });
  }

  /* --------------------------------------------------------------------------
     5. Signature Drinks — 3D Tilt Slider
     -------------------------------------------------------------------------- */
  function initTiltSlider() {
    const slider = document.getElementById('tilt-slider');
    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');
    const currentEl = document.getElementById('slider-current');
    const progressBar = document.getElementById('slider-progress-bar');
    if (!slider) return;

    const cards = Array.from(slider.querySelectorAll('.tilt-card'));
    if (!cards.length) return;

    let activeIndex = 0;

    const getStepWidth = () => {
      const first = cards[0];
      const track = slider.querySelector('.tilt-track');
      const gap = track ? parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || '24') : 24;
      return first.getBoundingClientRect().width + gap;
    };

    const updateUI = () => {
      const maxScroll = Math.max(1, slider.scrollWidth - slider.clientWidth);
      const ratio = Math.min(1, Math.max(0, slider.scrollLeft / maxScroll));
      const step = getStepWidth();
      activeIndex = Math.min(cards.length - 1, Math.max(0, Math.round(slider.scrollLeft / step)));

      if (currentEl) {
        currentEl.textContent = String(activeIndex + 1).padStart(2, '0');
      }
      if (progressBar) {
        const minWidthPct = 100 / cards.length;
        const barWidth = Math.max(minWidthPct, (slider.clientWidth / slider.scrollWidth) * 100);
        const travel = Math.max(0, 100 - barWidth);
        const offsetPct = travel > 0 ? ((ratio * travel) / barWidth) * 100 : 0;
        progressBar.style.width = `${barWidth.toFixed(1)}%`;
        progressBar.style.transform = `translateX(${offsetPct.toFixed(2)}%)`;
      }
      if (prevBtn) prevBtn.disabled = slider.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = slider.scrollLeft >= maxScroll - 4;
    };

    const scrollToIndex = (index) => {
      const clamped = Math.max(0, Math.min(cards.length - 1, index));
      const left = clamped * getStepWidth();
      slider.scrollTo({ left, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    };

    prevBtn?.addEventListener('click', () => scrollToIndex(activeIndex - 1));
    nextBtn?.addEventListener('click', () => scrollToIndex(activeIndex + 1));

    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    });

    slider.addEventListener('scroll', updateUI, { passive: true });
    window.addEventListener('resize', updateUI, { passive: true });
    updateUI();

    // Pointer drag-to-scroll for desktop mice
    let isPointerDown = false;
    let startX = 0;
    let startScrollLeft = 0;

    slider.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      isPointerDown = true;
      startX = event.clientX;
      startScrollLeft = slider.scrollLeft;
      slider.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (event) => {
      if (!isPointerDown) return;
      const dx = event.clientX - startX;
      slider.scrollLeft = startScrollLeft - dx * 1.15;
    });

    const stopDragging = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      slider.classList.remove('is-dragging');
    };
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);

    // 3D Tilt effect on each card (fine pointers & motion enabled)
    if (!prefersReducedMotion && hasFinePointer) {
      cards.forEach((card) => {
        const inner = card.querySelector('.tilt-card__inner');
        if (!inner) return;

        card.addEventListener('pointermove', (event) => {
          if (isPointerDown) return;
          const rect = card.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          const rotateY = (px - 0.5) * 14;
          const rotateX = (0.5 - py) * 11;

          inner.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
          inner.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
          inner.style.setProperty('--glare-opacity', '1');

          if (hasGSAP) {
            window.gsap.to(inner, {
              rotateX,
              rotateY,
              z: 10,
              duration: 0.35,
              ease: 'power2.out',
              transformPerspective: 1100,
              overwrite: 'auto',
            });
          } else {
            inner.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
          }
        });

        card.addEventListener('pointerleave', () => {
          inner.style.setProperty('--glare-opacity', '0');
          if (hasGSAP) {
            window.gsap.to(inner, {
              rotateX: 0,
              rotateY: 0,
              z: 0,
              duration: 0.65,
              ease: 'power3.out',
              transformPerspective: 1100,
              overwrite: 'auto',
            });
          } else {
            inner.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
          }
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
     6. Fly Cards — Experiența & Povestea (ScrollTrigger)
     -------------------------------------------------------------------------- */
  function initFlyCards() {
    if (prefersReducedMotion || !hasGSAP || !hasScrollTrigger) return;

    const mm = window.gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      document.querySelectorAll('.fly-card').forEach((card, index) => {
        const dir = card.getAttribute('data-fly-dir') || 'bottom';
        const fromVars = {
          opacity: 0,
          scale: 0.95,
          y: 72,
          x: 0,
          rotation: index % 2 === 0 ? -2.2 : 2.2,
        };

        if (dir === 'left') {
          fromVars.x = -56;
          fromVars.y = 44;
          fromVars.rotation = -3;
        } else if (dir === 'right') {
          fromVars.x = 56;
          fromVars.y = 44;
          fromVars.rotation = 3;
        }

        window.gsap.from(card, {
          ...fromVars,
          duration: 0.95,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 87%',
            once: true,
          },
        });
      });
    });

    // Subtle inner image parallax on desktop (avoids conflicting with card entrance transform)
    mm.add('(min-width: 1025px) and (prefers-reduced-motion: no-preference)', () => {
      document.querySelectorAll('.fly-card__media img').forEach((img) => {
        window.gsap.fromTo(
          img,
          { scale: 1.08, yPercent: -4 },
          {
            scale: 1.08,
            yPercent: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('.fly-card'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });
    });
  }

  /* --------------------------------------------------------------------------
     7. Menu Extended Filter Tabs
     -------------------------------------------------------------------------- */
  function initMenuFilter() {
    const tabs = Array.from(document.querySelectorAll('.menu-tab'));
    const groups = Array.from(document.querySelectorAll('.menu-group'));
    if (!tabs.length || !groups.length) return;

    const activateTab = (targetTab) => {
      const category = targetTab.getAttribute('data-category');

      tabs.forEach((tab) => {
        const isActive = tab === targetTab;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
      });

      const visibleItems = [];
      groups.forEach((group) => {
        const groupName = group.getAttribute('data-group');
        const show = category === 'all' || groupName === category;
        group.hidden = !show;
        if (show) {
          visibleItems.push(...group.querySelectorAll('.menu-item'));
        }
      });

      if (!prefersReducedMotion && hasGSAP && visibleItems.length) {
        window.gsap.fromTo(
          visibleItems,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.025,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (hasScrollTrigger) {
        requestAnimationFrame(() => window.ScrollTrigger.refresh());
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab));

      tab.addEventListener('keydown', (event) => {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          tabs[nextIndex].focus();
          activateTab(tabs[nextIndex]);
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     8. Gallery Reveal
     -------------------------------------------------------------------------- */
  function initGalleryReveal() {
    if (prefersReducedMotion || !hasGSAP || !hasScrollTrigger) return;

    const mm = window.gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      window.gsap.from('.gallery-item', {
        y: 36,
        opacity: 0,
        duration: 0.85,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.gallery-grid',
          start: 'top 84%',
          once: true,
        },
      });
    });
  }

  /* --------------------------------------------------------------------------
     9. Reservation Modal
     -------------------------------------------------------------------------- */
  function initReservationModal() {
    const modal = document.getElementById('reservation-modal');
    const form = document.getElementById('reservation-form');
    const successEl = document.getElementById('reservation-success');
    const summaryEl = document.getElementById('reservation-summary');
    const errorEl = document.getElementById('reservation-error');
    const dateInput = document.getElementById('reservation-date');
    if (!modal || !form) return;

    let lastFocused = null;

    // Set default & minimum date to today
    const today = new Date().toISOString().split('T')[0];
    if (dateInput) {
      dateInput.min = today;
      if (!dateInput.value) dateInput.value = today;
    }

    const openModal = (trigger) => {
      lastFocused = trigger || document.activeElement;
      closeDrawer();
      form.hidden = false;
      if (successEl) successEl.hidden = true;
      if (errorEl) errorEl.hidden = true;

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      if (lenis) lenis.stop();
      document.body.style.overflow = 'hidden';

      const firstInput = form.querySelector('input[name="name"]');
      setTimeout(() => firstInput?.focus(), 120);
    };

    const closeModal = () => {
      if (!modal.classList.contains('is-open')) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      if (lenis) lenis.start();
      document.body.style.overflow = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    };

    document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
      trigger.addEventListener('click', () => openModal(trigger));
    });

    modal.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (modal.classList.contains('is-open')) closeModal();
        else if (drawer?.classList.contains('is-open')) closeDrawer();
      }
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const contact = String(data.get('contact') || '').trim();
      const date = String(data.get('date') || '').trim();
      const time = String(data.get('time') || '').trim();
      const guests = String(data.get('guests') || '').trim();

      if (!name || !contact || !date) {
        if (errorEl) {
          errorEl.textContent = 'Te rugăm să completezi numele, datele de contact și data dorită.';
          errorEl.hidden = false;
        }
        return;
      }

      if (errorEl) errorEl.hidden = true;
      form.hidden = true;

      if (summaryEl) {
        const guestLabel = guests === '1' ? '1 persoană' : `${guests} persoane`;
        summaryEl.textContent = `Mulțumim, ${name}. Am reținut solicitarea pentru ${guestLabel} în data de ${date}, la ora ${time}. Confirmarea revine rapid la ${contact}.`;
      }
      if (successEl) successEl.hidden = false;
      form.reset();
      if (dateInput) dateInput.value = today;
    });
  }

  /* --------------------------------------------------------------------------
     Init All
     -------------------------------------------------------------------------- */
  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initSmoothScroll();
  initHeader();
  initMagneticButtons();
  initHeroAnimation();
  initTiltSlider();
  initFlyCards();
  initMenuFilter();
  initGalleryReveal();
  initReservationModal();
})();
