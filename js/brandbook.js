/* =========================================================
   Stage 4 — Brandbook flipbook
   The 44 pages are the supplied PDF rendered 1:1 to images
   (assets/book/pages/pNN.webp) — nothing is redrawn. StPageFlip
   handles the page curl, spreads, corner peel and drag.
   ========================================================= */
(() => {
  'use strict';
  const TOTAL = 44;
  const PAGE_W = 720, PAGE_H = 507.6; // PDF page size (pt)
  const src = (n) => `assets/book/pages/p${String(n).padStart(2, '0')}.webp`;

  const modal = document.getElementById('flip');
  const bookEl = document.getElementById('flipBook');
  const countEl = document.getElementById('flipCount');
  const prevBtn = document.getElementById('flipPrev');
  const nextBtn = document.getElementById('flipNext');
  const coverBtn = document.getElementById('flipCover');
  if (!modal || !bookEl) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let flip = null;
  let opener = null;
  let savedY = 0;

  // ---------- Build pages once (lazy: only when first opened) ----------
  function buildPages() {
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= TOTAL; n++) {
      const d = document.createElement('div');
      d.className = 'bpage';
      if (n === 1 || n === TOTAL) d.dataset.density = 'hard';  // stiff covers
      const img = new Image();
      img.src = src(n);
      img.alt = n === 1 ? 'Brand Guidelines — cover' : `Brandbook page ${n}`;
      img.decoding = 'async';
      if (n > 6) img.loading = 'lazy';
      d.appendChild(img);
      frag.appendChild(d);
    }
    bookEl.appendChild(frag);
  }

  function createFlip() {
    buildPages();
    flip = new St.PageFlip(bookEl, {
      width: PAGE_W, height: PAGE_H,
      size: 'stretch',
      minWidth: 240, maxWidth: 1400, minHeight: 169, maxHeight: 987,
      showCover: true,
      usePortrait: true,
      drawShadow: true,
      maxShadowOpacity: 0.55,
      flippingTime: reduce ? 1 : 900,
      showPageCorners: true,
      mobileScrollSupport: false,
      autoSize: true,
    });
    flip.loadFromHTML(bookEl.querySelectorAll('.bpage'));
    flip.on('flip', update);
    flip.on('changeOrientation', update);
    flip.on('init', () => { modal.classList.add('is-ready'); update(); });
    // 'init' fires synchronously in some builds — make sure we still reveal
    requestAnimationFrame(() => { modal.classList.add('is-ready'); update(); });
  }

  // ---------- Page indicator ----------
  function update() {
    if (!flip) return;
    const i = flip.getCurrentPageIndex();
    const portrait = flip.getOrientation() === 'portrait';
    let label;
    if (i === 0) label = `Cover · 1 / ${TOTAL}`;
    else if (i === TOTAL - 1) label = `Back cover · ${TOTAL} / ${TOTAL}`;
    else if (portrait) label = `${i + 1} / ${TOTAL}`;
    else {
      const left = i % 2 === 1 ? i : i - 1; // spreads: (1,2) (3,4) … with the cover alone
      label = `${left + 1}–${left + 2} / ${TOTAL}`;
    }
    countEl.textContent = label;
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i >= TOTAL - 1;
    coverBtn.disabled = i === 0;
  }

  // ---------- Open / close ----------
  function open(e) {
    opener = e && e.currentTarget;
    savedY = window.scrollY;
    if (window.__lenis) window.__lenis.stop();
    document.body.classList.add('book-open');
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    if (!flip) {
      if (window.St && St.PageFlip) createFlip();
      else window.addEventListener('load', () => !flip && createFlip(), { once: true });
    } else {
      flip.update && flip.update();
      update();
    }
    modal.querySelector('.flip__close').focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }

  function close() {
    modal.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    const done = () => {
      modal.hidden = true;
      document.body.classList.remove('book-open');
      window.scrollTo(0, savedY);                       // back exactly where the visitor was
      if (window.__lenis) { window.__lenis.scrollTo(savedY, { immediate: true }); window.__lenis.start(); }
      if (opener) opener.focus({ preventScroll: true });
    };
    reduce ? done() : setTimeout(done, 300);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' && flip) { e.preventDefault(); flip.flipNext(); }
    else if (e.key === 'ArrowLeft' && flip) { e.preventDefault(); flip.flipPrev(); }
    else if (e.key === 'Tab') {                         // keep focus inside the dialog
      const f = [...modal.querySelectorAll('button:not([disabled]), a[href]')].filter((el) => el.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  document.querySelectorAll('[data-open-book]').forEach((b) => b.addEventListener('click', open));
  modal.querySelectorAll('[data-close-book]').forEach((b) => b.addEventListener('click', close));
  prevBtn.addEventListener('click', () => flip && flip.flipPrev());
  nextBtn.addEventListener('click', () => flip && flip.flipNext());
  coverBtn.addEventListener('click', () => flip && (reduce ? flip.turnToPage(0) : flip.flip(0)));

  // Wheel/touch inside the modal must not reach Lenis / the page
  modal.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  modal.setAttribute('data-lenis-prevent', '');
})();
