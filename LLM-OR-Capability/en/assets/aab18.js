'use strict';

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
