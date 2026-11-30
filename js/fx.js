/**
 * FX (лёгкая версия, рассчитана на слабые Android-телефоны).
 *
 * Принципы:
 *  1. Никакой физики и пересчёта стилей в каждом кадре скролла.
 *  2. Анимируются только opacity и transform (работают на GPU, без перерисовки).
 *  3. Фон «перетекает» между блоками ОДНОЙ CSS-анимацией при смене раздела,
 *     а не следует за пальцем покадрово.
 *  4. Появление блоков — IntersectionObserver + CSS-transition; после показа
 *     класс анимации снимается, и элемент становится обычным (без слоёв в памяти).
 *  5. На скролле остаётся только индикатор прогресса (1 transform за кадр).
 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Блоки страницы ---------- */
  const sections = $$('.hero, .section, .footer');
  const N = sections.length;

  /* Ключевые кадры фона: [x, y, прозрачность] света и позиция кольца (доли экрана) */
  const KEYS = [
    { c: [.80, .26, .30], m: [.08, .92, .16], r: [.78, .30, 1.00] },  // hero
    { c: [.10, .38, .22], m: [.94, .72, .24], r: [.14, .62, 1.25] },  // builds
    { c: [.52, .16, .20], m: [.90, .56, .30], r: [.50, .80, 0.85] },  // pricing
    { c: [.92, .50, .26], m: [.06, .26, .18], r: [.90, .20, 1.40] },  // approach
    { c: [.16, .74, .24], m: [.84, .22, .22], r: [.20, .30, 0.95] },  // process
    { c: [.66, .62, .20], m: [.18, .18, .22], r: [.70, .70, 1.15] },  // faq
    { c: [.30, .46, .28], m: [.82, .74, .28], r: [.50, .50, 1.50] }   // footer
  ];
  while (KEYS.length < N) KEYS.push(KEYS[KEYS.length - 1]);

  const glowC = $('.g-cyan');
  const glowM = $('.g-magenta');
  const ring = $('.stage-ring');
  const header = $('.header');
  const progress = $('.progress');
  const rail = $('.rail');
  const navLinks = $$('.nav a');

  /* ---------- Боковая рейка (только на широких экранах) ---------- */
  const labels = ['Начало', 'Сборки', 'Цены', 'Подход', 'Этапы', 'FAQ', 'Контакты'];
  const railBtns = sections.map((sec, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', labels[i] || ('Раздел ' + (i + 1)));
    b.title = labels[i] || '';
    b.addEventListener('click', () => window.scrollTo({ top: sec.offsetTop, behavior: reduce ? 'auto' : 'smooth' }));
    rail.appendChild(b);
    return b;
  });

  /* ---------- Фон: смена кадра при переходе между блоками ---------- */
  let vw = innerWidth, vh = innerHeight;
  let activeIdx = -1;

  function paintStage(idx) {
    const K = KEYS[clamp(idx, 0, KEYS.length - 1)];
    const sz = Math.max(vw, vh) * 0.9;
    const pos = (a, size) =>
      `translate3d(${(a[0] * vw - size / 2).toFixed(0)}px,${(a[1] * vh - size / 2).toFixed(0)}px,0)`;
    glowC.style.transform = pos(K.c, sz);
    glowC.style.opacity = clamp(K.c[2], 0, 0.5).toFixed(2);
    glowM.style.transform = pos(K.m, sz);
    glowM.style.opacity = clamp(K.m[2], 0, 0.5).toFixed(2);
    const rs = Math.max(vw, vh) * 0.62;
    ring.style.transform =
      `translate3d(${(K.r[0] * vw - rs / 2).toFixed(0)}px,${(K.r[1] * vh - rs / 2).toFixed(0)}px,0) scale(${K.r[2].toFixed(2)})`;
  }

  function setActive(idx) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    paintStage(idx);
    railBtns.forEach((b, k) => b.classList.toggle('on', k === idx));
    const id = sections[idx].id;
    navLinks.forEach(a => a.classList.toggle('active', !!id && a.getAttribute('href') === '#' + id));
  }

  /* Активный блок — тот, что пересекает середину экрана. Работает без scroll-обработчика. */
  if ('IntersectionObserver' in window) {
    const sio = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) setActive(sections.indexOf(en.target)); });
    }, { rootMargin: '-50% 0px -50% 0px' });
    sections.forEach(s => sio.observe(s));
  }
  setActive(0);

  addEventListener('resize', () => {
    vw = innerWidth; vh = innerHeight;
    const i = activeIdx; activeIdx = -1; setActive(i < 0 ? 0 : i);
    measure();
  }, { passive: true });

  /* ---------- Прогресс и шапка: один лёгкий rAF-обработчик ---------- */
  let maxScroll = 0, ticking = false, scrolled = false, lastScale = -1;
  function measure() { maxScroll = Math.max(0, document.documentElement.scrollHeight - vh); }
  function onScroll() {
    ticking = false;
    const y = scrollY;
    const s = maxScroll > 0 ? clamp(y / maxScroll, 0, 1) : 0;
    const q = Math.round(s * 1000) / 1000;
    if (q !== lastScale) { lastScale = q; progress.style.transform = `scaleX(${q})`; }
    const now = y > 12;
    if (now !== scrolled) { scrolled = now; header.classList.toggle('scrolled', now); }
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener('load', () => { measure(); onScroll(); });
  document.addEventListener('click', () => setTimeout(measure, 700)); // FAQ меняет высоту страницы
  measure(); onScroll();

  /* ---------- Подсветка карточек за курсором (только мышь) ---------- */
  if (canHover) {
    $$('.build-card, .price-card, .feature-card, .step-card').forEach(card => {
      card.classList.add('fx-spot');
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- Появление элементов ---------- */
  const groups = [
    '.hero-badge', '.hero-title', '.hero-desc', '.hero-actions', '.hero-stats', '.hero-media-col',
    '.section-head-row', '.section-kicker + .section-title', '.section-sub', '.builds-more',
    '.budget-toggle-wrap', '.pricing-note-bar', '.pricing-footnote',
    '.build-card', '.price-card', '.feature-card', '.step-card', '.faq-item', '.footer-box', '.footer-bottom'
  ];
  const revealEls = [];
  groups.forEach(sel => $$(sel).forEach(el => { if (!revealEls.includes(el)) revealEls.push(el); }));
  $$('.section-kicker').forEach(el => {
    if (!el.closest('.footer-box') && !revealEls.includes(el)) revealEls.push(el);
  });

  if (reduce || !('IntersectionObserver' in window)) return;

  /* Каскад: небольшая задержка внутри ряда; на телефоне — короче, чтобы не раздражать */
  const narrow = matchMedia('(max-width: 760px)').matches;
  const step = narrow ? 0.05 : 0.08;
  const heroEls = revealEls.filter(x => x.closest('.hero'));
  revealEls.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => revealEls.includes(c));
    let i = sibs.indexOf(el);
    if (el.closest('.hero')) i = heroEls.indexOf(el);
    const cols = el.matches('.build-card') ? 4 : 3;
    const d = el.closest('.hero') ? Math.min(i, 5) * step : (narrow ? 0 : (i % cols) * step);
    el.classList.add('fx-in');
    el.style.setProperty('--d', d.toFixed(2) + 's');
  });

  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      io.unobserve(el);
      el.classList.add('in');
      /* После показа убираем служебные классы — элемент снова обычный, слой не держится в памяти */
      const d = parseFloat(el.style.getPropertyValue('--d')) || 0;
      setTimeout(() => {
        el.classList.remove('fx-in', 'in');
        el.style.removeProperty('--d');
      }, (d + 0.8) * 1000 + 100);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
  revealEls.forEach(el => io.observe(el));

  /* Страховка: у самого низа страницы показываем всё, что ещё скрыто */
  addEventListener('scroll', () => {
    if (maxScroll - scrollY < 8) {
      revealEls.forEach(el => { if (el.classList.contains('fx-in') && !el.classList.contains('in')) el.classList.add('in'); });
    }
  }, { passive: true });
})();
