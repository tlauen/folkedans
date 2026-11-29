'use strict';
(() => {
  const input = document.getElementById('register-filter');
  const list = document.getElementById('register-liste');
  if (!input || !list) return;
  const rows = Array.from(list.children);
  const normalize = text => text.toLocaleLowerCase('nn').normalize('NFC');
  input.addEventListener('input', () => {
    const query = normalize(input.value.trim());
    let count = 0;
    rows.forEach(row => {
      row.hidden = !normalize(row.textContent).includes(query);
      if (!row.hidden) count++;
    });
    document.getElementById('register-status').textContent = `${count} oppføringar`;
  });
})();
