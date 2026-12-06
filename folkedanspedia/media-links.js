// Keep the service name readable, with a decorative, locally hosted logo.
const mediaServices = [
  ['youtube', ['youtube.com', 'youtu.be']],
  ['vimeo', ['vimeo.com']],
  ['spotify', ['spotify.com']],
  ['tidal', ['tidal.com']],
  ['soundcloud', ['soundcloud.com']],
  ['applemusic', ['music.apple.com']],
];
document.querySelectorAll('.media-links a').forEach(link => {
  const host = new URL(link.href).hostname;
  const service = mediaServices.find(([, domains]) => domains.some(domain => host === domain || host.endsWith('.' + domain)))?.[0];
  if (!service) return;
  link.classList.add('media-link', `media-${service}`);
  const logo = document.createElement('img');
  logo.src = `/folkedanspedia/ikon/${service}.svg`;
  logo.alt = '';
  logo.width = 26;
  logo.height = 26;
  link.prepend(logo);
});
