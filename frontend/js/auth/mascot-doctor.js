const MOON_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const SUN_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

function initLoginShell() {
  const isDark = localStorage.getItem('theme') === 'dark';
  if (isDark) {
    document.documentElement.classList.add('dark-mode');
  }
  const tBtn = document.getElementById('theme-toggle-btn');
  if (tBtn) tBtn.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;

  const savedLang = localStorage.getItem('app_lang') || 'ar';
  document.documentElement.lang = savedLang;
  document.documentElement.dir = savedLang === 'ar' ? 'rtl' : 'ltr';
  const lBtn = document.getElementById('lang-toggle-btn');
  if (lBtn) lBtn.textContent = savedLang === 'ar' ? 'EN' : 'عربي';
}

window.toggleLoginTheme = function () {
  const isDark = document.documentElement.classList.toggle('dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
};

window.toggleLoginLang = function () {
  const current = document.documentElement.lang || 'ar';
  const next = current === 'ar' ? 'en' : 'ar';
  localStorage.setItem('app_lang', next);
  location.reload();
};

function initLittleDoctorMascot() {
  const stage = document.getElementById('little-doctor-stage');
  const wholeBody = document.getElementById('doc-whole-body');
  const seatShadow = document.getElementById('seat-shadow');
  const pulseWave = document.getElementById('mascot-pulse-wave');
  const sparkles = document.getElementById('mascot-sparkles');
  const torso = document.getElementById('doc-torso');
  const stethoscope = document.getElementById('doc-stethoscope');
  const headRig = document.getElementById('doc-head-rig');
  const headBack = document.getElementById('doc-head-back');
  const hairLayer = document.getElementById('doc-hair-layer');
  const faceFront = document.getElementById('doc-face-front');
  const brows = document.getElementById('doc-brows');
  const browLeft = document.getElementById('brow-left');
  const browRight = document.getElementById('brow-right');
  const pupilLeft = document.getElementById('pupil-left');
  const pupilRight = document.getElementById('pupil-right');
  const eyelidLeft = document.getElementById('eyelid-left');
  const eyelidRight = document.getElementById('eyelid-right');
  const armLeft = document.getElementById('doc-arm-left');
  const armRight = document.getElementById('doc-arm-right');
  const mouth = document.getElementById('doc-mouth');
  const angerMark = document.getElementById('mascot-anger-mark');
  const docTear = document.getElementById('doc-tear');
  const cheekLeft = document.getElementById('cheek-left');
  const cheekRight = document.getElementById('cheek-right');
  const welcomeRibbon = document.getElementById('mascot-welcome-ribbon');

  if (!stage || !headRig) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let isReady = true;
  let isCoveringEyes = false;
  let isPeeking = false;
  let clickCount = 0;
  let moodResetTimer = null;
  let idleSadTimer = null;
  let currentRibbonKey = 'welcome';
  let currentRibbonTone = 'normal';

  function getCurrentLang() {
    const lang = document.documentElement.lang || localStorage.getItem('app_lang') || 'ar';
    return lang === 'en' ? 'en' : 'ar';
  }

  function getMascotClinicName() {
    const cached = localStorage.getItem('clinic_name') || localStorage.getItem('clinicName');
    const brandText = document.getElementById('login-brand-clinic-name')?.textContent?.trim();
    return (cached && cached.trim()) || brandText || 'عيادة الابتسامة الذكية';
  }

  function getMascotPhrases(clinicName) {
    return {
      ar: {
        welcome: `أهلاً بك في ${clinicName}`,
        register: `يسعدنا انضمامك إلى ${clinicName}! أنشئ حسابك الآن`,
        shy: 'أخجلتني! خصوصية كلمة مرورك بأمان تام',
        annoyed: 'مهلاً! لا تضغط كثيراً من فضلك',
        angry: 'توقف عن النقر لو سمحت! لدي مرضى في الانتظار',
        sad: 'حزين لأن هناك خطأ في البيانات المدخلة',
        idle: 'هل تحتاج مساعدة في تسجيل الدخول؟',
        success: `تم التحقق بنجاح! أهلاً بك في ${clinicName}`,
        curious: 'أتابع معك إدخال بياناتك خطوة بخطوة'
      },
      en: {
        welcome: `Welcome to ${clinicName}`,
        register: `Glad to join ${clinicName}! Create your account now`,
        shy: 'You made me blush! Your password is safe with me',
        annoyed: 'Hey! Please stop poking me',
        angry: 'Stop clicking please! I have patients waiting',
        sad: 'Sad to see an input error, please check the fields',
        idle: 'Need any help signing in?',
        success: `Verified successfully! Welcome to ${clinicName}`,
        curious: 'Following along as you type your details'
      }
    };
  }

  function setRibbonByKey(key, tone = 'normal') {
    currentRibbonKey = key;
    currentRibbonTone = tone;
    if (!welcomeRibbon) return;
    const lang = getCurrentLang();
    const phrases = getMascotPhrases(getMascotClinicName());
    welcomeRibbon.textContent = (phrases[lang] && phrases[lang][key]) || phrases.ar[key] || '';
    welcomeRibbon.style.color =
      tone === 'angry' ? '#ef4444' :
      tone === 'sad' ? '#0284c7' :
      tone === 'shy' ? '#e11d48' : '';
    welcomeRibbon.style.borderColor =
      tone === 'angry' ? 'rgba(239, 68, 68, 0.45)' :
      tone === 'sad' ? 'rgba(56, 189, 248, 0.45)' :
      tone === 'shy' ? 'rgba(244, 63, 94, 0.45)' : '';
  }

  window.refreshMascotClinicName = function () {
    setRibbonByKey(currentRibbonKey, currentRibbonTone);
  };

  function setBlushIntensity(level = 0.55) {
    if (cheekLeft) cheekLeft.style.opacity = String(level);
    if (cheekRight) cheekRight.style.opacity = String(level);
  }

  function resetExpressionToCalm() {
    stage.classList.remove('is-angry', 'is-sad', 'is-shy');
    if (angerMark) angerMark.setAttribute('opacity', '0');
    if (docTear) docTear.setAttribute('opacity', '0');
    if (browLeft) browLeft.setAttribute('d', 'M75 34 Q81 31 87 34');
    if (browRight) browRight.setAttribute('d', 'M103 34 Q109 31 115 34');
    if (brows) brows.style.transform = 'translateY(0px)';
    setBlushIntensity(0.55);

    if (!isCoveringEyes) {
      if (mouth) mouth.setAttribute('d', 'M87.5 55.5 Q95 62 102.5 55.5');
      if (armLeft) armLeft.style.transform = 'translate(0px, 0px) rotate(0deg)';
      if (armRight) armRight.style.transform = 'translate(0px, 0px) rotate(0deg)';
    }
    const isRegTab = document.getElementById('tab-register')?.getAttribute('aria-selected') === 'true';
    setRibbonByKey(isRegTab ? 'register' : 'welcome', 'normal');
  }

  function scheduleIdleSad() {
    clearTimeout(idleSadTimer);
    idleSadTimer = setTimeout(() => {
      if (!isCoveringEyes && !stage.classList.contains('is-angry')) {
        reactSad('idle');
      }
    }, 22000);
  }

  function triggerPulseWave() {
    if (!pulseWave || prefersReducedMotion) return;
    pulseWave.classList.remove('is-rippling');
    void pulseWave.offsetWidth;
    pulseWave.classList.add('is-rippling');
  }

  function flashSparkles(durationMs = 1100) {
    if (!sparkles || prefersReducedMotion) return;
    sparkles.animate(
      [
        { opacity: 0, transform: 'scale(0.85) translateY(4px)' },
        { opacity: 1, transform: 'scale(1.05) translateY(-2px)' },
        { opacity: 0, transform: 'scale(0.95) translateY(-8px)' }
      ],
      { duration: durationMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }

  // جلب اسم العيادة الحقيقي من الإعدادات فوراً وتحديث الفقاعة
  setRibbonByKey('welcome', 'normal');
  fetch('/api/settings')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      const freshName = data?.clinic_name?.trim();
      if (freshName) {
        localStorage.setItem('clinic_name', freshName);
        const brandEl = document.getElementById('login-brand-clinic-name');
        if (brandEl) brandEl.textContent = freshName;
        setRibbonByKey(currentRibbonKey, currentRibbonTone);
      }
    })
    .catch(() => {});

  // 1. دخول ناعم من خلف حافة البطاقة مع استقرار مرن
  if (wholeBody) {
    if (prefersReducedMotion) {
      wholeBody.classList.add('doc-body-seated');
      if (seatShadow) seatShadow.style.opacity = '1';
    } else {
      wholeBody.animate(
        [
          { opacity: 0, transform: 'translateY(34px) scale(0.88)' },
          { opacity: 1, transform: 'translateY(-10px) scale(1.03)' },
          { opacity: 1, transform: 'translateY(2px) scale(0.98)' },
          { opacity: 1, transform: 'translateY(0px) scale(1)' }
        ],
        { duration: 760, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      ).onfinish = () => {
        wholeBody.classList.add('doc-body-seated');
        if (seatShadow) {
          seatShadow.style.transition = 'opacity 0.45s ease';
          seatShadow.style.opacity = '1';
        }
        triggerPulseWave();
        waveHello();
        scheduleIdleSad();
      };
    }
  }

  function waveHello() {
    if (isCoveringEyes) return;
    resetExpressionToCalm();
    if (mouth) mouth.setAttribute('d', 'M86 55 Q95 64 104 55');
    if (brows) brows.style.transform = 'translateY(-2px)';
    flashSparkles(950);

    if (armRight) armRight.style.transform = 'translate(5px, -34px) rotate(-128deg)';
    setTimeout(() => {
      if (!isCoveringEyes && armRight) armRight.style.transform = 'translate(5px, -34px) rotate(-96deg)';
    }, 210);
    setTimeout(() => {
      if (!isCoveringEyes && armRight) armRight.style.transform = 'translate(5px, -34px) rotate(-132deg)';
    }, 420);
    setTimeout(() => {
      if (!isCoveringEyes) {
        if (armRight) armRight.style.transform = 'translate(0px, 0px) rotate(0deg)';
        if (mouth) mouth.setAttribute('d', 'M87.5 55.5 Q95 62 102.5 55.5');
        if (brows) brows.style.transform = 'translateY(0px)';
      }
    }, 700);
  }

  function coverEyes(peek = false) {
    isCoveringEyes = true;
    isPeeking = peek;
    clearTimeout(moodResetTimer);
    stage.classList.remove('is-angry', 'is-sad');
    stage.classList.add('is-shy');
    if (angerMark) angerMark.setAttribute('opacity', '0');
    if (docTear) docTear.setAttribute('opacity', '0');
    setBlushIntensity(1);
    if (brows) brows.style.transform = 'translateY(-2px)';
    setRibbonByKey('shy', 'shy');

    if (peek) {
      if (armLeft) armLeft.style.transform = 'translate(13px, -58px) rotate(134deg)';
      if (armRight) armRight.style.transform = 'translate(-12px, -45px) rotate(-108deg)';
      if (mouth) mouth.setAttribute('d', 'M89 56.5 Q95 59.5 101 56.5');
    } else {
      if (armLeft) armLeft.style.transform = 'translate(14px, -60px) rotate(146deg)';
      if (armRight) armRight.style.transform = 'translate(-14px, -60px) rotate(-146deg)';
      if (mouth) mouth.setAttribute('d', 'M90 57 Q95 54.5 100 57');
    }
  }

  function uncoverEyes() {
    isCoveringEyes = false;
    isPeeking = false;
    stage.classList.remove('is-shy');
    setBlushIntensity(0.55);
    if (brows) brows.style.transform = 'translateY(0px)';
    if (armLeft) armLeft.style.transform = 'translate(0px, 0px) rotate(0deg)';
    if (armRight) armRight.style.transform = 'translate(0px, 0px) rotate(0deg)';
    if (mouth) mouth.setAttribute('d', 'M87.5 55.5 Q95 62 102.5 55.5');
    const isRegTab = document.getElementById('tab-register')?.getAttribute('aria-selected') === 'true';
    setRibbonByKey(isRegTab ? 'register' : 'welcome', 'normal');
  }

  function reactAngry(level = 1) {
    if (isCoveringEyes) return;
    clearTimeout(moodResetTimer);
    stage.classList.remove('is-sad', 'is-shy');
    stage.classList.add('is-angry');
    setBlushIntensity(0.95);
    if (docTear) docTear.setAttribute('opacity', '0');
    if (angerMark) angerMark.setAttribute('opacity', level >= 2 ? '1' : '0.65');
    if (browLeft) browLeft.setAttribute('d', 'M75 32 L87 37');
    if (browRight) browRight.setAttribute('d', 'M115 32 L103 37');
    if (mouth) mouth.setAttribute('d', 'M88 59 Q95 53 102 59');

    if (armLeft) armLeft.style.transform = 'translate(4px, -10px) rotate(36deg)';
    if (armRight) armRight.style.transform = 'translate(-4px, -10px) rotate(-36deg)';

    setRibbonByKey(level >= 2 ? 'angry' : 'annoyed', 'angry');

    moodResetTimer = setTimeout(() => {
      clickCount = 0;
      resetExpressionToCalm();
    }, 3200);
  }

  function reactSad(phraseKey = 'sad') {
    if (isCoveringEyes) return;
    clearTimeout(moodResetTimer);
    stage.classList.remove('is-angry', 'is-shy');
    stage.classList.add('is-sad');
    setBlushIntensity(0.35);
    if (angerMark) angerMark.setAttribute('opacity', '0');
    if (docTear) docTear.setAttribute('opacity', '1');
    if (browLeft) browLeft.setAttribute('d', 'M75 37 Q81 33 87 33');
    if (browRight) browRight.setAttribute('d', 'M103 33 Q109 33 115 37');
    if (mouth) mouth.setAttribute('d', 'M88 59.5 Q95 54.5 102 59.5');
    targetY = 0.55;

    if (armLeft) armLeft.style.transform = 'translate(0px, 2px) rotate(-8deg)';
    if (armRight) armRight.style.transform = 'translate(0px, 2px) rotate(8deg)';

    setRibbonByKey(phraseKey, 'sad');

    moodResetTimer = setTimeout(() => {
      targetY = 0;
      resetExpressionToCalm();
    }, 3400);
  }

  // 2. تتبع الفأرة والحقول بعمق ثلاثي الأبعاد
  window.addEventListener('mousemove', (e) => {
    if (!isReady) return;
    const rect = stage.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    targetX = Math.max(-1, Math.min(1, (e.clientX - centerX) / (window.innerWidth / 2)));
    targetY = Math.max(-1, Math.min(1, (e.clientY - centerY) / (window.innerHeight / 2)));

    if (!isCoveringEyes && !stage.classList.contains('is-angry') && !stage.classList.contains('is-sad')) {
      const dist = Math.hypot(e.clientX - centerX, e.clientY - centerY);
      brows.style.transform = dist < 175 ? 'translateY(-2px)' : 'translateY(0px)';
    }
  });

  stage.addEventListener('mouseenter', () => {
    scheduleIdleSad();
    if (!isReady || isCoveringEyes || stage.classList.contains('is-angry')) return;
    flashSparkles(900);
    mouth.setAttribute('d', 'M86 55 Q95 63.5 104 55');
  });

  stage.addEventListener('mouseleave', () => {
    if (!isCoveringEyes && !stage.classList.contains('is-angry') && !stage.classList.contains('is-sad')) {
      mouth.setAttribute('d', 'M87.5 55.5 Q95 62 102.5 55.5');
    }
  });

  document.querySelectorAll('.auth-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      scheduleIdleSad();
      triggerPulseWave();
      waveHello();
      setRibbonByKey(btn.id === 'tab-register' ? 'register' : 'welcome', 'normal');
    });
  });

  document.querySelectorAll('.track-gaze').forEach((input) => {
    input.addEventListener('focus', () => {
      scheduleIdleSad();
      uncoverEyes();
      targetY = 0.62;
      brows.style.transform = 'translateY(-1.5px)';
      setRibbonByKey('curious', 'normal');
    });
    input.addEventListener('input', (e) => {
      scheduleIdleSad();
      const progress = Math.min(1, e.target.value.length / 24);
      targetX = (document.dir === 'rtl' ? 0.5 - progress : progress - 0.5) * 1.3;
      targetY = 0.7;
    });
    input.addEventListener('blur', () => {
      targetY = 0;
      brows.style.transform = 'translateY(0px)';
      if (!isCoveringEyes && !stage.classList.contains('is-angry') && !stage.classList.contains('is-sad')) {
        const isRegTab = document.getElementById('tab-register')?.getAttribute('aria-selected') === 'true';
        setRibbonByKey(isRegTab ? 'register' : 'welcome', 'normal');
      }
    });
  });

  document.querySelectorAll('.privacy-secret').forEach((pwInput) => {
    pwInput.addEventListener('focus', () => {
      scheduleIdleSad();
      coverEyes(pwInput.type === 'text');
    });
    pwInput.addEventListener('blur', () => {
      setTimeout(() => {
        if (!document.activeElement?.classList.contains('privacy-secret')) uncoverEyes();
      }, 120);
    });
  });

  document.querySelectorAll('.password-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      scheduleIdleSad();
      setTimeout(() => {
        const input = document.getElementById(btn.getAttribute('data-target'));
        if (input && document.activeElement === input) coverEyes(input.type === 'text');
      }, 20);
    });
  });

  document.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', () => {
      scheduleIdleSad();
      setTimeout(() => {
        const hasError = Array.from(form.querySelectorAll('.form-error-text')).some((el) => el.textContent.trim().length > 0);
        if (hasError && !isCoveringEyes) {
          window.littleDoctorController.reactError();
        }
      }, 80);
    });
  });

  // 3. حلقة التحديث 60fps مع Parallax متعدد الطبقات لعمق 2.5D
  function updateHeadAndDepthLayers() {
    currentX += (targetX - currentX) * 0.1;
    currentY += (targetY - currentY) * 0.1;

    headRig.style.transform = `translate(${(currentX * 4.2).toFixed(2)}px, ${(currentY * 3).toFixed(2)}px) rotate(${(currentX * 11).toFixed(2)}deg)`;

    if (faceFront) {
      faceFront.setAttribute('transform', `translate(${(currentX * 2.4).toFixed(2)}, ${(currentY * 1.8).toFixed(2)})`);
    }
    if (hairLayer) {
      hairLayer.setAttribute('transform', `translate(${(currentX * 0.8).toFixed(2)}, ${(currentY * 0.5).toFixed(2)})`);
    }
    if (headBack) {
      headBack.setAttribute('transform', `translate(${(-currentX * 1.9).toFixed(2)}, ${(-currentY * 1.1).toFixed(2)})`);
    }
    if (torso) {
      torso.style.transform = `rotate(${(currentX * 3.2).toFixed(2)}deg)`;
    }
    if (stethoscope) {
      stethoscope.style.transform = `rotate(${(-currentX * 5.5).toFixed(2)}deg)`;
    }

    if (pupilLeft) {
      pupilLeft.setAttribute('transform', `translate(${(currentX * 2.6).toFixed(2)}, ${(currentY * 2.2).toFixed(2)})`);
    }
    if (pupilRight) {
      pupilRight.setAttribute('transform', `translate(${(currentX * 2.6).toFixed(2)}, ${(currentY * 2.2).toFixed(2)})`);
    }

    requestAnimationFrame(updateHeadAndDepthLayers);
  }
  requestAnimationFrame(updateHeadAndDepthLayers);

  // الرمش الطبيعي
  setInterval(() => {
    if (isCoveringEyes && !isPeeking) return;
    if (eyelidLeft) eyelidLeft.setAttribute('ry', '6.8');
    if (eyelidRight) eyelidRight.setAttribute('ry', '6.8');
    setTimeout(() => {
      if (eyelidLeft) eyelidLeft.setAttribute('ry', '0');
      if (eyelidRight) eyelidRight.setAttribute('ry', '0');
    }, 145);
  }, 3500);

  // التفاعل الكامل عند النقر على الماسكوت (ترحيب -> انزعاج -> غضب)
  stage.addEventListener('click', (e) => {
    e.stopPropagation();
    scheduleIdleSad();
    clickCount += 1;
    triggerPulseWave();

    if (clickCount <= 2) {
      waveHello();
      if (wholeBody && !prefersReducedMotion) {
        wholeBody.animate(
          [
            { transform: 'translateY(0px) scale(1)' },
            { transform: 'translateY(-11px) scale(1.04)' },
            { transform: 'translateY(2px) scale(0.98)' },
            { transform: 'translateY(0px) scale(1)' }
          ],
          { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    } else if (clickCount <= 4) {
      reactAngry(1);
    } else {
      reactAngry(2);
    }
  });

  window.littleDoctorController = {
    reactSuccess: () => {
      uncoverEyes();
      triggerPulseWave();
      waveHello();
      setRibbonByKey('success', 'normal');
      if (wholeBody && !prefersReducedMotion) {
        wholeBody.animate(
          [
            { transform: 'translateY(0px) scale(1)' },
            { transform: 'translateY(-14px) scale(1.05)' },
            { transform: 'translateY(0px) scale(1)' }
          ],
          { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    },
    reactError: () => {
      if (!isCoveringEyes) {
        reactSad('sad');
        if (headRig && !prefersReducedMotion) {
          headRig.animate(
            [
              { transform: 'rotate(0deg)' },
              { transform: 'rotate(-8deg)' },
              { transform: 'rotate(8deg)' },
              { transform: 'rotate(-4deg)' },
              { transform: 'rotate(0deg)' }
            ],
            { duration: 480, easing: 'ease-in-out' }
          );
        }
      }
    },
    resetMood: () => resetExpressionToCalm()
  };
}

function bootstrapLoginPage() {
  initLoginShell();
  initLittleDoctorMascot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapLoginPage);
} else {
  bootstrapLoginPage();
}