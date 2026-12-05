/* =========================================================
   Stage 6 — Closing: the camera pulls back out of the O
   Mirrors the opening: the hills fill the screen, then the cream
   field closes in until only the logo remains, with the landscape
   still visible inside its O. Logo paths are reused from the opening
   (same brandbook vectors), so the logo is never redrawn.
   ========================================================= */
(() => {
  'use strict';
  const section = document.getElementById('closing');
  if (!section) return;
  const stage = document.getElementById('closingStage');
  const svg = document.getElementById('closingSvg');
  const logoG = document.getElementById('closingLogo');
  const intro = document.getElementById('closingIntro');
  const final = document.getElementById('closingFinal');
  const img = document.getElementById('closingImg');

  // Back to top (works with or without smooth scrolling)
  const toTop = document.getElementById('toTop');
  toTop && toTop.addEventListener('click', () => {
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    const top = document.getElementById('top'); if (top) { top.setAttribute('tabindex', '-1'); top.focus({ preventScroll: true }); }
  });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = document.getElementById('logoG');
  if (!src || !window.gsap || !window.ScrollTrigger || reduce) { section.classList.add('is-static'); return; }
  logoG.innerHTML = src.innerHTML;
  logoG.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));

  const LOGO = { w: 212, h: 85 };
  const O = { x: 186.1, y: 59.3, a: 10.8, b: 10.5 };
  const oEls = section.querySelectorAll('.js-o2');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  let geo = null, prog = 0;

  function layout() {
    const W = stage.clientWidth || innerWidth, H = stage.clientHeight || innerHeight;
    if (!W || !H) return;
    const lw = Math.min(W * 0.78, 880, H * 1.05);        // final logo width
    const k0 = lw / LOGO.w;
    const lx = (W - lw) / 2;
    // lock-up block: logo + tagline + line + buttons, centred vertically
    const blockH = LOGO.h * k0 + 250;
    const ly = Math.max(70, (H - blockH) / 2 + 10);
    const cx = lx + O.x * k0, cy = ly + O.y * k0;
    const need = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.abs(x - cx) / O.a + Math.abs(y - cy) / O.b);
    const kEnd = Math.max(...need) * 1.06;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    final.style.top = (ly + LOGO.h * k0 + Math.min(36, H * 0.04)) + 'px';
    geo = { k0, kEnd, cx, cy };
    render(prog);
  }

  function render(p) {
    if (!geo) return;
    const { k0, kEnd, cx, cy } = geo;
    const zt = smooth(clamp((p - 0.22) / 0.58));          // 0 → wide open, 1 → logo at rest
    const k = kEnd * Math.pow(k0 / kEnd, zt);
    const t = `translate(${cx} ${cy}) scale(${k}) translate(${-O.x} ${-O.y})`;
    oEls.forEach((el) => el.setAttribute('transform', t));
    svg.style.visibility = zt <= 0 ? 'hidden' : 'visible';
    const a = 1 - smooth(clamp(p / 0.2));
    intro.style.opacity = a;
    intro.style.transform = `translateY(${(1 - a) * -30}px)`;
    img.style.transform = `scale(${1.02 + 0.25 * smooth(clamp(p / 0.85))})`;
    const f = smooth(clamp((p - 0.8) / 0.15));
    final.style.opacity = f;
    final.style.transform = `translateY(${(1 - f) * 24}px)`;
    final.classList.toggle('is-on', f > 0.02);
  }

  gsap.registerPlugin(ScrollTrigger);
  layout();
  ScrollTrigger.create({
    trigger: section, start: 'top top', end: () => '+=' + Math.round(innerHeight * 2.2),
    pin: true, scrub: true, invalidateOnRefresh: true,
    onRefresh: layout,
    onUpdate: (self) => { prog = self.progress; render(prog); },
  });
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 120); });
  img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
})();
