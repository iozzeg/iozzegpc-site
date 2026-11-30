/* Исходная логика сайта (без изменений) */
    /**
     * Показ аккуратной 3:4 заглушки, если локальный файл .webp ещё не добавлен
     */
    function handleImgError(imgEl) {
      imgEl.style.display = 'none';
      imgEl.dataset.broken = 'true';
      const placeholder = imgEl.nextElementSibling;
      if (placeholder && placeholder.classList.contains('img-placeholder')) {
        placeholder.classList.add('visible');
      }
    }

    /**
     * Переключение тарифов по бюджету комплектующих:
     * - standard: до 200 000 ₽ (3 500 / 7 000 / 10 500 ₽)
     * - high: от 200 000 ₽ (5 000 / 9 500 / 14 000 ₽)
     */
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

    /**
     * Аккордеон FAQ
     */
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

    /**
     * Открытие фото в лайтбоксе (во весь экран без обрезки).
     * Для карточек витрины подпись собирается динамически из актуального заголовка и цены.
     */
    function openLightboxFromContainer(container, fallbackCaption) {
      const img = container.querySelector('img');
      if (!img || img.dataset.broken === 'true') return;

      let caption = fallbackCaption || '';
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
    }

    /**
     * Закрытие лайтбокса
     */
    function closeLightbox() {
      const lightbox = document.getElementById('lightbox');
      lightbox.classList.remove('open');
      document.body.style.overflow = '';
    }

    // Закрытие лайтбокса клавишей Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLightbox();
    });
