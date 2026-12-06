/* A single feedback entry point. Only marked, editable content can be selected. */
(() => {
  "use strict";
  const launch = document.querySelector("[data-site-feedback]");
  if (!launch) return;
  const api =
    window.FOLKEDANS_CONTENT_API ||
    "https://folkedans-redaksjon.vercel.app/api/";
  const path = location.pathname.replace(/index\.html$/, "");
  // Published overlays are additive: the historical source remains in Git.
  fetch(new URL("content?" + new URLSearchParams({ side: path }), api), {
    credentials: "omit",
    signal: AbortSignal.timeout(5000),
  })
    .then((r) => (r.ok ? r.json() : []))
    .then((edits) => {
      if (!Array.isArray(edits)) return;
      for (const edit of edits) {
        const node = [...document.querySelectorAll("[data-content-id]")].find(
          (n) => n.dataset.contentId === edit.id,
        );
        if (node && typeof edit.html === "string") {
          const original = node.innerHTML;
          node.dataset.contentVersion = String(edit.version || 0);
          node.innerHTML = edit.html;
          const marker = document.createElement("button");
          marker.type = "button";
          marker.className = "site-content-original";
          marker.textContent = "Redaksjonelt retta · vis opphavleg tekst";
          let showing = false;
          marker.addEventListener("click", () => {
            showing = !showing;
            node.innerHTML = showing ? original : edit.html;
            marker.textContent = showing
              ? "Vis redaksjonelt retta tekst"
              : "Redaksjonelt retta · vis opphavleg tekst";
          });
          node.after(marker);
        }
      }
      document.dispatchEvent(new Event("folkedans-content-ready"));
    })
    .catch(() => {});
  const dialog = document.createElement("dialog");
  dialog.className = "site-feedback-dialog";
  dialog.setAttribute("aria-labelledby", "site-feedback-title");
  dialog.innerHTML = `<form class="site-feedback-form">
    <div class="site-feedback-top"><h2 id="site-feedback-title">Gi tilbakemelding</h2><button type="button" data-close aria-label="Lukk tilbakemelding">Lukk ×</button></div>
    <p data-page></p><p data-target>Gjeld heile sida</p>
    <div class="site-feedback-actions"><button type="button" data-pick>Vel noko på sida ↖</button><button type="button" data-clear hidden>Fjern valet</button></div>
    <label>Vel frå ei liste <select data-target-list><option value="">Heile sida</option></select></label>
    <label>Kommentar <textarea name="comment" maxlength="5000" rows="5" required></textarea></label>
    <details><summary>Namn og e-post (valfritt)</summary>
      <label>Namn <input name="contact_name" maxlength="200" autocomplete="name"></label>
      <label>E-post <input name="contact_email" type="email" maxlength="254" autocomplete="email"></label>
      <label class="site-feedback-check"><input name="wants_credit" type="checkbox"> Eg ønskjer å bli kreditert dersom bidraget mitt blir brukt.</label>
    </details>
    <p>Sendast til redaksjonen. Blir ikkje publisert automatisk.</p>
    <button type="submit" class="site-feedback-send">Send tilbakemelding</button><p role="status" data-result></p>
  </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form"),
    list = form.querySelector("select"),
    result = form.querySelector("[data-result]");
  let selected = null,
    picking = false,
    submission = null,
    returnFocus = launch;
  const banner = document.createElement("div");
  banner.className = "site-feedback-pick-banner";
  banner.hidden = true;
  banner.innerHTML =
    '<span>Vel det du vil gi tilbakemelding på.</span> <button type="button">Avbryt ×</button>';
  document.body.append(banner);
  function candidates() {
    const nodes = [
      ...document.querySelectorAll("main [data-content-id]"),
    ].filter((n) => n.getClientRects().length);
    const items = nodes.map((node) => ({
      node,
      id: node.dataset.contentId,
      label: node.textContent.trim().replace(/\s+/g, " ").slice(0, 100),
      context: {
        content_version: Number(node.dataset.contentVersion || 0),
        excerpt: node.textContent.trim().replace(/\s+/g, " ").slice(0, 500),
      },
    }));
    for (const playerHost of document.querySelectorAll(".note-player")) {
      const player = playerHost.notePlayer;
      if (!player?.track || !playerHost.getClientRects().length) continue;
      const base = player.options.feedbackContext?.(player.currentPosition());
      const context = {
        track_id: base?.track_id || player.track.id,
        revision: base?.revision || player.revision,
        tempo: player.tempo,
        beat: player.currentPosition(),
      };
      if (playerHost.id === "scan-player") {
        const verse =
          window.scanKaraoke?.verses.find(
            (v) =>
              context.beat >= v.start && context.beat < v.start + v.duration,
          ) || window.scanKaraoke?.verses[0];
        if (verse) context.verse = verse.number;
        context.scansion_revision = window.scanKaraoke?.feedback?.revision;
      }
      items.push({
        node: playerHost.querySelector(".note-score"),
        id: "melody",
        label: "Melodi og notar",
        context,
      });
      items.push({
        node: playerHost.querySelector(".note-tempo"),
        id: "tempo",
        label: "Tempo · " + player.tempo,
        context,
      });
      if (context.verse)
        items.push({
          node: document.getElementById("scan-lyrics"),
          id: "scansion",
          label: "Skandering · vers " + context.verse,
          context,
        });
    }
    return items.filter((item) => item.node);
  }
  let items = [];
  function populate() {
    items = candidates();
    list.replaceChildren(new Option("Heile sida", ""));
    items.forEach((item, i) => list.add(new Option(item.label, String(i))));
  }
  function choose(item) {
    document
      .querySelectorAll(".site-feedback-selected")
      .forEach((n) => n.classList.remove("site-feedback-selected"));
    selected = item;
    submission = null;
    form.querySelector("[data-target]").textContent = item
      ? "Gjeld: " + item.label
      : "Gjeld heile sida";
    form.querySelector("[data-clear]").hidden = !item;
    if (item) item.node.classList.add("site-feedback-selected");
  }
  function cancelPick() {
    picking = false;
    document.body.classList.remove("site-feedback-picking");
    banner.hidden = true;
  }
  function open() {
    populate();
    dialog.showModal();
    selected?.node.classList.add("site-feedback-selected");
    form.querySelector("[data-page]").textContent =
      document.querySelector("main h1,main h2")?.textContent.trim() ||
      document.title;
  }
  launch.addEventListener("click", (event) => {
    event.preventDefault();
    returnFocus = launch;
    open();
  });
  form
    .querySelector("[data-close]")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (!picking) { selected?.node.classList.remove("site-feedback-selected"); returnFocus.focus({ preventScroll: true }); }
  });
  dialog.addEventListener("cancel", () => {
    choose(null);
  });
  form.querySelector("[data-clear]").addEventListener("click", () => {
    choose(null);
    list.value = "";
  });
  list.addEventListener("change", () =>
    choose(list.value === "" ? null : items[Number(list.value)]),
  );
  form.querySelector("[data-pick]").addEventListener("click", () => {
    populate();
    dialog.close();
    picking = true;
    banner.hidden = false;
    document.body.classList.add("site-feedback-picking");
  });
  banner.querySelector("button").addEventListener("click", () => {
    cancelPick();
    open();
  });
  document.addEventListener("keydown", (e) => {
    if (picking && e.key === "Escape") {
      cancelPick();
      open();
    }
  });
  document.addEventListener(
    "click",
    (event) => {
      if (!picking || banner.contains(event.target)) return;
      const item = items.find((item) => item.node.contains(event.target));
      if (!item) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      cancelPick();
      choose(item);
      open();
      list.value = String(items.findIndex((i) => i.id === item.id));
      form.elements.comment.focus();
    },
    true,
  );
  form.addEventListener("input", () => {
    submission = null;
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form),
      button = form.querySelector('[type="submit"]');
    if (data.get("wants_credit") && !String(data.get("contact_name")).trim()) {
      result.textContent = "Skriv namnet ditt dersom du ønskjer kreditering.";
      return;
    }
    submission ??= crypto.randomUUID();
    button.disabled = true;
    result.textContent = "Sender …";
    try {
      const response = await fetch(new URL("site-feedback", api), {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id: submission,
          path,
          target_id: selected?.id || "",
          context: selected?.context || {},
          comment: data.get("comment"),
          contact_name: data.get("contact_name"),
          contact_email: data.get("contact_email"),
          wants_credit: data.has("wants_credit"),
        }),
      });
      const answer = await response.json();
      if (!response.ok)
        throw Error(answer.error || "Tilbakemeldinga kunne ikkje sendast.");
      form.reset();
      choose(null);
      submission = null;
      result.textContent = "Takk! Tilbakemeldinga er send til redaksjonen.";
    } catch (error) {
      result.textContent =
        error.message ||
        "Kunne ikkje sende. Prøv igjen; teksten din er bevart.";
    } finally {
      button.disabled = false;
    }
  });
})();
