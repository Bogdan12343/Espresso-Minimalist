(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';

  let lenisInstance = null;

  /* ------------------------------------------------------------------------
     1. Smooth Scroll (Lenis synchronized with GSAP ScrollTrigger)
     ------------------------------------------------------------------------ */
  function initSmoothScroll() {
    if (!prefersReducedMotion && typeof window.Lenis === 'function') {
      lenisInstance = new window.Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        touchMultiplier: 1.5,
        autoRaf: false,
        anchors: false,
      });

      if (hasGsap && hasScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
        lenisInstance.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => {
          lenisInstance.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenisInstance.raf(time);
          window.requestAnimationFrame(raf);
        };
        window.requestAnimationFrame(raf);
      }
    } else if (hasGsap && hasScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    window.addEventListener('load', () => {
      if (lenisInstance) lenisInstance.resize();
      if (hasScrollTrigger) window.ScrollTrigger.refresh();
    });

    // Smooth anchor navigation with reliable native fallback
    const closeMobileDrawerIfOpen = () => {
      const toggle = document.querySelector('.nav-toggle');
      const drawer = document.getElementById('mobile-drawer');
      if (toggle && drawer && toggle.getAttribute('aria-expanded') === 'true') {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Deschide meniul de navigare');
        drawer.hidden = true;
      }
    };

    const canUseLenis = () => {
      if (!lenisInstance || lenisInstance.isStopped) return false;
      lenisInstance.resize();
      return typeof lenisInstance.limit === 'number' && lenisInstance.limit > 0;
    };

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;

        if (targetId === '#top') {
          event.preventDefault();
          closeMobileDrawerIfOpen();
          if (canUseLenis()) {
            lenisInstance.scrollTo(0, { duration: 1.0 });
          } else {
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }
          return;
        }

        const target = document.querySelector(targetId);
        if (!target) return;

        event.preventDefault();
        closeMobileDrawerIfOpen();
        const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72);
        if (canUseLenis()) {
          lenisInstance.scrollTo(target, { offset: -72, duration: 1.0 });
        } else {
          window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header & Mobile Drawer
     ------------------------------------------------------------------------ */
  function initHeader() {
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('.nav-toggle');
    const drawer = document.getElementById('mobile-drawer');

    if (header) {
      const updateHeader = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 24);
      };
      updateHeader();
      window.addEventListener('scroll', updateHeader, { passive: true });
    }

    if (!toggle || !drawer) return;

    const setOpen = (isOpen) => {
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute(
        'aria-label',
        isOpen ? 'Închide meniul de navigare' : 'Deschide meniul de navigare'
      );
      drawer.hidden = !isOpen;
    };

    toggle.addEventListener('click', () => {
      const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isExpanded);
    });

    drawer.querySelectorAll('a, button').forEach((item) => {
      item.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && !drawer.hidden) {
        setOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Magnetic Buttons (fine pointers + non-reduced motion)
     ------------------------------------------------------------------------ */
  function initMagneticButtons() {
    if (prefersReducedMotion || !hasFinePointer) return;

    document.querySelectorAll('.js-magnetic').forEach((btn) => {
      const strength = btn.classList.contains('btn-icon') ? 0.28 : 0.16;
      const maxOffset = 6;

      btn.addEventListener('pointermove', (event) => {
        if (btn.disabled) return;
        const rect = btn.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * strength;
        const y = (event.clientY - rect.top - rect.height / 2) * strength;
        const clampedX = Math.max(-maxOffset, Math.min(maxOffset, x));
        const clampedY = Math.max(-maxOffset, Math.min(maxOffset, y));
        btn.style.setProperty('--mag-x', `${clampedX.toFixed(2)}px`);
        btn.style.setProperty('--mag-y', `${clampedY.toFixed(2)}px`);
      });

      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Hero Entrance, Scroll Zoom & Fly Cards (GSAP + ScrollTrigger)
     ------------------------------------------------------------------------ */
  function initHeroAndScrollAnimations() {
    if (prefersReducedMotion || !hasGsap || !hasScrollTrigger) return;

    const gsap = window.gsap;

    // Gentle hero entrance (elements stay visible by default if JS fails)
    gsap.from('.hero__meta, .hero__title, .hero__aside', {
      y: 26,
      opacity: 0,
      duration: 0.9,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });

    gsap.from('.hero__frame', {
      y: 30,
      opacity: 0,
      duration: 1.05,
      delay: 0.18,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });

    // Subtle scroll zoom on hero editorial image
    const heroImg = document.querySelector('.hero__img');
    if (heroImg) {
      gsap.to(heroImg, {
        scale: 1.08,
        yPercent: 4,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero__media',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // Responsive Fly Cards choreography
    const mm = gsap.matchMedia();

    mm.add('(min-width: 769px)', () => {
      gsap.utils.toArray('.fly-card').forEach((card) => {
        const dir = card.dataset.fly === 'right' ? 1 : -1;
        gsap.from(card, {
          x: dir * 64,
          y: 80,
          rotation: dir * 3.2,
          scale: 0.95,
          opacity: 0,
          duration: 1.0,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 86%',
            once: true,
          },
        });
      });
    });

    mm.add('(max-width: 768px)', () => {
      gsap.utils.toArray('.fly-card').forEach((card) => {
        const dir = card.dataset.fly === 'right' ? 1 : -1;
        gsap.from(card, {
          x: dir * 24,
          y: 40,
          rotation: dir * 1.8,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            once: true,
          },
        });
      });
    });

    // Subtle gallery reveal
    gsap.from('.gallery-item', {
      y: 36,
      opacity: 0,
      duration: 0.85,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.gallery-grid',
        start: 'top 82%',
        once: true,
      },
    });
  }

  /* ------------------------------------------------------------------------
     5. Interactive 3D Tilt Slider (Signature Drinks)
     ------------------------------------------------------------------------ */
  function initTiltSlider() {
    const slider = document.getElementById('tilt-slider');
    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');
    const counter = document.getElementById('slider-counter');
    const progressBar = document.getElementById('slider-progress-bar');

    if (!slider) return;

    const cards = Array.from(slider.querySelectorAll('.tilt-card'));
    const total = cards.length;
    if (!total) return;

    const formatIndex = (num) => String(num).padStart(2, '0');

    const getStepWidth = () => {
      const first = cards[0];
      const track = slider.querySelector('.tilt-slider__track');
      const gap = track ? parseFloat(window.getComputedStyle(track).gap) || 24 : 24;
      return first.getBoundingClientRect().width + gap;
    };

    const updateUI = () => {
      const maxScroll = Math.max(1, slider.scrollWidth - slider.clientWidth);
      const ratio = Math.max(0, Math.min(1, slider.scrollLeft / maxScroll));
      const activeIdx = Math.min(
        total,
        Math.max(1, Math.round(ratio * (total - 1)) + 1)
      );

      if (counter) {
        counter.textContent = `${formatIndex(activeIdx)} / ${formatIndex(total)}`;
      }
      if (progressBar) {
        const minPct = 100 / total;
        progressBar.style.width = `${Math.max(minPct, ratio * 100)}%`;
      }
      if (prevBtn) prevBtn.disabled = slider.scrollLeft <= 6;
      if (nextBtn) nextBtn.disabled = slider.scrollLeft >= maxScroll - 6;
    };

    const scrollByCards = (direction) => {
      slider.scrollBy({
        left: direction * getStepWidth(),
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    };

    if (prevBtn) prevBtn.addEventListener('click', () => scrollByCards(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => scrollByCards(1));

    slider.addEventListener('scroll', updateUI, { passive: true });
    window.addEventListener('resize', updateUI);
    updateUI();

    // Keyboard navigation when focused
    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollByCards(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollByCards(-1);
      }
    });

    // Pointer drag-to-scroll (desktop convenience)
    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;

    slider.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      isDragging = true;
      startX = event.clientX;
      startScrollLeft = slider.scrollLeft;
    });

    window.addEventListener('pointermove', (event) => {
      if (!isDragging) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 4) {
        slider.scrollLeft = startScrollLeft - dx;
      }
    });

    window.addEventListener('pointerup', () => {
      isDragging = false;
    });

    // Touch/mobile subtle 3D swipe perspective on slider scroll
    if (!hasFinePointer && !prefersReducedMotion) {
      let swipeRaf = null;
      const updateSwipeTilt = () => {
        const sliderRect = slider.getBoundingClientRect();
        const sliderCenter = sliderRect.left + sliderRect.width / 2;
        cards.forEach((card) => {
          const inner = card.querySelector('.tilt-card__inner');
          if (!inner) return;
          const rect = card.getBoundingClientRect();
          const cardCenter = rect.left + rect.width / 2;
          const normalized = Math.max(-1, Math.min(1, (cardCenter - sliderCenter) / (sliderRect.width * 0.75)));
          const rotY = normalized * -4.5;
          const scale = 1 - Math.abs(normalized) * 0.03;
          inner.style.transform = `rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        });
      };
      slider.addEventListener('scroll', () => {
        if (swipeRaf) return;
        swipeRaf = window.requestAnimationFrame(() => {
          swipeRaf = null;
          updateSwipeTilt();
        });
      }, { passive: true });
      window.addEventListener('resize', updateSwipeTilt);
      updateSwipeTilt();
      return;
    }

    // 3D Tilt interaction per card (desktop fine pointer)
    if (prefersReducedMotion || !hasFinePointer) return;

    const maxTilt = 7.5;
    cards.forEach((card) => {
      const inner = card.querySelector('.tilt-card__inner');
      if (!inner) return;

      let rafId = null;

      card.addEventListener('pointerenter', () => {
        inner.classList.remove('is-resetting');
        card.classList.add('is-tilting');
      });

      card.addEventListener('pointermove', (event) => {
        if (isDragging) return;
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        const rotateY = (px - 0.5) * (maxTilt * 2);
        const rotateX = (0.5 - py) * (maxTilt * 2);

        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(() => {
          inner.style.transform =
            `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(8px)`;
          inner.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
          inner.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
        });
      });

      card.addEventListener('pointerleave', () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        card.classList.remove('is-tilting');
        inner.classList.add('is-resetting');
        inner.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Extended Menu Filter Tabs
     ------------------------------------------------------------------------ */
  function initMenuFilter() {
    const tabs = Array.from(document.querySelectorAll('.menu-tab'));
    const groups = Array.from(document.querySelectorAll('.menu-group'));
    if (!tabs.length || !groups.length) return;

    const applyFilter = (filter, activeTab) => {
      tabs.forEach((tab) => {
        const selected = tab === activeTab;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', String(selected));
      });

      if (activeTab && typeof activeTab.scrollIntoView === 'function') {
        activeTab.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }

      const visibleGroups = [];
      groups.forEach((group) => {
        const show = filter === 'all' || group.dataset.category === filter;
        group.hidden = !show;
        if (show) visibleGroups.push(group);
      });

      if (!prefersReducedMotion && hasGsap && visibleGroups.length) {
        const items = visibleGroups.flatMap((g) => Array.from(g.querySelectorAll('.menu-item')));
        window.gsap.fromTo(
          items,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.02,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (hasScrollTrigger) {
        window.setTimeout(() => {
          window.ScrollTrigger.refresh();
        }, 80);
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        applyFilter(tab.dataset.filter || 'all', tab);
      });

      tab.addEventListener('keydown', (event) => {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (nextIndex === null) return;

        event.preventDefault();
        const nextTab = tabs[nextIndex];
        nextTab.focus();
        applyFilter(nextTab.dataset.filter || 'all', nextTab);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Reservation Modal (<dialog>)
     ------------------------------------------------------------------------ */
  function initReservationModal() {
    const dialog = document.getElementById('reservation-modal');
    const closeBtn = document.getElementById('close-reservation');
    const form = document.getElementById('reservation-form');
    const feedback = document.getElementById('reservation-feedback');
    const dateInput = document.getElementById('res-date');

    if (!dialog || !form) return;

    // Default to tomorrow
    if (dateInput) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const iso = tomorrow.toISOString().split('T')[0];
      dateInput.value = iso;
      dateInput.min = new Date().toISOString().split('T')[0];
    }

    const openDialog = () => {
      if (feedback) {
        feedback.hidden = true;
        feedback.classList.remove('is-error');
        feedback.textContent = '';
      }
      if (lenisInstance) lenisInstance.stop();
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    };

    const closeDialog = () => {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      if (lenisInstance) lenisInstance.start();
    };

    document.querySelectorAll('[data-open-reservation]').forEach((trigger) => {
      trigger.addEventListener('click', openDialog);
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeDialog);
    }

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        closeDialog();
      }
    });

    dialog.addEventListener('close', () => {
      if (lenisInstance) lenisInstance.start();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        if (feedback) {
          feedback.hidden = false;
          feedback.classList.add('is-error');
          feedback.textContent = 'Te rugăm să completezi numele și data rezervării.';
        }
        return;
      }

      const name = form.elements.name.value.trim();
      const guests = form.elements.guests.value;
      const zone = form.elements.zone.value;
      const date = form.elements.date.value;
      const time = form.elements.time.value;

      if (feedback) {
        feedback.hidden = false;
        feedback.classList.remove('is-error');
        feedback.textContent =
          `Mulțumim, ${name}! Cererea pentru ${guests} pers. (${zone}) pe ${date} la ora ${time} a fost înregistrată. Te așteptăm cu cafea proaspătă.`;
      }

      form.reset();
      if (dateInput) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateInput.value = tomorrow.toISOString().split('T')[0];
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    initSmoothScroll();
    initHeader();
    initMagneticButtons();
    initHeroAndScrollAnimations();
    initTiltSlider();
    initMenuFilter();
    initReservationModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
