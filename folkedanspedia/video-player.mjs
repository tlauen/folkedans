// Build embeds from recognised video URLs; never insert third-party HTML.
export function videoEmbedUrl(value) {
  const url = new URL(value);
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'youtu.be' || host === 'youtube.com') {
    const id = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/')[2];
    if (!/^[\w-]{11}$/.test(id || '')) throw new Error('Ugyldig YouTube-lenkje');
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    const id = parts[0] === 'video' ? parts[1] : parts[0];
    if (!/^\d+$/.test(id || '')) throw new Error('Ugyldig Vimeo-lenkje');
    const embed = new URL(`https://player.vimeo.com/video/${id}`);
    embed.searchParams.set('autoplay', '1');
    const hash = url.searchParams.get('h') || (parts[0] !== 'video' && parts[1]);
    if (hash) embed.searchParams.set('h', hash);
    return embed.href;
  }
  throw new Error('Ukjend filmteneste');
}

if (typeof document !== 'undefined') {
  const players = [];
  document.querySelectorAll('[data-video-url]').forEach(player => {
    const link = player.querySelector('.film-start');
    if (!link) return;
    let src;
    try { src = videoEmbedUrl(player.dataset.videoUrl); } catch { return; }
    const poster = link.cloneNode(true);
    const reset = () => {
      if (player.querySelector('iframe')) player.replaceChildren(poster.cloneNode(true));
    };
    players.push({player, reset});
    player.addEventListener('click', event => {
      if (!event.target.closest('.film-start') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      // Removing the previous embed stops sound, also across video services.
      for (const other of players) other.reset();
      document.querySelector('#melodi [data-note="stop"]')?.click();
      const iframe = document.createElement('iframe');
      iframe.title = link.getAttribute('aria-label');
      iframe.src = src;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      player.replaceChildren(iframe);
      iframe.focus();
    });
    const disclosure = player.closest('details');
    disclosure?.addEventListener('toggle', () => {
      if (!disclosure.open) reset();
    });
  });
  document.addEventListener('folkedans-view-change', () => {
    for (const {player, reset} of players) {
      if (player.closest('[data-dance-view]')?.hidden) reset();
    }
  });
}
