(() => {
  const widget = document.querySelector('[data-analytics-widget]');
  if (!widget) return;

  const totalEl = widget.querySelector('[data-total-visits]');
  const todayEl = widget.querySelector('[data-today-visits]');
  const endpoint = (widget.getAttribute('data-analytics-endpoint') || window.OR120_ANALYTICS_ENDPOINT || '').trim();

  if (!endpoint) {
    if (totalEl) totalEl.textContent = '--';
    if (todayEl) todayEl.textContent = '--';
    return;
  }

  const formatCount = (value) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value.toLocaleString(document.documentElement.lang.startsWith('en') ? 'en-US' : 'zh-CN');
    }
    return '--';
  };

  let lastFetch = 0;
  const refresh = async () => {
    if (document.visibilityState === 'hidden') return;
    lastFetch = Date.now();
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (totalEl) totalEl.textContent = formatCount(data.totalVisits);
      if (todayEl) todayEl.textContent = formatCount(data.todayVisits);
    } catch (_) {
      // Keep last displayed values on transient network error.
    }
  };

  refresh();
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastFetch >= 60000) {
      refresh();
    }
  });
})();
