/* Bütün 🪙 işarələrini images/jeton.webp şəkli ilə əvəz edir (sonradan yaranan yazılar da daxil) */
(() => {
  const EMO = "\u{1FA99}";
  function deyis(t) {
    if (!t.nodeValue.includes(EMO)) return;
    const p = t.parentElement;
    if (!p || p.closest("script,style,textarea,svg")) return;
    // <option> daxilində şəkil göstərmək olmur; .stat-icon-da şəkil onsuz da fondadır
    if (p.closest("option,.stat-icon")) { t.nodeValue = t.nodeValue.replaceAll(EMO, "").trim(); return; }
    const f = document.createDocumentFragment();
    t.nodeValue.split(EMO).forEach((hisse, i) => {
      if (i) {
        const im = document.createElement("img");
        im.src = "images/jeton.webp";
        im.alt = "jeton";
        im.style.cssText = "display:inline-block;width:1.15em;height:1.15em;object-fit:contain;vertical-align:-0.22em;margin:0;padding:0;border:0;border-radius:0;";
        f.appendChild(im);
      }
      if (hisse) f.appendChild(document.createTextNode(hisse));
    });
    t.replaceWith(f);
  }
  function gez(n) {
    if (n.nodeType === 3) return deyis(n);
    if (n.nodeType !== 1) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(deyis);
  }
  gez(document.body);
  new MutationObserver((ms) => ms.forEach((m) => {
    if (m.type === "characterData") deyis(m.target);
    else m.addedNodes.forEach(gez);
  })).observe(document.body, { subtree: true, childList: true, characterData: true });
})();
