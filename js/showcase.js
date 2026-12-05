/* =========================================================
   Stage 5 — Showcase: flip cards, lightbox, pinned campaign gallery
   ========================================================= */
(() => {
  'use strict';
  const root = document.getElementById('showcase');
  if (!root) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Flip cards (business card, ticket) ----------
  root.querySelectorAll('.flipcard').forEach((btn) => {
    const what = btn.classList.contains('flipcard--ticket') ? 'Festival ticket' : 'Business card';
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', `${what} — show the ${on ? 'front' : 'back'}`);
    });
  });

  // ---------- Lightbox ----------
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');
  let lastFocus = null;
  const openLb = (btn) => {
    const img = btn.querySelector('img');
    lastFocus = btn;
    lbImg.src = btn.dataset.full;
    lbImg.alt = img ? img.alt : '';
    lbCap.textContent = btn.dataset.cap || '';
    lb.hidden = false;
    document.body.classList.add('lb-open');
    window.__lenis && window.__lenis.stop();
    lb.querySelector('.lb__close').focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  };
  const closeLb = () => {
    lb.hidden = true;
    document.body.classList.remove('lb-open');
    window.__lenis && window.__lenis.start();
    document.removeEventListener('keydown', onKey);
    lastFocus && lastFocus.focus({ preventScroll: true });
  };
  const onKey = (e) => {
    if (e.key === 'Escape') closeLb();
    if (e.key === 'Tab') { e.preventDefault(); lb.querySelector('.lb__close').focus(); }
  };
  root.querySelectorAll('.sc-zoom').forEach((b) => b.addEventListener('click', () => openLb(b)));
  lb.querySelectorAll('[data-lb-close]').forEach((b) => b.addEventListener('click', closeLb));
  lb.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });

  // ---------- Campaign: pin and slide sideways on desktop ----------
  const wrap = document.getElementById('scCampaign');
  const pin = wrap.querySelector('.sc-campaign__pin');
  const track = document.getElementById('scTrack');
  const bar = document.getElementById('scProgress');

  // Panels slide in sideways, where native lazy-loading can fire late: load them as the section nears
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      track.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
      io.disconnect();
    }, { rootMargin: '1200px 0px' });
    io.observe(wrap);
  }

  if (!window.gsap || !window.ScrollTrigger || reduce) { wrap.classList.add('is-native'); return; }
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    wrap.classList.remove('is-native');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => { bar.style.transform = `scaleX(${self.progress})`; },
      },
    });
    // keyboard: focusing a panel scrolls the page to bring it into view
    track.querySelectorAll('.sc-zoom').forEach((b, i, all) => b.addEventListener('focus', () => {
      if (!b.matches(':focus-visible') || document.body.classList.contains('lb-open')) return; // keyboard only
      const st = tween.scrollTrigger;
      const y = st.start + (st.end - st.start) * (i / Math.max(1, all.length - 1));
      window.__lenis ? window.__lenis.scrollTo(y, { immediate: true }) : window.scrollTo(0, y);
    }));
    return () => { gsap.set(track, { clearProps: 'transform' }); };
  });
  mm.add('(max-width: 860px)', () => { wrap.classList.add('is-native'); });

  // refresh once images (lazy) have sizes
  let t;
  root.querySelectorAll('img').forEach((img) => img.addEventListener('load', () => {
    clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 250);
  }, { once: true }));
})();
