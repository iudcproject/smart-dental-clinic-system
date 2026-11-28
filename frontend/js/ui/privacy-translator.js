/* ==========================================================================
   UI Module 3: Cookie Consent Banner, Analytics & Dynamic Auto-Translator
   ========================================================================== */

(function () {
  window.ClinicUIModules = window.ClinicUIModules || {};

  const translationCache = JSON.parse(sessionStorage.getItem('clinic_tr_cache') || '{}');

  function trackPageView() {
    try {
      const views = JSON.parse(localStorage.getItem('clinic_analytics_views') || '[]');
      views.push({ path: window.location.pathname, ts: new Date().toISOString() });
      localStorage.setItem('clinic_analytics_views', JSON.stringify(views.slice(-50)));
    } catch (e) {}
  }

  function initCookieAndAnalytics() {
    const consent = localStorage.getItem('clinic_cookie_consent');
    if (consent === 'accepted') {
      trackPageView();
      return;
    }
    if (consent === 'declined') {
      return;
    }

    const isEn = (localStorage.getItem('app_lang') || 'ar') === 'en';
    const banner = document.createElement('aside');
    banner.className = 'cookie-banner animate-enter';
    banner.setAttribute('aria-label', isEn ? 'Cookie notice' : 'إشعار ملفات تعريف الارتباط');
    banner.innerHTML = `
      <div style="font-size: var(--text-sm); color: var(--text-secondary);">
        <strong style="color: var(--text-primary);">${isEn ? 'Your Data Privacy & Cookies:' : 'خصوصية بياناتك وملفات الارتباط:'}</strong>
        ${isEn ? 'We use essential cookies to securely manage your login session and improve your booking experience.' : 'نستخدم ملفات تعريف الارتباط الضرورية لإدارة جلسة دخولك بأمان وتحسين تجربة حجز المواعيد.'}
        <a href="/privacy.html" style="text-decoration: underline;">${isEn ? 'Privacy Policy' : 'سياسة الخصوصية'}</a>
      </div>
      <div style="display: flex; gap: var(--space-2); flex-shrink: 0;">
        <button type="button" class="btn btn-secondary btn-sm" id="cookie-decline-btn">${isEn ? 'Essential Only' : 'الضرورية فقط'}</button>
        <button type="button" class="btn btn-primary btn-sm" id="cookie-accept-btn">${isEn ? 'Accept' : 'موافق'}</button>
      </div>
    `;
    document.body.appendChild(banner);

    document.getElementById('cookie-accept-btn')?.addEventListener('click', () => {
      localStorage.setItem('clinic_cookie_consent', 'accepted');
      banner.hidden = true;
      trackPageView();
    });

    document.getElementById('cookie-decline-btn')?.addEventListener('click', () => {
      localStorage.setItem('clinic_cookie_consent', 'declined');
      banner.hidden = true;
    });
  }

  async function autoTranslateText(text, targetLang) {
    if (!text || targetLang !== 'en' || !/[\u0600-\u06FF]/.test(text)) return text;
    const clean = text.trim();
    if (translationCache[clean]) return translationCache[clean];

    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetch(url);
      const data = await res.json();
      const translated = data[0].map((item) => item[0]).join('');
      if (translated) {
        translationCache[clean] = translated;
        sessionStorage.setItem('clinic_tr_cache', JSON.stringify(translationCache));
        return translated;
      }
    } catch (e) {}
    return text;
  }

  async function translateDynamicElements(rootElement = document.body) {
    const lang = localStorage.getItem('app_lang') || 'ar';
    if (lang !== 'en' || !rootElement) return;

    const walker = document.createTreeWalker(rootElement, NodeFilter.SHOW_TEXT, null, false);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      const parentTag = node.parentElement?.tagName;
      if (parentTag !== 'SCRIPT' && parentTag !== 'STYLE' && /[\u0600-\u06FF]/.test(node.nodeValue)) {
        nodes.push(node);
      }
    }

    for (const textNode of nodes) {
      const original = textNode.nodeValue;
      const trimmed = original.trim();
      if (trimmed) {
        const translated = await autoTranslateText(trimmed, 'en');
        textNode.nodeValue = original.replace(trimmed, translated);
      }
    }

    const placeholderEls = rootElement.querySelectorAll ? rootElement.querySelectorAll('[placeholder]') : [];
    for (const el of placeholderEls) {
      const ph = el.getAttribute('placeholder');
      if (ph && /[\u0600-\u06FF]/.test(ph)) {
        el.setAttribute('placeholder', await autoTranslateText(ph, 'en'));
      }
    }
  }

  function initAutoTranslatorObserver() {
    if ((localStorage.getItem('app_lang') || 'ar') !== 'en') return;

    translateDynamicElements(document.body);
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1) translateDynamicElements(n);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  async function initLegalPagesRuntime() {
    const legalPageType = document.body?.getAttribute('data-legal-page');
    if (!legalPageType) return;

    const getThemeSvg = (isDark) => (isDark
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>');

    if (typeof window.toggleDarkMode !== 'function') {
      window.toggleDarkMode = function () {
        const isDark = document.documentElement.classList.toggle('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        const btn = document.getElementById('theme-toggle-btn');
        if (btn) btn.innerHTML = getThemeSvg(isDark);
      };
    }

    if (typeof window.toggleLanguage !== 'function') {
      window.toggleLanguage = function () {
        const currentLang = document.documentElement.lang || localStorage.getItem('app_lang') || 'ar';
        const nextLang = currentLang === 'ar' ? 'en' : 'ar';
        localStorage.setItem('app_lang', nextLang);
        location.reload();
      };
    }

    const isDark = localStorage.getItem('theme') === 'dark';
    if (isDark) document.documentElement.classList.add('dark-mode');
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) themeBtn.innerHTML = getThemeSvg(isDark);

    const lang = localStorage.getItem('app_lang') || 'ar';
    const isEn = lang === 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = isEn ? 'ltr' : 'rtl';
    const langBtn = document.getElementById('lang-toggle-btn');
    if (langBtn) langBtn.textContent = isEn ? 'عربي' : 'EN';

    const uiDict = {
      back_home: isEn ? 'Back to Home' : 'العودة للرئيسية',
      last_updated: isEn ? 'Last updated: November 2026' : 'آخر تحديث: نوفمبر 2026',
      footer_location: isEn ? 'Dental Clinic - Amman, Jordan.' : 'لطب الأسنان - عمّان، الأردن.',
      nav_home: isEn ? 'Home' : 'الرئيسية',
      nav_privacy: isEn ? 'Privacy Policy' : 'سياسة الخصوصية',
      nav_terms: isEn ? 'Terms & Conditions' : 'الشروط والأحكام'
    };
    document.querySelectorAll('[data-legal-i18n]').forEach((el) => {
      const k = el.getAttribute('data-legal-i18n');
      if (uiDict[k]) el.textContent = uiDict[k];
    });

    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const settings = await res.json();
        let clinicName = settings.clinic_name || 'عيادة الابتسامة الذكية';
        if (isEn) {
          clinicName = clinicName.trim() === 'عيادة الابتسامة الذكية'
            ? 'Smart Smile Dental Clinic'
            : await autoTranslateText(clinicName, 'en');
        }
        document.querySelectorAll('[data-setting="clinic_name"]').forEach((el) => {
          el.textContent = clinicName;
        });

        const titleKey = legalPageType === 'privacy' ? 'privacy_policy_title' : 'terms_title';
        const contentKey = legalPageType === 'privacy' ? 'privacy_policy_content' : 'terms_content';

        const titleEl = document.getElementById('legal-page-title');
        if (titleEl && settings[titleKey]) {
          titleEl.textContent = isEn ? await autoTranslateText(settings[titleKey], 'en') : settings[titleKey];
        }
        if (titleEl) {
          document.title = `${titleEl.textContent} | ${clinicName}`;
        }

        const bodyEl = document.getElementById('legal-article-body');
        if (bodyEl && settings[contentKey] && settings[contentKey].trim()) {
          const paragraphs = settings[contentKey].split(/\n+/).map((line) => line.trim()).filter(Boolean);
          const rendered = [];
          for (const p of paragraphs) {
            const text = isEn ? await autoTranslateText(p, 'en') : p;
            const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            rendered.push(`<p style="color: var(--text-secondary); line-height: 1.85; margin-bottom: var(--space-4);">${safe}</p>`);
          }
          bodyEl.innerHTML = rendered.join('');
        }
      }
    } catch (e) {}

    if (isEn) {
      await translateDynamicElements(document.body);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLegalPagesRuntime);
  } else {
    initLegalPagesRuntime();
  }

  window.ClinicUIModules.privacyTranslator = {
    initCookieAndAnalytics,
    autoTranslateText,
    translateDynamicElements,
    initAutoTranslatorObserver
  };
})();