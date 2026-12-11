'use strict';

(() => {
  const root = document.documentElement;
  const current = root.dataset.locale || (root.lang.startsWith('en') ? 'en' : 'zh');
  const preferenceKey = 'llm-or-capability-language';
  const countryKey = 'llm-or-capability-country';
  const isLanguage = (value) => value === 'zh' || value === 'en';
  const queryLanguage = new URL(location.href).searchParams.get('lang');
  let manualChoice = null;
  const storageGet = (storage, key) => {
    try { return window[storage].getItem(key); } catch { return null; }
  };
  const storageSet = (storage, key, value) => {
    try { window[storage].setItem(key, value); } catch { /* Navigation remains available without storage. */ }
  };
  const destination = (language, explicit = false) => {
    const path = language === 'zh' ? root.dataset.localeZh : root.dataset.localeEn;
    if (!path) return null;
    const url = new URL(path, location.href);
    url.search = location.search;
    url.hash = location.hash;
    if (explicit || isLanguage(queryLanguage)) url.searchParams.set('lang', language);
    return url;
  };
  const navigate = (language) => {
    const url = destination(language);
    if (language !== current && url && url.href !== location.href) location.replace(url.href);
  };

  for (const link of document.querySelectorAll('[data-set-language]')) {
    const language = link.dataset.setLanguage;
    const url = destination(language, true);
    if (url) link.href = url.href;
    link.addEventListener('click', () => {
      manualChoice = language;
      storageSet('localStorage', preferenceKey, language);
      const latest = destination(language, true);
      if (latest) link.href = latest.href;
    });
  }

  // Carry explicit choices through navigation when browser storage is unavailable.
  if (isLanguage(queryLanguage)) {
    storageSet('localStorage', preferenceKey, queryLanguage);
    for (const link of document.querySelectorAll('a[href]:not([data-set-language])')) {
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin && /(?:\/|\.html)$/.test(url.pathname)) {
        url.searchParams.set('lang', queryLanguage);
        link.href = url.href;
      }
    }
  }
  const preferred = isLanguage(queryLanguage) ? queryLanguage : storageGet('localStorage', preferenceKey);
  if (isLanguage(preferred)) {
    navigate(preferred);
    return;
  }
  // An explicitly visited English URL remains shareable without a geo redirect.
  if (current === 'en' || location.protocol === 'file:') return;

  const cached = storageGet('sessionStorage', countryKey);
  if (isLanguage(cached)) {
    navigate(cached);
    return;
  }
  const detect = async () => {
    let language = null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      if (root.dataset.localeEndpoint) {
        const response = await fetch(root.dataset.localeEndpoint, {
          signal: controller.signal, credentials: 'omit', cache: 'no-store',
        });
        if (response.ok) {
          const data = await response.json();
          if (/^[A-Z]{2}$/.test(data.country || '') && data.country !== 'XX') {
            language = data.country === 'CN' ? 'zh' : 'en';
          }
        }
      }
    } catch { /* English remains the default until mainland China is confirmed. */ }
    finally { clearTimeout(timer); }
    language = language || 'en';
    storageSet('sessionStorage', countryKey, language);
    // A manual choice made while the country request was pending takes priority.
    const latest = manualChoice || storageGet('localStorage', preferenceKey);
    navigate(isLanguage(latest) ? latest : language);
  };
  detect();
})();
