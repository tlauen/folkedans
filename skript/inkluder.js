(() => {
  // Endre denne når du har oppdatert topp/kolofon og vil tvinge refresh i Safari
  const INC_VERSJON = "20261207-endringslogg";
  const DEV_NO_CACHE = false; // set true berre under testing
  const scriptSrc = document.currentScript?.src || "skript/inkluder.js";
  const scriptUrl = new URL(scriptSrc, window.location.href);
  const prosjektRot = scriptUrl.pathname.replace(/\/skript\/inkluder\.js$/, "").replace(/\/$/, "");
  const rotUtanSlash = prosjektRot.replace(/^\/+|\/+$/g, "");

  // ensure a <base> element is present so that all root-relative URLs
  // resolve from the correct base whether we're on GitHub Pages or later
  function ensureBaseTag() {
    if (typeof document === 'undefined' || !document.head) return;
    let base = document.querySelector('base');
    if (!base) {
      base = document.createElement('base');
      document.head.prepend(base);
    }
    // make sure it ends with a slash
    base.setAttribute('href', prosjektRot + '/');
  }
  ensureBaseTag();

  // make project root available globally for other scripts
  window.PROSJEKT_ROT = prosjektRot;

  function medProsjektRot(sti) {
    if (!sti.startsWith("/")) return `${prosjektRot}/${sti}`;
    return `${prosjektRot}${sti}`;
  }

  function cacheKey(url) {
    return `inc:${INC_VERSJON}:${url}`;
  }

  function ryddGamalIncludeCache() {
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith("inc:") && !k.startsWith(`inc:${INC_VERSJON}:`)) {
          sessionStorage.removeItem(k);
        }
      }
    } catch (e) {}
  }

  async function hentTekst(url) {
    // 1) sessionStorage (snøgt)
    if (!DEV_NO_CACHE) {
      try {
        const cached = sessionStorage.getItem(cacheKey(url));
        if (cached) return cached;
      } catch { /* Cache er valfri. */ }
    }

    // 2) cache-buster i URL (styrer nettlesar + evt. mellomcache)
    const bustUrl = DEV_NO_CACHE
      ? `${url}?v=${Date.now()}`
      : `${url}?v=${encodeURIComponent(INC_VERSJON)}`;

    const res = await fetch(bustUrl, { cache: DEV_NO_CACHE ? "no-store" : "default" });
    if (!res.ok) throw new Error(`Klarte ikkje laste ${url} (HTTP ${res.status})`);

    const txt = await res.text();

    if (!DEV_NO_CACHE) {
      try { sessionStorage.setItem(cacheKey(url), txt); } catch { /* Cache er valfri. */ }
    }

    return txt;
  }

  function merkAktivSide(container) {
    let path = window.location.pathname
      .replace(/^\/+/, "")
      .split("?")[0]
      .split("#")[0];

    if (rotUtanSlash && (path === rotUtanSlash || path.startsWith(`${rotUtanSlash}/`))) {
      path = path.slice(rotUtanSlash.length).replace(/^\/+/, "");
    }

    const lenkjer = container.querySelectorAll("nav a");
    lenkjer.forEach(a => a.removeAttribute("aria-current"));

    // URL-prefiks → data-nav i topp.html
    const reglar = [
      { prefix: "",        nav: "dans" },     // /
      { prefix: "index",   nav: "dans" },     // /index
      { prefix: "innhald", nav: "innhald" },  // /innhald
      { prefix: "song/",   nav: "innhald" },  // /song/...
      { prefix: "pdf/",    nav: "innhald" },  // /pdf/...
      { prefix: "ballade", nav: "ballade" },
      { prefix: "kjelder", nav: "kjelder" },  // /kjelder
      { prefix: "om",      nav: "om" }        // /om  
    ];

    // Tom path = rota
    if (!path) {
      const a = Array.from(lenkjer).find(x => x.dataset.nav === "dans");
      if (a) a.setAttribute("aria-current", "page");
      return;
    }

    for (const r of reglar) {
      if (path === r.prefix || (r.prefix && path.startsWith(r.prefix))) {
        const a = Array.from(lenkjer).find(x => x.dataset.nav === r.nav);
        if (a) a.setAttribute("aria-current", "page");
        return;
      }
    }
  }

  // Når vi lastar inn HTML med innerHTML blir ofte <script src="..."> ikkje
  // eksekvert på same måte som ved "vanleg" parsing. Re-eksekver eksterne
  // script slik at analytics (Umami) faktisk lastar.
  function kjørEksterneScripts(container) {
    if (!container) return;
    const externalScripts = Array.from(container.querySelectorAll("script[src]"));
    if (!externalScripts.length) return;

    // Hindrar dobbel-innlasting dersom include blir kalla fleire gongar.
    window.__INCLUDE_EXTERNAL_SCRIPTS_LOADED =
      window.__INCLUDE_EXTERNAL_SCRIPTS_LOADED || new Set();

    externalScripts.forEach(old => {
      const src = old.getAttribute("src");
      if (!src) return;

      const websiteId = old.getAttribute("data-website-id") || "";
      const key = `${src}|${websiteId}`;
      if (window.__INCLUDE_EXTERNAL_SCRIPTS_LOADED.has(key)) {
        old.remove();
        return;
      }
      window.__INCLUDE_EXTERNAL_SCRIPTS_LOADED.add(key);

      const neo = document.createElement("script");
      neo.src = old.src;
      neo.async = false;

      // Kopier attributt, men dropp "defer/async" (dei er ikkje pålitelege for
      // scripts som blir lagt til etter at sida er parsa).
      for (const attr of old.attributes) {
        if (!attr || !attr.name) continue;
        if (attr.name === "src" || attr.name === "defer" || attr.name === "async") continue;
        neo.setAttribute(attr.name, attr.value);
      }

      // Umami: dersom sidevisning blir trigga ved "load", kan den gå glipp når
      // scriptet blir injisert seinare. Kall eksplisitt trackPageview når umami
      // er lasta.
      if (src.includes("cloud.umami.is/script.js")) {
        neo.addEventListener("load", () => {
          try {
            if (window.umami && typeof window.umami.trackPageview === "function") {
              window.umami.trackPageview();
            }
          } catch (e) {}
        });
      }

      old.parentNode && old.parentNode.replaceChild(neo, old);
    });
  }

  async function lastInn(selector, fil, etterpå) {
    const mål = document.querySelector(selector);
    if (!mål) return;

    try {
      if (!mål.querySelector("header, footer")) {
        const html = await hentTekst(fil);
        mål.innerHTML = html;
        kjørEksterneScripts(mål);
      }
      if (etterpå) etterpå(mål);
    } catch (e) {
      console.error(e);
      // Valfritt: vis ein liten feilmelding i DOM (utan å øydelegge sida)
      // Behald eventuell ferdigbygd navigasjon ved nettverksfeil.
    }
  }

  // Helper: rewrite absolute-root links to include project root prefix
  function fixRootLinks() {
    // anchors
    const anchors = document.querySelectorAll('a[href^="/"]');
    anchors.forEach(a => {
      const h = a.getAttribute('href');
      if (!h || h.startsWith(prosjektRot + "/")) return;
      a.setAttribute('href', prosjektRot + h);
    });

    // canonical tags
    const canonicals = document.querySelectorAll('link[rel="canonical"]');
    canonicals.forEach(l => {
      const h = l.getAttribute('href');
      if (h && h.startsWith("/")) {
        l.setAttribute('href', prosjektRot + h);
      }
    });
  }

  // expose helpers for other scripts/tests
  window.fixRootLinks = fixRootLinks;
  window.medProsjektRot = medProsjektRot;

  // Last berre ein liten inngang; sjølve endringsloggen blir henta når han blir opna.
  if (!document.querySelector('script[src*="/skript/endringslogg.js"]')) {
    const log = document.createElement('script');
    log.src = medProsjektRot('/skript/endringslogg.js?v=20261207');
    document.head.append(log);
  }

  // Køyre
  ryddGamalIncludeCache();

  Promise.all([
    lastInn("#topp-include", medProsjektRot("/delar/topp.html"), mål => {
      const main = document.querySelector('main');
      const skip = mål.querySelector('.hopp-lenkje');
      if (main && skip) {
        if (!main.id) main.id = 'hovudinnhald';
        main.setAttribute('tabindex', '-1');
        // Ei rein #lenkje ville peike til rota når dokumentet har <base>.
        skip.href = location.pathname + location.search + '#' + main.id;
      }
      merkAktivSide(mål);
      fixRootLinks();
    }),
    lastInn("#kolofon-include", medProsjektRot("/delar/kolofon.html"), mål => {
      const årstal = mål.querySelector("#årstal");
      if (årstal) årstal.textContent = new Date().getFullYear();
    })
  ]).then(() => {
    // also fix links outside of includes once DOM is ready
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fixRootLinks);
    else fixRootLinks();
  });
})();
