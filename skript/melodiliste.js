/* Bevar bokrekkjefølgja frå byggjaren når lesaren byter sortering. */
(() => {
  'use strict';
  const list = document.querySelector('.melodi-list');
  if (!list) return;
  const rows = Array.from(list.children);
  const sort = document.getElementById('melodi-sort');
  const book = document.getElementById('melodi-book');
  const collator = new Intl.Collator('nn', { sensitivity: 'base', numeric: true });
  function update() {
    const ordered = [...rows];
    if (sort.value === 'title') ordered.sort((a, b) => collator.compare(
      a.querySelector('.melodi-title').textContent, b.querySelector('.melodi-title').textContent));
    let count = 0;
    for (const row of ordered) {
      row.hidden = Boolean(book.value && row.dataset.book !== book.value);
      if (!row.hidden) count++;
      list.append(row);
    }
    document.getElementById('melodi-count').textContent = `${count} melodiar og slåttar`;
  }
  sort.addEventListener('change', update);
  book.addEventListener('change', update);
  document.querySelector('.melodi-controls').hidden = false;
})();
