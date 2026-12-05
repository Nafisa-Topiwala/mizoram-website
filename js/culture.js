/* =========================================================
   Stage 3 — Culture: scroll reveals, image drift, Cheraw rhythm
   Content is fully visible without JS; motion is skipped for
   prefers-reduced-motion.
   ========================================================= */
(() => {
  'use strict';
  const root = document.getElementById('culture');
  if (!root || !window.gsap || !window.ScrollTrigger) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cheraw bamboo: clap only while on screen
  const bamboo = root.querySelector('.cx-bamboo');
  if (bamboo && !reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => bamboo.classList.toggle('is-playing', e.isIntersecting)).observe(bamboo);
  }
  if (reduce) return;

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('is-ready');

  // Headline lines rise in
  gsap.fromTo(root.querySelectorAll('.cx-line > span'), { yPercent: 105 }, {
    yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: '.cx-open', start: 'top 70%', once: true },
  });

  // Generic reveal
  ScrollTrigger.batch(root.querySelectorAll('.reveal'), {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1, overwrite: true }),
  });

  // Gentle image drift inside their frames
  root.querySelectorAll('.cx-media img').forEach((img) => {
    gsap.fromTo(img, { scale: 1.12, yPercent: -4 }, {
      scale: 1.12, yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Images load lazily → recompute trigger positions once they settle
  let t;
  root.querySelectorAll('img').forEach((img) => img.addEventListener('load', () => {
    clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200);
  }, { once: true }));
})();
