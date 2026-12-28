/* id-stil.js - ID nişanının stilləri (images/magaza/id-*.webp). Mağaza və profil səhifəsi eyni faylı işlədir. */
(() => {
  const STILLER = {
    qizili: ["Qızılı", 3000, "#fff1c4", "#6b4200"],
    gumusu: ["Gümüşü", 2000, "#fff", "#4b5057"],
    brilyant: ["Brilyant", 6000, "#fff", "#2f6f9f"],
    qirmizi: ["Qırmızı · yaqut", 4000, "#ffd6d6", "#5c0610"],
    mavi: ["Mavi · safir", 4000, "#d3e4ff", "#06163f"],
    yasil: ["Yaşıl · zümrüd", 4000, "#d9ffe8", "#05351c"],
    benovsheyi: ["Bənövşəyi · neon", 4000, "#f9d0ff", "#3a0860"],
    goyqurshagi: ["Göy qurşağı", 8000, "#2a2350", "#fff"]
  };
  const css = document.createElement("style");
  css.textContent = `
.idst{display:inline-flex!important;align-items:center;justify-content:center;box-sizing:content-box!important;
  height:var(--idh,30px)!important;min-width:calc(var(--idh,30px)*1.7);padding:0!important;background:none!important;box-shadow:none!important;
  border-style:solid!important;border-color:transparent!important;border-radius:0!important;
  border-width:0 calc(var(--idh,30px)*.54) 0 calc(var(--idh,30px)*.933)!important;
  border-image-slice:0 81 0 140 fill!important;border-image-repeat:stretch!important;
  font-size:calc(var(--idh,30px)*.48)!important;font-weight:800!important;line-height:1!important;white-space:nowrap;vertical-align:middle}`;
  document.head.appendChild(css);

  /* el-in içinə mətni yazır; stil varsa nişanın şəklini qoyur */
  function ciz(el, stil, metn) {
    if (!el) return;
    el.textContent = metn;
    const s = STILLER[stil];
    el.classList.toggle("idst", !!s);
    el.style.borderImageSource = s ? `url("images/magaza/id-${stil}.webp")` : "";
    el.style.color = s ? s[2] : "";
    el.style.textShadow = s ? `0 1px 2px ${s[3]}` : "";
  }

  window.IdStil = { STILLER, ciz };
})();
