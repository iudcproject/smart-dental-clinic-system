/* ==========================================================================
   Landing Module 2: Forward-Only Smooth Scroll Video & 3D Card Tilt
   ========================================================================== */

(function () {
  window.ClinicLanding = window.ClinicLanding || {};

  function getTrueDocumentTop(el) {
    let top = 0;
    let cur = el;
    while (cur) {
      top += cur.offsetTop || 0;
      cur = cur.offsetParent;
    }
    return top;
  }

  function initCinematicScrollEffects() {
    const slides = Array.from(document.querySelectorAll('.cinematic-slide'));
    const dots = Array.from(document.querySelectorAll('.stage-dot'));
    const bgVideo = document.getElementById('dental-bg-video');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (slides.length < 4) return;

    // إزالة أي عنصر canvas متبقٍ من التعديلات السابقة ومنع تعارض التمرير
    document.getElementById('dental-bg-canvas')?.remove();
    document.documentElement.style.scrollBehavior = 'auto';

    let configuredDuration = Number(window.ClinicLanding?.clinicSettings?.bg_video_duration) || 10;
    let isVideoPrimed = false;
    let canAutoPlayVideo = true;
    let maxScrollProgress = 0;
    let smoothedProgress = 0;
    let scrubRafId = null;
    let activeNavScrollRaf = null;
    let lastFallbackSeekTime = 0;
    let slideOffsets = [];

    function primeVideoDecoder() {
      if (!bgVideo || isVideoPrimed) return;
      bgVideo.muted = true;
      bgVideo.playsInline = true;
      bgVideo.loop = false;
      bgVideo.pause();
      if (bgVideo.readyState === 0) {
        bgVideo.load();
      }
      isVideoPrimed = true;
    }

    function getEffectiveVideoDuration() {
      if (bgVideo && bgVideo.duration && !Number.isNaN(bgVideo.duration) && bgVideo.duration > 0) {
        return bgVideo.duration;
      }
      return configuredDuration > 0 ? configuredDuration : 10;
    }

    function recomputeSlideOffsets() {
      slideOffsets = slides.map((slide) => getTrueDocumentTop(slide));
    }

    if (bgVideo) {
      bgVideo.style.display = '';
      bgVideo.style.opacity = '';
      bgVideo.loop = false;
      bgVideo.muted = true;
      bgVideo.playsInline = true;
      bgVideo.pause();

      bgVideo.addEventListener('ended', () => {
        bgVideo.pause();
      });

      bgVideo.addEventListener('loadedmetadata', () => {
        primeVideoDecoder();
        recomputeSlideOffsets();
        updateScrollTargets();
      });
    }

    let lastFrameTime = performance.now();

    function stepScrollEffects(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const progressDiff = maxScrollProgress - smoothedProgress;
      const blend = 1 - Math.exp(-dt * 12);
      smoothedProgress += progressDiff * blend;

      const progressSettled = Math.abs(progressDiff) < 0.0003;
      if (progressSettled) {
        smoothedProgress = maxScrollProgress;
      }

      let videoStillAdvancing = false;

      if (bgVideo) {
        const parallaxY = (0.5 - smoothedProgress) * 36;
        const zoomScale = 1.12 - smoothedProgress * 0.03;
        bgVideo.style.transform = `scale(${zoomScale.toFixed(4)}) translate3d(0, ${parallaxY.toFixed(2)}px, 0)`;

        if (bgVideo.readyState >= 2) {
          const duration = getEffectiveVideoDuration();
          const safeEnd = Math.max(0.5, duration - 0.12);
          const targetTime = Math.min(Math.max(0, maxScrollProgress * safeEnd), safeEnd);
          const timeDiff = targetTime - bgVideo.currentTime;

          // تشغيل الفيديو للأمام فقط عند النزول، وتثبيته فوراً عند التوقف أو الصعود لأعلى
          if (timeDiff > 0.02 && bgVideo.currentTime < safeEnd) {
            videoStillAdvancing = true;

            if (timeDiff > 2.2 && !bgVideo.seeking) {
              try {
                bgVideo.currentTime = Math.max(0, targetTime - 0.35);
              } catch (_) {}
            } else if (canAutoPlayVideo) {
              const rate = Math.min(3.2, Math.max(0.55, timeDiff * 4.5));
              try {
                bgVideo.playbackRate = rate;
              } catch (_) {}
              if (bgVideo.paused) {
                bgVideo.muted = true;
                bgVideo.play().catch(() => {
                  canAutoPlayVideo = false;
                });
              }
            } else if (!bgVideo.seeking && now - lastFallbackSeekTime >= 50) {
              lastFallbackSeekTime = now;
              try {
                bgVideo.currentTime = Math.min(bgVideo.currentTime + Math.min(timeDiff, 0.25), safeEnd);
              } catch (_) {}
            }
          } else {
            if (!bgVideo.paused) {
              bgVideo.pause();
            }
          }
        }
      }

      if (!progressSettled || videoStillAdvancing) {
        scrubRafId = requestAnimationFrame(stepScrollEffects);
      } else {
        scrubRafId = null;
      }
    }

    function ensureScrubLoopRunning() {
      if (scrubRafId === null) {
        lastFrameTime = performance.now();
        scrubRafId = requestAnimationFrame(stepScrollEffects);
      }
    }

    function updateScrollTargets() {
      if (slideOffsets.length !== slides.length) {
        recomputeSlideOffsets();
      }

      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const currentProgress = Math.min(Math.max(0, scrollY / maxScroll), 1);

      // يتقدم الفيديو فقط عند النزول لأسفل متجاوزاً أبعد نقطة تم الوصول إليها
      if (currentProgress > maxScrollProgress) {
        maxScrollProgress = currentProgress;
        ensureScrubLoopRunning();
      }

      const triggerY = scrollY + window.innerHeight * 0.42;
      let activeStage = 0;
      for (let i = 0; i < slideOffsets.length; i++) {
        slides[i].style.transform = '';
        slides[i].style.opacity = '';
        if (triggerY >= slideOffsets[i]) {
          activeStage = i;
        }
      }

      dots.forEach((dot, idx) => dot.classList.toggle('active', idx === activeStage));
    }

    window.ClinicLanding.applyVideoDurationSetting = function (seconds) {
      const parsed = Number(seconds);
      if (!Number.isNaN(parsed) && parsed > 0) {
        configuredDuration = parsed;
        ensureScrubLoopRunning();
      }
    };

    function cancelProgrammaticScroll() {
      if (activeNavScrollRaf !== null) {
        cancelAnimationFrame(activeNavScrollRaf);
        activeNavScrollRaf = null;
      }
    }

    function smoothScrollToY(targetY, durationMs = 550) {
      cancelProgrammaticScroll();
      primeVideoDecoder();

      const startY = window.scrollY || window.pageYOffset || 0;
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const clampedTarget = Math.min(Math.max(0, targetY), maxY);
      const distance = clampedTarget - startY;

      if (prefersReducedMotion || Math.abs(distance) < 4) {
        window.scrollTo(0, clampedTarget);
        return;
      }

      const startTime = performance.now();
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

      function step(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeOutCubic(progress);
        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
          activeNavScrollRaf = requestAnimationFrame(step);
        } else {
          activeNavScrollRaf = null;
        }
      }

      activeNavScrollRaf = requestAnimationFrame(step);
    }

    window.goToCinematicStage = function (stageIndex) {
      recomputeSlideOffsets();
      const targetOffset = slideOffsets[stageIndex];
      if (targetOffset === undefined) return;

      if (stageIndex === 0) {
        smoothScrollToY(0, 550);
        return;
      }

      const headerHeight = document.querySelector('.site-header')?.offsetHeight || 70;
      smoothScrollToY(Math.max(0, targetOffset - headerHeight), 550);
    };

    window.addEventListener('scroll', () => {
      if (!isVideoPrimed) primeVideoDecoder();
      updateScrollTargets();
    }, { passive: true });

    window.addEventListener('pointerdown', () => {
      canAutoPlayVideo = true;
      primeVideoDecoder();
    }, { once: true, passive: true });

    window.addEventListener('wheel', cancelProgrammaticScroll, { passive: true });
    window.addEventListener('touchstart', cancelProgrammaticScroll, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        cancelProgrammaticScroll();
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      recomputeSlideOffsets();
      updateScrollTargets();
    }, { passive: true });

    window.addEventListener('load', () => {
      recomputeSlideOffsets();
      updateScrollTargets();
    }, { once: true });

    recomputeSlideOffsets();
    updateScrollTargets();

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        window.goToCinematicStage(Number(dot.dataset.targetStage || 0));
      });
    });

    const brandLink = document.querySelector('.brand-link');
    brandLink?.addEventListener('click', (e) => {
      if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
        e.preventDefault();
        window.goToCinematicStage(0);
      }
    });

    const anchorStageMap = {
      '#doctors': 0,
      '#services': 1,
      '#booking': 2,
      '#contact': 3
    };

    Object.entries(anchorStageMap).forEach(([selector, stageIdx]) => {
      document.querySelectorAll(`a[href="${selector}"]`).forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          window.goToCinematicStage(stageIdx);
        });
      });
    });

    const tiltSelector = '.service-card, .doctor-card, #visit-steps-card, #contact.card';
    let activeCard = null;

    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest(tiltSelector);
      if (activeCard && activeCard !== card) {
        activeCard.style.transition = 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease';
        activeCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
        activeCard = null;
      }
      if (!card) return;
      activeCard = card;
      card.style.transition = 'transform 0.08s ease-out, box-shadow 0.25s ease';
      const rect = card.getBoundingClientRect();
      const rotateX = ((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * -7;
      const rotateY = ((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 7;
      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.025, 1.025, 1.025)`;
    }, { passive: true });
  }

  window.ClinicLanding.initCinematicScrollEffects = initCinematicScrollEffects;
})();