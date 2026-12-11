'use strict';
const filterEnglish = document.documentElement.lang.startsWith('en');
const normalize = (value) => value.trim().toLowerCase();
const historySelect = document.querySelector('[data-history-select]');
if (historySelect) historySelect.addEventListener('change', () => { window.location.assign(historySelect.value); });
const homeCapabilitySelect = document.querySelector('[data-home-capability-version]');
if (homeCapabilitySelect) {
  const views = document.querySelectorAll('[data-home-capability-view]');
  const applyCapabilityVersion = () => {
    for (const view of views) {
      view.hidden = view.dataset.homeCapabilityView !== homeCapabilitySelect.value;
    }
  };
  homeCapabilitySelect.addEventListener('change', applyCapabilityVersion);
  applyCapabilityVersion();
}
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
    for (const link of document.querySelectorAll('[data-board-nav] a')) {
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
    }
    const filterNote = document.querySelector('#model-filter-note');
    if (filterNote) filterNote.hidden = rows.some((row) => !row.hidden);
  });
}

// Hover / focus / touch on a model row updates the board's 12-dimension profile.
// Leaving a row intentionally keeps the last model displayed.
for (const board of document.querySelectorAll('.board')) {
  const profile = board.querySelector('.board-profile');
  const figure = profile && profile.querySelector('[data-capability-axes]');
  if (!figure) continue;
  const rows = Array.from(board.querySelectorAll('[data-model][data-chart-axes]'));
  let active = rows.find((row) => row.hasAttribute('data-ranked')) || null;
  if (active) active.classList.add('is-active-profile');
  const show = (row) => {
    if (row === active) return;
    if (active) active.classList.remove('is-active-profile');
    active = row;
    row.classList.add('is-active-profile');
    const link = profile.querySelector('.capability-head p a');
    if (link) {
      link.textContent = row.dataset.modelName;
      link.setAttribute('href', row.dataset.modelHref);
    }
    const canvas = figure.querySelector('canvas');
    if (canvas) canvas.setAttribute('aria-label', (filterEnglish ? '12-dimensional optimization capability chart · ' : '12 类优化模型的求解能力图 · ') + row.dataset.modelName);
    figure.dataset.capabilityAxes = row.dataset.chartAxes;
    figure.dispatchEvent(new Event('chartdatachange'));
  };
  for (const row of rows) {
    for (const type of ['pointerenter', 'mouseenter', 'focusin', 'touchstart', 'pointerdown']) {
      row.addEventListener(type, () => show(row), {passive: true});
    }
  }
}

for (const comparison of document.querySelectorAll('[data-model-comparison]')) {
  const board = comparison.closest('.board');
  const apply = comparison.querySelector('[data-compare-apply]');
  const panel = comparison.querySelector('[data-compare-panel]');
  const close = comparison.querySelector('[data-compare-close]');
  const status = comparison.querySelector('[data-compare-status]');
  const legend = comparison.querySelector('[data-compare-legend]');
  const search = comparison.querySelector('[data-compare-search]');
  const list = comparison.querySelector('[data-compare-candidates]');
  const empty = comparison.querySelector('[data-compare-empty]');
  const chart = comparison.querySelector('[data-compare-view]');
  const limit = 5;
  const palette = ['#467bd9', '#d77838', '#259b83', '#a077d5', '#d95a91'];
  const rankedRows = Array.from(board.querySelectorAll('[data-model][data-ranked]'));
  const candidates = rankedRows.map((row) => {
    const small = row.querySelector('small');
    return {
      row,
      rowCheck: row.querySelector('[data-compare-row-check]'),
      name: row.dataset.modelName,
      provider: small && small.firstChild ? small.firstChild.textContent : '',
      text: normalize(row.dataset.modelText || row.dataset.modelName || ''),
      axes: row.dataset.chartAxes,
    };
  });
  let picked = [];
  const toggles = [];
  const items = [];

  function toggleIndex(index) {
    if (picked.includes(index)) picked = picked.filter((value) => value !== index);
    else if (picked.length < limit) picked.push(index);
    sync();
  }

  candidates.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'compare-candidate';
    const label = document.createElement('span');
    label.className = 'compare-candidate-name';
    label.textContent = item.name;
    if (item.provider) {
      const small = document.createElement('small');
      small.textContent = item.provider;
      label.append(small);
    }
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'compare-toggle';
    toggle.addEventListener('click', () => toggleIndex(index));
    if (item.rowCheck) {
      item.rowCheck.addEventListener('change', () => {
        if (item.rowCheck.checked) {
          if (!picked.includes(index) && picked.length < limit) picked.push(index);
        } else {
          picked = picked.filter((value) => value !== index);
        }
        sync();
      });
    }
    li.append(label, toggle);
    list.append(li);
    toggles.push(toggle);
    items.push(li);
  });

  function filterCandidates() {
    const needle = normalize(search.value);
    candidates.forEach((item, index) => { items[index].hidden = !item.text.includes(needle); });
  }

  function sync() {
    const runs = picked.map((index, order) => ({
      name: candidates[index].name,
      axes: JSON.parse(candidates[index].axes),
      color: palette[order],
    }));
    candidates.forEach((item, index) => {
      const on = picked.includes(index);
      toggles[index].textContent = on ? (filterEnglish ? '✓ Selected' : '✓ 已选') : (filterEnglish ? '+ Add' : '+ 添加');
      toggles[index].setAttribute('aria-pressed', String(on));
      toggles[index].disabled = !on && picked.length >= limit;
      items[index].classList.toggle('is-picked', on);
      item.row.classList.toggle('is-compare-picked', on);
      if (item.rowCheck) {
        item.rowCheck.checked = on;
        item.rowCheck.disabled = !on && picked.length >= limit;
      }
    });
    legend.replaceChildren();
    runs.forEach((run, order) => {
      const chip = document.createElement('span');
      chip.className = 'compare-chip';
      chip.setAttribute('role', 'listitem');
      chip.style.setProperty('--compare-color', run.color);
      const name = document.createElement('span');
      name.textContent = run.name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'compare-chip-remove';
      remove.setAttribute('aria-label', (filterEnglish ? 'Remove ' : '移除 ') + run.name);
      remove.textContent = '×';
      remove.addEventListener('click', () => {
        picked.splice(order, 1);
        sync();
      });
      chip.append(name, remove);
      legend.append(chip);
    });
    status.textContent = filterEnglish
      ? `${picked.length} / ${limit} models selected${picked.length < 2 ? '. Select at least 2 models to compare.' : ''}`
      : `已选 ${picked.length} / ${limit} 个模型${picked.length < 2 ? '；至少选择 2 个模型以生成对比图' : ''}`;
    empty.hidden = runs.length >= 2;
    if (runs.length >= 2) {
      chart.dataset.compareAxes = JSON.stringify(runs);
      chart.querySelector('canvas').setAttribute('aria-label', (filterEnglish ? '12-dimensional radar comparison · ' : '12 维雷达对比图 · ') + runs.map((run) => run.name).join(filterEnglish ? ', ' : '、'));
      chart.hidden = false;
      chart.dispatchEvent(new Event('chartdatachange'));
    } else {
      chart.hidden = true;
    }
  }

  search.addEventListener('input', filterCandidates);
  apply.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    board.classList.toggle('is-comparing', open);
    apply.setAttribute('aria-expanded', String(open));
    if (open) search.focus();
  });
  close.addEventListener('click', () => {
    panel.hidden = true;
    board.classList.remove('is-comparing');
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
    const visible = questions.filter((row) => !row.hidden).length;
    document.querySelector('#question-count').textContent = filterEnglish
      ? `Showing ${visible} / ${questions.length} questions.`
      : `显示 ${visible} / ${questions.length} 道题。`;
  };
  questionSearch.addEventListener('input', filter);
  group.addEventListener('change', filter);
}
