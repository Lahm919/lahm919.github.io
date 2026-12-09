'use strict';
const normalize = (value) => value.trim().toLowerCase();
const historySelect = document.querySelector('[data-history-select]');
if (historySelect) historySelect.addEventListener('change', () => { window.location.assign(historySelect.value); });
const modelSearch = document.querySelector('[data-model-search]');
if (modelSearch) {
  const rows = Array.from(document.querySelectorAll('[data-model]'));
  modelSearch.addEventListener('input', () => {
    const needle = normalize(modelSearch.value);
    for (const row of rows) row.hidden = !normalize(row.cells[1].textContent).includes(needle);
    document.querySelector('#model-filter-note').hidden = rows.some((row) => !row.hidden);
  });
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
