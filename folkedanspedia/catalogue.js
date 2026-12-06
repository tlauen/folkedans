const search = document.getElementById('dance-search');
const cards = [...document.querySelectorAll('[data-search]')];
const fold = value => value.toLocaleLowerCase('nn').normalize('NFD').replace(/\p{Diacritic}/gu, '');
search.addEventListener('input', () => {
  const query = fold(search.value.trim());
  let visible = 0;
  for (const card of cards) {
    card.hidden = !fold(card.dataset.search).includes(query);
    if (!card.hidden) visible++;
  }
  document.getElementById('result-count').textContent = `${visible} av ${cards.length} dansar i prototypen`;
  document.getElementById('no-results').hidden = visible !== 0;
});
