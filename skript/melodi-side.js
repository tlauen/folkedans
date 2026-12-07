/* One page, two independent performances. Switching mode always stops the other. */
(() => {
  let first = document.getElementById("first-verse-player");
  const group = window.danseMelodiar?.groups.find(
    (g) =>
      g.id ===
      (first || document.querySelector("[data-note-song]"))?.dataset.noteSong,
  );
  if (!group?.karaoke_url) return;
  if (!first) {
    if (document.getElementById("scan-player")) return;
    first = document.querySelector("[data-note-song]");
    first.id = "first-verse-player";
    const modes = document.createElement("div");
    modes.className = "melody-modes";
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "Omfang av avspeling");
    modes.innerHTML =
      '<button type="button" data-melody-mode="first" aria-pressed="true">Første vers</button><button type="button" data-melody-mode="all" aria-pressed="false">Heile songen og skandering</button>';
    first.before(modes);
    const section = document.createElement("div");
    section.innerHTML =
      '<div id="scan-player" class="note-player" hidden></div><p id="scan-status" role="status" hidden>Hentar songen …</p><section id="scan-lyrics" aria-labelledby="scan-lyrics-title" hidden><h2 id="scan-lyrics-title">Alle versa med skandering</h2><ol id="scan-verses"></ol></section>';
    first.after(section);
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/stilar/skandering.css?v=20261207-versnummer";
    document.head.append(css);
  }
  const full = document.getElementById("scan-player");
  const lyrics = document.getElementById("scan-lyrics");
  const status = document.getElementById("scan-status");
  let loaded = false;
  status.hidden = true;
  for (const button of document.querySelectorAll("[data-melody-mode]")) {
    button.addEventListener("click", () => {
      const all = button.dataset.melodyMode === "all";
      (all ? first : full).querySelector('[data-note="stop"]')?.click();
      first.hidden = all;
      full.hidden = !all;
      lyrics.hidden = !all;
      const about = document.querySelector(".scan-about");
      if (about) about.hidden = !all;
      status.hidden = !all;
      for (const option of document.querySelectorAll("[data-melody-mode]"))
        option.setAttribute("aria-pressed", String(option === button));
      if (all && !loaded) {
        loaded = true;
        const script = document.createElement("script");
        script.src = "/skript/skandering.js?v=20261207-versnummer";
        script.dataset.source = new URL(
          "vers.json",
          new URL(group.karaoke_url, window.danseMelodiar.root),
        ).href;
        script.onerror = () => {
          loaded = false;
          script.remove();
          status.textContent =
            "Songen kunne ikkje lastast. Vel første vers og prøv igjen.";
        };
        document.body.append(script);
      }
    });
  }
  if (location.hash === "#heile-songen")
    document.querySelector("[data-melody-mode=all]").click();
})();
