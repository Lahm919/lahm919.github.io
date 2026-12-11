'use strict';

const aabEnglish = document.documentElement.lang.startsWith('en');

const aabSearch = document.querySelector('[data-aab-model-search], [data-aab-question-search]');
if (aabSearch) {
  const rows = Array.from(document.querySelectorAll('[data-aab-search]'));
  function filterAabRows() {
    const query = aabSearch.value.trim().toLocaleLowerCase();
    for (const row of rows) {
      const text = `${row.dataset.aabSearch} ${row.textContent}`.toLocaleLowerCase();
      row.hidden = Boolean(query) && !text.includes(query);
    }
  }
  aabSearch.addEventListener('input', filterAabRows);
  document.addEventListener('languagechange', filterAabRows);
}

for (const board of document.querySelectorAll('[data-aab-board]')) {
  const rows = Array.from(board.querySelectorAll('[data-aab-profile-row]'));
  const profile = board.querySelector('[data-aab-profile]');
  const figure = profile.querySelector('[data-capability-axes]');
  const name = profile.querySelector('[data-aab-profile-name]');
  const platform = profile.querySelector('[data-aab-profile-platform]');
  const scores = profile.querySelector('[data-aab-profile-scores]');
  let active = rows[0];
  active.classList.add('is-active-profile');

  function showProfile(row) {
    if (row === active) return;
    active.classList.remove('is-active-profile');
    active = row;
    active.classList.add('is-active-profile');
    name.textContent = row.dataset.modelName;
    name.href = row.querySelector('th a').href;
    platform.textContent = ' · ' + row.querySelector('th small').textContent;
    figure.dataset.capabilityAxes = row.dataset.chartAxes;
    figure.querySelector('canvas').setAttribute('aria-label',
      (aabEnglish ? 'Six-dimensional capability chart · ' : '六领域能力图 · ') + row.dataset.modelName);
    scores.replaceChildren();
    for (const axis of JSON.parse(row.dataset.chartAxes)) {
      const tr = document.createElement('tr');
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = axis.label;
      const value = document.createElement('td');
      value.className = 'num';
      value.textContent = `${axis.base} / ${axis.maximum}`;
      tr.append(label, value);
      scores.append(tr);
    }
    figure.dispatchEvent(new Event('chartdatachange'));
  }
  for (const row of rows) {
    for (const type of ['pointerenter', 'mouseenter', 'focusin', 'touchstart', 'pointerdown']) {
      row.addEventListener(type, () => showProfile(row), {passive: true});
    }
  }

  const comparison = board.querySelector('[data-aab-comparison]');
  const open = comparison.querySelector('[data-aab-compare-open]');
  const panel = comparison.querySelector('[data-aab-compare-panel]');
  const close = comparison.querySelector('[data-aab-compare-close]');
  const search = comparison.querySelector('[data-aab-compare-search]');
  const list = comparison.querySelector('[data-aab-compare-candidates]');
  const legend = comparison.querySelector('[data-aab-compare-legend]');
  const status = comparison.querySelector('[data-aab-compare-status]');
  const empty = comparison.querySelector('[data-aab-compare-empty]');
  const chart = comparison.querySelector('[data-compare-view]');
  const palette = ['#467bd9', '#d77838', '#259b83', '#a077d5', '#d95a91'];
  const limit = palette.length;
  let picked = [];
  const candidates = rows.map(row => ({
    row,
    checkbox: row.querySelector('[data-aab-compare-check]'),
    name: row.dataset.modelName,
    platform: row.querySelector('th small').textContent,
    date: row.dataset.aabDate,
    axes: JSON.parse(row.dataset.chartAxes),
  }));

  function toggle(index) {
    if (picked.includes(index)) picked = picked.filter(value => value !== index);
    else if (picked.length < limit) picked.push(index);
    syncComparison();
  }

  for (const [index, candidate] of candidates.entries()) {
    const item = document.createElement('li');
    item.className = 'compare-candidate';
    const label = document.createElement('span');
    label.className = 'compare-candidate-name';
    label.textContent = candidate.name;
    const context = document.createElement('small');
    context.textContent = `${candidate.platform} · ${candidate.date}`;
    label.append(context);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'compare-toggle';
    button.addEventListener('click', () => toggle(index));
    candidate.checkbox.addEventListener('change', () => {
      if (candidate.checkbox.checked && !picked.includes(index) && picked.length < limit) picked.push(index);
      if (!candidate.checkbox.checked) picked = picked.filter(value => value !== index);
      syncComparison();
    });
    item.append(label, button);
    list.append(item);
    candidate.item = item;
    candidate.button = button;
  }

  function syncComparison() {
    const runs = picked.map((index, order) => ({
      name: `${candidates[index].name} · ${candidates[index].platform} · ${candidates[index].date}`,
      axes: candidates[index].axes,
      color: palette[order],
    }));
    for (const [index, candidate] of candidates.entries()) {
      const selected = picked.includes(index);
      candidate.checkbox.checked = selected;
      candidate.checkbox.disabled = !selected && picked.length >= limit;
      candidate.button.disabled = candidate.checkbox.disabled;
      candidate.button.textContent = selected ? (aabEnglish ? '✓ Selected' : '✓ 已选') : (aabEnglish ? '+ Add' : '+ 添加');
      candidate.button.setAttribute('aria-pressed', String(selected));
      candidate.item.classList.toggle('is-picked', selected);
      candidate.row.classList.toggle('is-compare-picked', selected);
    }
    legend.replaceChildren();
    for (const [order, run] of runs.entries()) {
      const chip = document.createElement('span');
      chip.className = 'compare-chip';
      chip.setAttribute('role', 'listitem');
      chip.style.setProperty('--compare-color', run.color);
      const label = document.createElement('span');
      label.textContent = run.name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'compare-chip-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', (aabEnglish ? 'Remove ' : '移除 ') + run.name);
      remove.addEventListener('click', () => {
        picked.splice(order, 1);
        syncComparison();
      });
      chip.append(label, remove);
      legend.append(chip);
    }
    status.textContent = aabEnglish
      ? `${picked.length} / ${limit} models selected${picked.length < 2 ? '. Select at least 2 models to compare.' : ''}`
      : `已选 ${picked.length} / ${limit} 个模型${picked.length < 2 ? '，至少选择 2 个模型以生成对比图' : ''}`;
    empty.hidden = runs.length >= 2;
    chart.hidden = runs.length < 2;
    chart.dataset.compareAxes = JSON.stringify(runs);
    if (runs.length >= 2) {
      chart.querySelector('canvas').setAttribute('aria-label',
        (aabEnglish ? 'Six-dimensional radar comparison · ' : '六维雷达对比图 · ') + runs.map(run => run.name).join(' / '));
      chart.dispatchEvent(new Event('chartdatachange'));
    }
  }

  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase();
    for (const candidate of candidates) {
      candidate.item.hidden = !`${candidate.name} ${candidate.platform} ${candidate.date}`.toLocaleLowerCase().includes(query);
    }
  });
  open.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    board.classList.toggle('is-comparing', !panel.hidden);
    open.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) search.focus();
  });
  close.addEventListener('click', () => {
    panel.hidden = true;
    board.classList.remove('is-comparing');
    open.setAttribute('aria-expanded', 'false');
    open.focus();
  });
  syncComparison();
}
