'use strict';
const normalize = (value) => value.trim().toLowerCase();
const historySelect = document.querySelector('[data-history-select]');
if (historySelect) historySelect.addEventListener('change', () => { window.location.assign(historySelect.value); });
const hardwareSelect = document.querySelector('[data-hardware-select]');
if (hardwareSelect) {
  const query = new URLSearchParams(location.search);
  const requested = query.get('hardware');
  hardwareSelect.value = ['275hx', '9375f'].includes(requested) ? requested : hardwareSelect.dataset.defaultHardware;
  const applyHardware = () => {
    const selected = hardwareSelect.value;
    for (const view of document.querySelectorAll('[data-hardware-view]')) {
      view.hidden = view.dataset.hardwareView !== selected;
    }
    for (const note of document.querySelectorAll('[data-hardware-note]')) {
      note.hidden = note.dataset.hardwareNote !== selected;
    }
    for (const link of document.querySelectorAll('[aria-label="榜单导航"] a')) {
      const metric = link.hash.replace('#', '').replace('-9375f', '');
      const destination = new URL(link.href);
      destination.searchParams.set('hardware', selected);
      destination.hash = metric + (selected === '9375f' ? '-9375f' : '');
      link.href = destination;
    }
  };
  hardwareSelect.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('hardware', hardwareSelect.value);
    url.hash = '';
    history.replaceState(null, '', url);
    applyHardware();
  });
  applyHardware();
}
const modelSearch = document.querySelector('[data-model-search]');
if (modelSearch) {
  const rows = Array.from(document.querySelectorAll('[data-model]'));
  modelSearch.addEventListener('input', () => {
    const needle = normalize(modelSearch.value);
    for (const row of rows) {
      row.hidden = !normalize(row.dataset.modelText || row.textContent).includes(needle);
      if (row.hidden) {
        const checkbox = row.querySelector('[data-compare-model]');
        if (checkbox && checkbox.checked) {
          checkbox.checked = false;
          checkbox.dispatchEvent(new Event('change'));
        }
      }
    }
    document.querySelector('#model-filter-note').hidden = rows.some((row) => !row.hidden);
  });
}

for (const comparison of document.querySelectorAll('[data-model-comparison]')) {
  const checks = Array.from(comparison.closest('.board').querySelectorAll('[data-compare-model]'));
  const apply = comparison.querySelector('[data-compare-apply]');
  const panel = comparison.querySelector('[data-compare-panel]');
  const close = comparison.querySelector('[data-compare-close]');
  const status = comparison.querySelector('[data-compare-status]');
  const limit = 5;

  function sync() {
    const selected = checks.filter(check => check.checked);
    apply.textContent = `比较所选模型（${selected.length}）`;
    apply.disabled = selected.length < 2;
    for (const check of checks) {
      check.disabled = !check.checked && selected.length >= limit;
    }
    panel.hidden = true;
    apply.setAttribute('aria-expanded', 'false');
    status.textContent = selected.length === 1 ? '再选一个模型即可对比。' : '';
  }

  for (const check of checks) check.addEventListener('change', sync);
  apply.addEventListener('click', () => {
    const selected = checks.filter(check => check.checked);
    if (selected.length < 2) return;
    const runs = selected.map(check => ({
      name: check.dataset.modelName,
      axes: JSON.parse(check.dataset.chartAxes),
    }));
    const palette = ['#467bd9', '#d77838', '#259b83', '#a077d5', '#d95a91'];
    runs.forEach((run, i) => { run.color = palette[i]; });
    panel.hidden = false;
    for (const chart of panel.querySelectorAll('[data-compare-view]')) {
      chart.dataset.compareAxes = JSON.stringify(runs);
      chart.querySelector('canvas').setAttribute('aria-label', '12 维雷达对比图 · ' + runs.map(run => run.name).join('、'));
      chart.dispatchEvent(new Event('chartdatachange'));
    }
    const legend = comparison.querySelector('[data-compare-legend]');
    legend.replaceChildren();
    runs.forEach(run => {
      const chip = document.createElement('span');
      chip.className = 'compare-chip';
      chip.setAttribute('role', 'listitem');
      chip.style.setProperty('--compare-color', run.color);
      chip.textContent = run.name;
      legend.append(chip);
    });
    apply.setAttribute('aria-expanded', 'true');
  });
  close.addEventListener('click', () => {
    panel.hidden = true;
    apply.setAttribute('aria-expanded', 'false');
    apply.focus();
  });
  sync();
}
const questionSearch = document.querySelector('[data-question-search]');
if (questionSearch) {
  const group = document.querySelector('[data-question-group]');
  const questions = Array.from(document.querySelectorAll('[data-question]'));
  const filter = () => {
    const needle = normalize(questionSearch.value);
    for (const row of questions) {
      row.hidden = !normalize(row.rows[0].textContent).includes(needle)
                   || (group.value !== '' && row.dataset.group !== group.value);
    }
    document.querySelector('#question-count').textContent =
      `显示 ${questions.filter((row) => !row.hidden).length} / ${questions.length} 道题。`;
  };
  questionSearch.addEventListener('input', filter);
  group.addEventListener('change', filter);
}
