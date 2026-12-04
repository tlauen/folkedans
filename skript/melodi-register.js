/* Koplar ei notefil til rett namn, bok og side. Andre kjelder får ikkje arve melodien. */
(() => {
  'use strict';
  const root = new URL('../', document.currentScript.src);
  const normaliser = value => String(value || '').normalize('NFKC').trim().toLocaleLowerCase('nn').replace(/\s+/g, ' ');
  const groups = window.DANSEMELODIAR || [];
  window.danseMelodiar = {
    root,
    groups,
    forRow(row) {
      const rowId = row.ID || row._rå?.ID;
      if (rowId) {
        const matched = groups.filter(group => group.row_ids?.includes(rowId));
        return matched.find(g => g.aggregate) || matched[0];
      }
      return groups.find(group => group.source_code === String(row.kjelde || '').trim()
        && String(group.table_page) === String(row.sidetal || '').trim()
        && group.aliases.some(name => normaliser(name) === normaliser(row.namn)));
    },
    url(group) { return new URL(`melodi/${group.id}/`, root).href; }
  };
})();
