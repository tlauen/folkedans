/* Reuse the source's actual glossary; explanations stay beside the selected word. */
(() => {
  const root = document.querySelector("#tekst");
  if (!root) return;
  const popup = document.createElement("div");
  popup.className = "gloss-popover";
  popup.setAttribute("popover", "auto");
  popup.id = "word-explanation";
  document.body.append(popup);
  function enhance() {
    for (const panel of document.querySelectorAll("#ord [data-source]")) {
      const words = [...panel.querySelectorAll("dl > div")]
        .map((row) => ({
          term: row.querySelector("dt").textContent.trim(),
          definition: row.querySelector("dd").textContent.trim(),
        }))
        .sort((a, b) => b.term.length - a.term.length);
      const text = root.querySelector(
        '[data-source="' + panel.dataset.source + '"]',
      );
      if (!text) continue;
      for (const { term, definition } of words) {
        const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode())
          if (
            walker.currentNode.parentElement.closest(".verse-text") &&
            !walker.currentNode.parentElement.closest("button")
          )
            nodes.push(walker.currentNode);
        for (const node of nodes) {
          const index = node.textContent
            .toLocaleLowerCase("nn")
            .indexOf(term.toLocaleLowerCase("nn"));
          if (index < 0) continue;
          const after = node.splitText(index),
            rest = after.splitText(term.length);
          const button = document.createElement("button");
          button.type = "button";
          button.className = "gloss-word";
          button.textContent = after.textContent;
          button.setAttribute("aria-label", "Forklaring av " + term);
          button.setAttribute("popovertarget", popup.id);
          button.addEventListener("click", () => {
            popup.textContent = term + " · " + definition;
            const box = button.getBoundingClientRect();
            popup.style.left =
              Math.max(16, Math.min(box.left, innerWidth - 376)) + "px";
            popup.style.top =
              Math.max(16, Math.min(box.bottom + 8, innerHeight - 180)) + "px";
          });
          after.replaceWith(button);
        }
      }
    }
  }
  enhance();
  document.addEventListener("folkedans-content-ready", enhance);
})();
