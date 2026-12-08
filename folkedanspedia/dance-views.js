/* Éin inngang om gongen. Bokmerke og tilbakeknappen tek vare på valet. */
(() => {
  const views = [...document.querySelectorAll('[data-dance-view]')];
  const navigation = document.querySelector('[data-dance-views]');
  if (!views.length || !navigation) return;
  const links = [...navigation.querySelectorAll('a')];

  function targetFromHash() {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { return null; }
  }

  function show(view) {
    for (const section of views) {
      section.hidden = section !== view;
      section.classList.toggle('is-active', section === view);
    }
    for (const link of links) {
      if (link.hash === `#${view.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    document.dispatchEvent(new Event('folkedans-view-change'));
  }

  function followHash() {
    const target = targetFromHash();
    const view = target?.closest('[data-dance-view]');
    show(view || views[0]);
    if (view) {
      const disclosure = target.closest('details');
      if (disclosure) disclosure.open = true;
    }
    // A native fragment jump can run while the destination is still hidden.
    if (view) requestAnimationFrame(() => target.scrollIntoView());
  }

  navigation.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const view = document.getElementById(link.hash.slice(1));
    if (!views.includes(view)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    show(view);
  });

  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  followHash();
})();
