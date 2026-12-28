/* Üst paneldəki mağaza düyməsi və mağaza pəncərəsi */
(() => {
  const btn = document.getElementById("magazaBtn");
  if (!btn) return;
  const J = '<img src="images/jeton.webp" alt="jeton" style="width:1.2em;height:1.2em;vertical-align:-.25em">';
  const ramka = () => document.dispatchEvent(new CustomEvent("ramka-ac"));
  const urek = () => window.HeartShop && window.HeartShop.open();
  const smayl = () => window.SmaylPanel && window.SmaylPanel.ac();
  // [ad, izah, ikon, rənglər, açan funksiya (null = hələ yoxdur)]
  const BOLMELER = [
    ["Görünüşünü bəzə", [
      ["Qanadlar", "Profil şəklinin arxasında qanad", "🪽", "#8b5cf6,#a78bfa", null],
      ["Ramkalar", "Profil şəklinin ətrafında bəzək", "🖼️", "#f4633a,#fb923c", ramka],
      ["Rəngli ad", "Adın istədiyin rəngdə parıldasın", "🌈", "#db2777,#f472b6", null],
      ["Xüsusi ID", "Qısa və gözəl ID nömrəsi", "🔢", "#f59e0b,#fbbf24", null]]],
    ["Hədiyyə və smaylik", [
      ["Bonus ürək", "Ürək al, hədiyyə göndər", "💝", "#7c3aed,#c084fc", urek],
      ["Smayliklər", "Canlı hədiyyə və smayliklər", "😊", "#db2777,#f9a8d4", smayl]]],
    ["Qoru və üstünlük qazan", [
      ["Reytinqi dondur", "Xalların dəyişməsin", "❄️", "#b79a63,#93784a", null, "images/magaza/reytinq-dondur.webp"],
      ["Məftununu kilidlə", "Başqası məftun ola bilməsin", "🔒", "#be123c,#fb7185", null],
      ["VIP", "Xüsusi imtiyazlar", "👑", "#6d28d9,#a855f7", urek],
      ["Gizli rejim", "Profilini gizli saxla", "🎭", "#64748b,#94a3b8", null]]]
  ];
  const css = document.createElement("style");
  css.textContent = `
#mgz{position:fixed;inset:0;z-index:99990;background:#f7f3fa;overflow-y:auto;padding:4vw 4vw 10vw;font-family:Roboto,Arial,sans-serif;color:#171b33;box-sizing:border-box}
#mgz *{box-sizing:border-box}
#mgz .bas{position:relative;text-align:center;font-size:6vw;font-weight:800;margin-bottom:4vw}
#mgz .x{position:absolute;right:0;top:-1vw;width:10vw;height:10vw;border:0;border-radius:50%;background:#e9e4ee;font-size:4.5vw;color:#333}
#mgz .bal{display:flex;justify-content:space-between;align-items:center;background:#fff;border-radius:5vw;padding:4vw;font-size:3.5vw;box-shadow:0 1vw 3vw #0000000f}
#mgz .bal b{display:block;font-size:6vw}
#mgz .al{border:0;border-radius:8vw;padding:3vw 5vw;background:linear-gradient(#ff6b9a,#f43f70);color:#fff;font-weight:700;font-size:3.8vw}
#mgz .banner{margin:4vw 0;height:30vw;border-radius:5vw;background:linear-gradient(135deg,#f472b6,#db2777);color:#fff;display:flex;align-items:center;justify-content:space-between;padding:5vw;font-weight:800;font-size:5vw}
#mgz .banner span{font-size:16vw}
#mgz input{width:100%;border:.3vw solid #e4dfea;border-radius:8vw;padding:3.5vw 5vw;font-size:4vw;background:#fff}
#mgz h3{font-size:4.6vw;margin:5vw 0 3vw}
#mgz .tor{display:flex;gap:2.6vw;overflow-x:auto;margin:0 -4vw;padding:0 4vw 1vw;scrollbar-width:none}
#mgz .tor::-webkit-scrollbar{display:none}
#mgz .kart{flex:0 0 23vw;height:38vw;display:flex;flex-direction:column;border:0;border-radius:3vw;padding:2vw;text-align:left;color:#fff;font-family:inherit;overflow:hidden}
#mgz .kart i{display:flex;align-items:center;justify-content:center;width:100%;height:18vw;flex:none;font-style:normal;font-size:12vw}
#mgz .kart i img{width:19vw;height:18.5vw;-webkit-mask-image:radial-gradient(closest-side,#000 78%,transparent);mask-image:radial-gradient(closest-side,#000 78%,transparent)}
#mgz .kart b{display:block;margin-top:auto;font-size:3.1vw;line-height:1.2;margin-bottom:.8vw}
#mgz .kart small{display:block;font-size:2.4vw;line-height:1.3}
#mgz .msj{position:fixed;left:50%;bottom:10vw;transform:translateX(-50%);width:max-content;max-width:86vw;background:#222c;color:#fff;padding:3vw 5vw;border-radius:6vw;font-size:3.6vw;text-align:center}`;
  document.head.appendChild(css);

  function ac() {
    const el = document.createElement("div");
    el.id = "mgz";
    const balans = Number((window.__menProfil || {}).jetons) || 0;
    el.innerHTML = `<div class="bas">🛍️ Mağaza<button class="x">✕</button></div>
      <div class="bal"><div>Balansın:<b>${J} ${balans}</b></div><button class="al">+ Jeton al</button></div>
      <div class="banner" data-ramka>Yeni ramkalar ›<span>🖼️</span></div>
      <input type="search" placeholder="🔍 Nə axtarırsan?">` +
      BOLMELER.map(([bas, l], i) => `<section><h3>${bas}</h3><div class="tor">${l.map(([ad, izah, ikon, r, , sekil], k) =>
        `<button class="kart" data-k="${i}-${k}" style="background:linear-gradient(135deg,${r})"><i>${sekil ? `<img src="${sekil}" alt="" onerror="this.replaceWith('${ikon}')">` : ikon}</i><b>${ad}</b><small>${izah}</small></button>`).join("")}</div></section>`).join("");
    document.body.appendChild(el);
    const mesaj = (t) => {
      const m = document.createElement("div");
      m.className = "msj"; m.textContent = t; el.appendChild(m);
      setTimeout(() => m.remove(), 2500);
    };
    const kec = (f) => { el.remove(); setTimeout(f, 50); };
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (e.target.closest(".x")) return el.remove();
      if (e.target.closest(".al")) return mesaj("Jeton almaq üçün Adminlə əlaqə saxlayın");
      if (e.target.closest("[data-ramka]")) return kec(ramka);
      const k = e.target.closest("[data-k]");
      if (!k) return;
      const [i, n] = k.dataset.k.split("-");
      const f = BOLMELER[i][1][n][4];
      if (f) kec(f); else mesaj("Tezliklə əlavə olunacaq");
    });
    el.querySelector("input").oninput = (e) => {
      const q = e.target.value.trim().toLocaleLowerCase("az");
      el.querySelectorAll("section").forEach((s) => {
        let say = 0;
        s.querySelectorAll(".kart").forEach((c) => {
          const var_ = c.textContent.toLocaleLowerCase("az").includes(q);
          c.style.display = var_ ? "" : "none";
          if (var_) say++;
        });
        s.style.display = say ? "" : "none";
      });
    };
  }
  btn.addEventListener("click", (e) => { e.stopPropagation(); ac(); });
})();
