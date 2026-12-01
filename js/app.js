/* ==================== НАСТРОЙКИ МИНИ-ГАЛЕРЕИ HERO ==================== */
const HERO_GALLERY_CONFIG = {
  shuffleOnLoad: true, // true — случайный порядок при каждой загрузке/обновлении сайта
  autoplayMs: 5000     // смена фото по таймеру в мс (0 — отключить автопереключение)
};

/**
 * Пул фотографий для верхнего блока (формат 3:4).
 * Загрузи фото в папку img/hero/ и раскомментируй нужные строки.
 * Поле full необязательно: если не указывать, в лайтбоксе откроется файл из src.
 */
const HERO_SLIDES = [
  { src: 'img/hero-sm.webp', full: 'img/hero.webp', caption: 'Пример готовой сборки — iozzeg_pc' },
  { src: 'img/hero/1.webp', caption: 'Крупный план сборки — iozzeg_pc' },
  { src: 'img/hero/2.webp', caption: 'Кабель-менеджмент и компоновка' },
  { src: 'img/hero/3.webp', caption: 'Проверка температур под нагрузкой' },
  { src: 'img/hero/4.webp', caption: 'Белый игровой сетап' },
  { src: 'img/hero/5.webp', caption: 'Дракон внутри вашего ПК' },
  { src: 'img/hero/6.webp', caption: 'Сборка на AM5 с СЖО' },
  { src: 'img/hero/7.webp', caption: 'ASUS ROG' },
  { src: 'img/hero/8.webp', caption: 'Рабочая станция — iozzeg_pc' },
  { src: 'img/hero/9.webp', caption: 'Зум х5 — iozzeg_pc' }
  // { src: 'img/hero/10.webp', caption: 'Рабочая станция — iozzeg_pc' }
];

let heroPool = [];
let heroIdx = 0;
let heroTimer = null;
let heroSwitchToken = 0;
let heroSwipeLockUntil = 0;
let heroHoverPaused = false;
let heroLightboxPaused = false;

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function stopHeroAutoplay() {
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
}

function startHeroAutoplay() {
  stopHeroAutoplay();
  if (
    !HERO_GALLERY_CONFIG.autoplayMs ||
    heroPool.length <= 1 ||
    heroHoverPaused ||
    heroLightboxPaused ||
    document.hidden ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  heroTimer = setInterval(() => {
    showHeroSlide(heroIdx + 1, false);
  }, HERO_GALLERY_CONFIG.autoplayMs);
}

function updateHeroMeta(slide) {
  const frame = document.getElementById('heroGallery');
  const titleEl = document.getElementById('heroBadgeTitle');
  if (frame) frame.dataset.caption = slide.caption || 'Пример готовой сборки — iozzeg_pc';
  if (titleEl) titleEl.textContent = slide.badge || 'Фото ваших ПК';
}

function renderHeroControls() {
  const frame = document.getElementById('heroGallery');
  const dotsWrap = document.getElementById('heroDots');
  if (!frame || !dotsWrap) return;

  const hasMultiple = heroPool.length > 1;
  frame.classList.toggle('has-gallery', hasMultiple);
  dotsWrap.innerHTML = '';

  if (!hasMultiple) return;

  heroPool.forEach((_, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hero-dot' + (i === heroIdx ? ' active' : '');
    btn.setAttribute('aria-label', 'Фото ' + (i + 1));
    btn.addEventListener('click', () => heroGalleryGoTo(i));
    dotsWrap.appendChild(btn);
  });
}

function updateHeroDots() {
  const dots = document.querySelectorAll('#heroDots .hero-dot');
  dots.forEach((dot, i) => dot.classList.toggle('active', i === heroIdx));
}

function preloadHeroNext() {
  if (heroPool.length <= 1) return;
  const nextSlide = heroPool[(heroIdx + 1) % heroPool.length];
  if (nextSlide && nextSlide.src) {
    const img = new Image();
    img.src = nextSlide.src;
  }
}

function showHeroSlide(targetIdx, instant) {
  const frame = document.getElementById('heroGallery');
  const mainImg = document.getElementById('heroGalleryImg');
  const nextImg = document.getElementById('heroGalleryNext');
  if (!frame || !mainImg || !heroPool.length) return;

  const idx = ((targetIdx % heroPool.length) + heroPool.length) % heroPool.length;
  const slide = heroPool[idx];
  const token = ++heroSwitchToken;

  const pre = new Image();
  pre.onload = function () {
    if (token !== heroSwitchToken) return;

    heroIdx = idx;
    updateHeroMeta(slide);
    updateHeroDots();
    preloadHeroNext();

    const applyToMain = () => {
      mainImg.style.display = '';
      delete mainImg.dataset.broken;
      mainImg.src = slide.src;
      mainImg.dataset.full = slide.full || slide.src;
      mainImg.alt = slide.caption || 'Готовая сборка ПК iozzeg_pc';
      const ph = frame.querySelector('.img-placeholder');
      if (ph) ph.classList.remove('visible');
    };

    if (instant || !nextImg || mainImg.getAttribute('src') === slide.src) {
      if (nextImg) nextImg.classList.remove('visible');
      applyToMain();
      return;
    }

    nextImg.classList.remove('visible');
    nextImg.src = slide.src;
    requestAnimationFrame(() => {
      if (token !== heroSwitchToken) return;
      requestAnimationFrame(() => {
        if (token !== heroSwitchToken) return;
        nextImg.classList.add('visible');
      });
    });

    setTimeout(() => {
      if (token !== heroSwitchToken) return;
      applyToMain();
      nextImg.classList.remove('visible');
    }, 460);
  };

  pre.onerror = function () {
    if (token !== heroSwitchToken) return;
    heroPool.splice(idx, 1);
    renderHeroControls();
    if (heroPool.length > 0) {
      showHeroSlide(idx % heroPool.length, instant);
    } else {
      stopHeroAutoplay();
    }
  };

  pre.src = slide.src;
}

function heroGalleryStep(dir) {
  if (heroPool.length <= 1) return;
  showHeroSlide(heroIdx + dir, false);
  startHeroAutoplay();
}

function heroGalleryGoTo(index) {
  if (heroPool.length <= 1 || index === heroIdx) return;
  showHeroSlide(index, false);
  startHeroAutoplay();
}

function initHeroGallery() {
  const frame = document.getElementById('heroGallery');
  if (!frame || !HERO_SLIDES.length) return;

  heroPool = HERO_GALLERY_CONFIG.shuffleOnLoad && HERO_SLIDES.length > 1
    ? shuffleArray(HERO_SLIDES)
    : HERO_SLIDES.slice();

  heroIdx = 0;
  renderHeroControls();
  showHeroSlide(0, true);
  startHeroAutoplay();

  // Пауза при наведении мыши
  frame.addEventListener('mouseenter', () => {
    heroHoverPaused = true;
    stopHeroAutoplay();
  });
  frame.addEventListener('mouseleave', () => {
    heroHoverPaused = false;
    startHeroAutoplay();
  });

  // Свайп влево/вправо на сенсорных экранах
  let startX = 0;
  let startY = 0;
  frame.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    stopHeroAutoplay();
  }, { passive: true });

  frame.addEventListener('touchend', (e) => {
    if (e.changedTouches.length !== 1 || heroPool.length <= 1) {
      startHeroAutoplay();
      return;
    }
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      heroSwipeLockUntil = Date.now() + 350;
      heroGalleryStep(dx < 0 ? 1 : -1);
    } else {
      startHeroAutoplay();
    }
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopHeroAutoplay();
    else startHeroAutoplay();
  });
}

document.addEventListener('DOMContentLoaded', initHeroGallery);

/* ==================== ЗАГЛУШКА ДЛЯ БИТЫХ ФОТО ==================== */
function handleImgError(imgEl) {
  imgEl.style.display = 'none';
  imgEl.dataset.broken = 'true';
  const placeholder = imgEl.nextElementSibling;
  if (placeholder && placeholder.classList.contains('img-placeholder')) {
    placeholder.classList.add('visible');
  }
}

/* ==================== ПЕРЕКЛЮЧЕНИЕ ТАРИФОВ ==================== */
function setBudgetTier(tier) {
  const btnStd = document.getElementById('btnBudgetStd');
  const btnHigh = document.getElementById('btnBudgetHigh');
  const noteBar = document.getElementById('pricingNoteBar');

  const p1 = document.getElementById('price1');
  const d1 = document.getElementById('delta1');
  const p2 = document.getElementById('price2');
  const d2 = document.getElementById('delta2');
  const p3 = document.getElementById('price3');
  const d3 = document.getElementById('delta3');

  const fields = [p1, d1, p2, d2, p3, d3];
  fields.forEach(el => el.style.opacity = '0');

  setTimeout(() => {
    if (tier === 'standard') {
      btnStd.className = 'toggle-btn active-cyan';
      btnHigh.className = 'toggle-btn';
      noteBar.innerHTML = 'Стандартный фиксированный тариф для систем с бюджетом комплектующих до 200 000 ₽.';

      p1.textContent = '3 500 ₽';
      d1.textContent = 'фикс. ставка';
      p2.textContent = '7 000 ₽';
      d2.textContent = '(+3 500 ₽ к сборке)';
      p3.textContent = '10 500 ₽';
      d3.textContent = '(+3 500 ₽ к базовой)';
    } else {
      btnStd.className = 'toggle-btn';
      btnHigh.className = 'toggle-btn active-magenta';
      noteBar.innerHTML = '<strong>Сложные и дорогие проекты (от 200 000 ₽):</strong> учтена надбавка за сложное железо, СВО, повышенную ответственность и доп. тестирование.';

      p1.textContent = '5 000 ₽';
      d1.textContent = '(+1 500 ₽ сложность)';
      p2.textContent = '9 500 ₽';
      d2.textContent = '(+2 500 ₽ сложность)';
      p3.textContent = '14 000 ₽';
      d3.textContent = '(+3 500 ₽ сложность)';
    }

    fields.forEach(el => el.style.opacity = '1');
  }, 120);
}

/* ==================== АККОРДЕОН FAQ ==================== */
function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  const icon = btn.querySelector('.faq-icon');
  const isOpen = item.classList.contains('open');

  if (isOpen) {
    item.classList.remove('open');
    icon.textContent = '+';
  } else {
    item.classList.add('open');
    icon.textContent = '−';
  }
}

/* ==================== ЛАЙТБОКС ==================== */
function openLightboxFromContainer(container, fallbackCaption) {
  if (container.id === 'heroGallery' && Date.now() < heroSwipeLockUntil) return;

  const img = container.querySelector('img');
  if (!img || img.dataset.broken === 'true') return;

  let caption = container.dataset.caption || fallbackCaption || '';
  const card = container.closest('.build-card');
  if (card) {
    const titleEl = card.querySelector('.build-title');
    const priceEl = card.querySelector('.build-price');
    if (titleEl && priceEl) {
      caption = titleEl.textContent.trim() + ' (' + priceEl.textContent.trim() + ')';
    } else if (titleEl) {
      caption = titleEl.textContent.trim();
    }
  }

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbCaption = document.getElementById('lightboxCaption');

  lbImg.src = img.dataset.full || img.src;
  lbImg.alt = caption;
  lbCaption.textContent = caption;
  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';

  heroLightboxPaused = true;
  stopHeroAutoplay();
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  lightbox.classList.remove('open');
  document.body.style.overflow = '';

  heroLightboxPaused = false;
  startHeroAutoplay();
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeLightbox();
});