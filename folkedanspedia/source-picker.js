const picker = document.getElementById('source');
const sourceView = document.getElementById('utforsk-kjeldene');
function selectSource(value) {
  if (!['nfs', 'nd'].includes(value)) return;
  picker.value = value;
  // Stop the NF:S melody before hiding it: ND has a different melody.
  if (value === 'nd') document.querySelector('#melodi [data-note="stop"]')?.click();
  sourceView.querySelectorAll('[data-source]').forEach(panel => {
    panel.hidden = panel.dataset.source !== value;
  });
  document.getElementById('source-status').textContent = value === 'nfs'
    ? 'NF:S · 28 vers · s. 157–160' : 'ND (1923) · 19 vers i boka · tekstutdrag i prototypen · s. 127–130';
}
picker.addEventListener('change', () => selectSource(picker.value));
document.querySelectorAll('[data-select-source]').forEach(button => {
  button.addEventListener('click', () => {
    selectSource(button.dataset.selectSource);
    picker.focus({preventScroll: true});
    picker.scrollIntoView({block: 'center', behavior: 'smooth'});
  });
});
