'use strict';

(() => {
  const key = 'llm-or-capability-theme';
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;

  function readPreference() {
    try {
      const saved = localStorage.getItem(key);
      preference = saved === 'light' || saved === 'dark' ? saved : null;
    } catch { /* The theme can still be changed when storage is blocked. */ }
  }

  function applyTheme() {
    root.dataset.theme = preference ?? (system.matches ? 'dark' : 'light');
  }

  // Apply the saved theme before the stylesheet and page content load.
  readPreference();
  applyTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const control = document.querySelector('.theme-control');
    if (!control) return;
    const buttons = control.querySelectorAll('button');

    function renderTheme() {
      applyTheme();
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.setTheme === root.dataset.theme));
      }
    }

    for (const button of buttons) {
      button.addEventListener('click', () => {
        preference = button.dataset.setTheme;
        renderTheme();
        try { localStorage.setItem(key, preference); } catch { /* Keep the choice on this page. */ }
      });
    }
    system.addEventListener('change', renderTheme);
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        readPreference();
        renderTheme();
      }
    });
    renderTheme();
    control.hidden = false;
  });
})();
