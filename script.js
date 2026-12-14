(() => {
  const prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));

  const showElement = (el) => {
    if (el.classList.contains('is-visible')) return;
    const delay = Number(el.dataset.delay || 0);
    el.style.transitionDelay = !prefersReduced && delay > 0 ? `${delay}ms` : '0ms';
    el.classList.add('is-visible');
  };

  const resetElement = (el) => {
    if (!el.classList.contains('is-visible')) return;
    el.style.transition = 'none';
    el.style.transitionDelay = '0ms';
    el.classList.remove('is-visible');
    void el.offsetHeight;
    el.style.transition = '';
  };

  if (prefersReduced) {
    revealEls.forEach(showElement);
    return;
  }

  const heroWrap = document.querySelector('.t1-hero-parallax');
  const page1 = document.getElementById('trang-1');
  const page3 = document.getElementById('trang-3');
  const curveEl = document.querySelector('.t3-timeline-curve');

  let ticking = false;

  const updateOnScroll = () => {
    ticking = false;
    const vh = window.innerHeight || 800;
    const scrollY = window.scrollY;
    const atTop = scrollY < 16;
    const atBottom = scrollY + vh >= document.documentElement.scrollHeight - 48;

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const isPage1 = Boolean(el.closest('#trang-1'));

      // Reset off-screen elements (or Trang 2 peeking at bottom when back at top)
      if (
        rect.top >= vh + 10 ||
        rect.bottom <= -10 ||
        (!isPage1 && atTop && rect.top > vh * 0.8)
      ) {
        resetElement(el);
        return;
      }

      if (isPage1) {
        if (rect.bottom > vh * 0.1 && rect.top < vh * 0.9) {
          showElement(el);
        }
        return;
      }

      if (atBottom || (rect.top < vh * 0.88 && rect.bottom > vh * 0.08)) {
        showElement(el);
      }
    });

    if (heroWrap && page1) {
      const rect1 = page1.getBoundingClientRect();
      // Keep parallax strictly within [0, +16px] so top/bottom bleed never gaps
      const scrolled = Math.max(0, -rect1.top);
      const shift = Math.min(16, scrolled * 0.04);
      heroWrap.style.setProperty('--hero-parallax', `${shift.toFixed(2)}px`);
    }

    if (curveEl && page3) {
      const curveRect = curveEl.getBoundingClientRect();
      if (curveRect.top >= vh + 10) {
        curveEl.style.transition = 'none';
        curveEl.style.setProperty('--curve-hide', '100%');
        void curveEl.offsetHeight;
        curveEl.style.transition = '';
      } else if (atBottom) {
        curveEl.style.setProperty('--curve-hide', '0%');
      } else {
        const startY = vh * 0.8;
        const totalTravel = Math.max(1, curveRect.height * 0.95);
        const progress = Math.min(
          1,
          Math.max(0, (startY - curveRect.top) / totalTravel)
        );
        const hidePct = (1 - progress) * 100;
        curveEl.style.setProperty('--curve-hide', `${hidePct.toFixed(1)}%`);
      }
    }
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateOnScroll);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // Double rAF lets the browser paint the initial hidden state before Trang 1 animates in
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      updateOnScroll();
    });
  });
})();

(() => {
  const audio = document.getElementById('bg-music');
  const toggleBtn = document.getElementById('music-toggle');
  if (!audio || !toggleBtn) return;

  audio.volume = 0.75;
  let userPaused = false;

  const syncMusicUI = () => {
    const isPlaying = !audio.paused && !audio.ended;
    toggleBtn.classList.toggle('is-playing', isPlaying);
    toggleBtn.setAttribute('aria-pressed', String(isPlaying));
    toggleBtn.setAttribute('aria-label', isPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền');
  };

  audio.addEventListener('play', syncMusicUI);
  audio.addEventListener('pause', syncMusicUI);
  syncMusicUI();

  const unlockEvents = ['pointerdown', 'touchstart', 'keydown'];

  const removeUnlockListeners = () => {
    unlockEvents.forEach((evt) => {
      document.removeEventListener(evt, handleFirstInteraction, true);
    });
  };

  function handleFirstInteraction(event) {
    if (toggleBtn.contains(event.target)) return;
    removeUnlockListeners();
    if (!userPaused && audio.paused) {
      audio.play().catch(() => {});
    }
  }

  const tryPlay = () => {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        unlockEvents.forEach((evt) => {
          document.addEventListener(evt, handleFirstInteraction, {
            capture: true,
            passive: true,
          });
        });
      });
    }
  };

  toggleBtn.addEventListener('click', () => {
    removeUnlockListeners();
    if (audio.paused) {
      userPaused = false;
      audio.play().catch(() => {});
    } else {
      userPaused = true;
      audio.pause();
    }
  });

  tryPlay();
})();
