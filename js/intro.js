/* =========================================================
   Stage 1 — Opening film → logo → enter Mizoram through the O
   ---------------------------------------------------------
   1. The supplied animation (textile → M → logo) plays as-is.
      Recreating the textile morph natively would lose fidelity, so the
      original film is used for that part (as the brief allows).
   2. When it ends, a vector copy of the logo — extracted from the brandbook
      PDF — is laid exactly over the film's final frame and the film is hidden.
   3. Scrolling zooms the camera into the O's inner diamond, anchored at the
      O's own position; the landscape is revealed through it.
   ========================================================= */
(() => {
  'use strict';

  // Film geometry (measured from the final frame of intro.mp4, 1920×1080):
  // logo artwork bbox = x 272–1655, y 259–815 px → 6.587 px per logo unit.
  const FILM = { w: 1920, h: 1080 };
  const LOGO = { w: 212, h: 85, x: 265.4, y: 256.4, k: 6.587 }; // logo viewBox placed in film px
  // Inner diamond of the O, in logo units (from the PDF vectors)
  const O = { x: 186.1, y: 59.3, a: 10.8, b: 10.5 };

  const $ = (s) => document.querySelector(s);
  const stage = $('#portalStage');
  const video = $('#introVideo');
  const svg = $('#portalSvg');
  const oEls = document.querySelectorAll('.js-o');
  const holeFill = $('#holeFill');
  const landImg = $('#portalLandImg');
  const land = $('#portalLand');
  const arrival = $('#portalArrival');
  const controls = $('#introControls');
  const cue = $('#scrollCue');
  const header = $('#siteHeader');
  const soundBtn = $('#soundBtn');
  const skipBtn = $('#skipBtn');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  let geo = null;
  let progress = 0;
  let introDone = false;

  // ---------- Layout: size the film and compute the O's screen position ----------
  function layout() {
    const W = stage.clientWidth || window.innerWidth, H = stage.clientHeight || window.innerHeight;
    if (!W || !H) return;
    const cover = Math.max(W / FILM.w, H / FILM.h);
    const fitLogo = (0.86 * W) / (LOGO.w * LOGO.k);  // never crop the logo on narrow screens
    const s = Math.min(cover, fitLogo);
    const vw = FILM.w * s, vh = FILM.h * s;
    const vx = (W - vw) / 2, vy = (H - vh) / 2;
    Object.assign(video.style, { width: vw + 'px', height: vh + 'px', left: vx + 'px', top: vy + 'px' });

    const k0 = LOGO.k * s;                 // px per logo unit at rest
    const lx = vx + LOGO.x * s, ly = vy + LOGO.y * s;
    const cx = lx + O.x * k0, cy = ly + O.y * k0;

    // Scale at which the O's diamond (anchored at cx,cy) covers every viewport corner
    const need = [[0, 0], [W, 0], [0, H], [W, H]]
      .map(([x, y]) => Math.abs(x - cx) / O.a + Math.abs(y - cy) / O.b);
    const kEnd = Math.max(...need) * 1.06;

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    geo = { W, H, k0, kEnd, cx, cy };
    render(progress);
  }

  // ---------- Render the portal for a scroll progress 0–1 ----------
  function render(p) {
    if (!geo) return;
    const { k0, kEnd, cx, cy } = geo;

    const zt = smooth(clamp((p - 0.06) / 0.66));
    const k = k0 * Math.pow(kEnd / k0, zt);   // exponential = constant perceived zoom speed
    const t = `translate(${cx} ${cy}) scale(${k}) translate(${-O.x} ${-O.y})`;
    for (const el of oEls) el.setAttribute('transform', t);

    holeFill.style.opacity = 1 - smooth(clamp(p / 0.12));
    svg.style.visibility = zt >= 1 ? 'hidden' : 'visible';

    landImg.style.transform = `scale(${1.35 - 0.33 * smooth(clamp((p - 0.04) / 0.82))})`;

    const a = smooth(clamp((p - 0.78) / 0.16));
    arrival.style.opacity = a;
    arrival.style.transform = `translateY(${(1 - a) * 30}px)`;
    land.style.setProperty('--shade', a);

    cue.classList.toggle('is-visible', introDone && p < 0.02);
    header.classList.toggle('is-visible', p > 0.9);
  }

  // ---------- Smooth scroll + scroll-driven portal ----------
  let lenis = null;
  if (window.Lenis && !reduceMotion) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }
  gsap.registerPlugin(ScrollTrigger);

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  lenis && lenis.stop();

  layout();
  ScrollTrigger.create({
    trigger: '#portal',
    start: 'top top',
    end: () => '+=' + Math.round(window.innerHeight * 2.8),
    pin: true,
    scrub: true,
    onUpdate: (self) => { progress = self.progress; render(progress); },
  });

  // Header stays visible for the rest of the page once past the portal
  ScrollTrigger.create({
    trigger: '#map', start: 'top bottom',
    onEnter: () => header.classList.add('is-visible'),
  });

  // ---------- Opening film ----------
  function sampleBackground() {
    // Match the vector layer's cream to the film's actual rendered background
    try {
      const c = document.createElement('canvas');
      c.width = 32; c.height = 18;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, 32, 18);
      const d = ctx.getImageData(1, 1, 1, 1).data;
      if (d[3] > 0 && d[0] + d[1] + d[2] > 450) {
        document.documentElement.style.setProperty('--intro-cream', `rgb(${d[0]},${d[1]},${d[2]})`);
      }
    } catch (_) { /* keep CSS default */ }
  }

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    sampleBackground();
    // Vector logo is already in place underneath; hide the film on the next frame
    requestAnimationFrame(() => {
      video.classList.add('is-done');
      video.pause();
      controls.classList.add('is-hidden');
      document.body.classList.remove('is-intro');
      lenis && lenis.start();
      ScrollTrigger.refresh();
      render(progress);
    });
  }

  function skipToEnd() {
    if (introDone) return;
    if (!isFinite(video.duration) || video.readyState < 1) return finishIntro();
    video.pause();
    video.addEventListener('seeked', finishIntro, { once: true });
    video.currentTime = Math.max(0, video.duration - 0.02);
    setTimeout(finishIntro, 800); // safety
  }

  video.addEventListener('ended', finishIntro);
  video.addEventListener('error', finishIntro);
  skipBtn.addEventListener('click', skipToEnd);
  soundBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    soundBtn.setAttribute('aria-pressed', String(!video.muted));
    soundBtn.querySelector('.js-label').textContent = video.muted ? 'Sound off' : 'Sound on';
  });

  if (reduceMotion) {
    video.addEventListener('loadedmetadata', skipToEnd, { once: true });
    if (video.readyState >= 1) skipToEnd();
  } else {
    const start = () => video.play().catch(() => skipToEnd()); // autoplay refused → show the logo
    if (video.readyState >= 2) start(); else video.addEventListener('canplay', start, { once: true });
    setTimeout(() => { if (!introDone && video.paused && video.currentTime === 0) skipToEnd(); }, 6000);
  }

  // ---------- Resize & in-page links ----------
  let rz, lastW = 0, lastH = 0;
  const onResize = () => {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (W === lastW && H === lastH) return;
    lastW = W; lastH = H;
    layout();
    clearTimeout(rz);
    rz = setTimeout(() => ScrollTrigger.refresh(), 150);
  };
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(stage);
  window.addEventListener('resize', onResize);

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : document.querySelector(id);
      if (target === null || !introDone) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: id === '#top' ? 0 : -60, duration: 1.4 });
      else (id === '#top' ? window.scrollTo({ top: 0 }) : target.scrollIntoView());
    });
  });
})();
