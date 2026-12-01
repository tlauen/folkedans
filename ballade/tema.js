'use strict';
(() => {
  const register = document.querySelector('.tema-register');
  if (!register) return;
  const groups = [...register.querySelectorAll('details.tema-gruppe')];
  const button = register.querySelector('.tema-opne-alle');
  const updateButton = () => {
    button.textContent = groups.every(group => group.open) ? 'Lukk alle grupper' : 'Opne alle grupper';
  };
  button.hidden = false;
  button.addEventListener('click', () => {
    const open = !groups.every(group => group.open);
    groups.forEach(group => { group.open = open; });
    updateButton();
  });
  groups.forEach(group => group.addEventListener('toggle', updateButton));

  function openTarget() {
    if (!/^#tema-[a-f]$/.test(location.hash)) return;
    const target = register.querySelector(location.hash);
    if (!target) return;
    if (target.matches('details')) target.open = true;
    const control = target.matches('details') ? target.querySelector('summary') : target.querySelector('a');
    control.focus({preventScroll: true});
    target.scrollIntoView({block: 'start'});
    register.querySelectorAll('.tema-snarvegar a').forEach(link => {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    updateButton();
  }
  register.querySelectorAll('.tema-snarvegar a').forEach(link => {
    link.addEventListener('click', () => {
      // Eit nytt klikk på same snarveg gir ikkje hashchange.
      if (link.hash === location.hash) openTarget();
    });
  });
  window.addEventListener('hashchange', openTarget);
  openTarget();
  updateButton();
})();
