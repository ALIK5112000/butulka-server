import { fsdb } from "../core/firebase.js";
import { cariOyuncu } from "./yardimci.js";
import { doc, onSnapshot, runTransaction, updateDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ===== YENİ QANAD: sadəcə bura bir sətir əlavə et =====
// Kodla çəkilən bütün qanadlar. Şəkil faylı (room-assets) istəyənlər hələlik çıxarılıb
const SEKILLI = /^(sw|bf|fl|sk|bw|ag|wf|fg|fn|cw)_/;
const QANADLAR = window.WingsV2.TYPES.filter((q) => !SEKILLI.test(q.key))
  .map((q) => ({ id: q.key, ad: q.name, isiq: "#dfd0ff" }))
  .sort((a, b) => (b.id === "flag_az") - (a.id === "flag_az"));   // Azərbaycan birinci
const QIYMET = 5000, GUN = 30, GUN_MS = 86400000;
const J = '<img class="j" src="images/jeton.webp" alt="jeton">';
const cari = cariOyuncu();
let p = {}, sec = QANADLAR[0].id, tab = "satis", el = null;

const acar = (d) => ["jeton", "jetons", "jetonlar", "coins", "coin", "tokens"].find((k) => d[k] !== undefined) || "jetons";
const qalan = (id) => Math.max(0, Math.ceil((((p.qanadlar || {})[id] || 0) - Date.now()) / GUN_MS));
const temiz = (s) => String(s).replace(/"/g, "%22");

const W = window.WingsV2;
const sehneler = {};
const gorunus = (q) => `<div class="gor" style="--i:${q.isiq}"><canvas class="qn" width="800" height="480" data-w="${q.id}"></canvas><img class="uz" src="${temiz(p.avatar || "images/avatar/nophoto.svg")}" alt=""></div>`;

const sehne = (k) => sehneler[k] || (sehneler[k] = W.scene(k, { seed: 7, dur: 99999 }));
function cek(c, k, t) {
  const g = c.getContext("2d"), o = c.width / 400;
  g.clearRect(0, 0, c.width, c.height);
  for (const qat of ["back", "front"]) W.draw2d(g, sehne(k), t, 200 * o, 144 * o, o, qat);
}

let son = 0, kadr = 0;
function canlandir(ms) {
  if (!el) return;
  kadr = requestAnimationFrame(canlandir);
  if (ms - son < 33) return;
  son = ms;
  let yeni = 2;                                    // hər kadrda ən çox 2 yeni kart çəkilir
  el.querySelectorAll("canvas[data-w]").forEach((c) => {
    const canli = c.closest(".boyuk, .kart.sec");  // yalnız seçilən qanad tərpənir
    if (!canli) {
      const r = c.getBoundingClientRect();
      if (c.dataset.ok || !yeni || r.bottom < 0 || r.top > innerHeight) return;
      yeni--; c.dataset.ok = 1;
    }
    cek(c, c.dataset.w, canli ? ms / 1000 + 3 : 3.1);
  });
}

// ===== MASA: taxılan qanad oyunçunun şəklinin arxasında =====
const izlenen = new Map();                          // uid -> { d: users sənədi }
const aktiv = (d) => {
  const id = d && d.aktivQanad;
  return id && W.has(id) && ((d.qanadlar || {})[id] || 0) > Date.now() ? id : null;
};
function masaYoxla() {
  document.querySelectorAll("#masa .yer").forEach((yer) => {
    const uid = yer.classList.contains("dolu") && yer._oyuncu && String(yer._oyuncu.uid);
    let c = yer.querySelector("canvas.masaQanad");
    if (uid && !izlenen.has(uid)) {
      const x = { d: null };
      izlenen.set(uid, x);
      onSnapshot(doc(fsdb, "users", uid), (s) => { x.d = s.data(); }, () => {});
    }
    const id = uid && aktiv(izlenen.get(uid).d);
    if (!id) return c?.remove();
    if (!c) {
      c = document.createElement("canvas");
      c.className = "masaQanad"; c.width = 320; c.height = 192;
      yer.prepend(c);
    }
    c.dataset.m = id;
  });
}
setInterval(masaYoxla, 700);
setInterval(() => {
  if (document.hidden) return;
  document.querySelectorAll("#masa canvas.masaQanad").forEach((c) => cek(c, c.dataset.m, performance.now() / 1000 + 3));
}, 50);

const css = document.createElement("style");
css.textContent = `
.yer canvas.masaQanad{position:absolute;z-index:-1;width:42vw;height:25.2vw;left:calc(50% - 21vw);top:-8vw;pointer-events:none}
#qnd{position:fixed;inset:0;z-index:99991;overflow-y:auto;padding:4vw 4vw 10vw;background:linear-gradient(#fff3e4,#f8ebfa);font:4vw Roboto,Arial,sans-serif;color:#42213d}
#qnd *{box-sizing:border-box}
#qnd button{font:inherit;font-weight:700;color:inherit;background:#fff;border:.3vw solid #f3cfe0;border-radius:4vw;padding:3vw}
#qnd .bas{display:flex;align-items:center;gap:3vw}
#qnd .bas div{flex:1}#qnd h2{margin:0;font-size:6vw;color:#8b1e58}#qnd small{font-size:3vw}
#qnd .bas button,#qnd .bal{border-radius:9vw}
#qnd .bal{background:#fff;padding:2.5vw 3vw;font-weight:700}
#qnd .j{width:1.3em;height:1.3em;vertical-align:-.3em}
#qnd .tab{display:flex;gap:2vw;margin:4vw 0}#qnd .tab button{flex:1;padding:3.5vw 1vw}
#qnd button.on,#qnd button.al{background:linear-gradient(#ffdc7a,#e6a823);border-color:#e6a823;color:#2b1608}
#qnd .boyuk{background:#f3e6fb;border-radius:6vw;text-align:center;padding:3vw 0;margin-bottom:4vw}
#qnd .boyuk .gor{width:96%;margin:auto}
#qnd .gor{position:relative;aspect-ratio:5/3;background:radial-gradient(circle,var(--i),transparent 68%)}
#qnd .qn{display:block;width:100%;height:100%}
#qnd .uz{position:absolute;left:50%;top:60%;width:18%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;object-fit:cover;border:.6vw solid #fff}
#qnd .tor{display:grid;grid-template-columns:1fr 1fr;gap:3vw}
#qnd .kart{background:#fff;border:.4vw solid #f8d8e6;border-radius:5vw;padding:2.5vw;display:flex;flex-direction:column;gap:2vw}
#qnd .kart.sec{border-color:#ff5d7a}
#qnd .msj{position:fixed;left:8vw;right:8vw;bottom:10vw;background:#222e;color:#fff;padding:3vw;border-radius:6vw;text-align:center}`;
document.head.appendChild(css);

function ciz() {
  if (!el) return;
  const s = QANADLAR.find((q) => q.id === sec);
  const kart = (q) => {
    const g = qalan(q.id), taxili = g && p.aktivQanad === q.id;
    return `<div class="kart${q.id === sec ? " sec" : ""}" data-q="${q.id}">${gorunus(q)}<b>${q.ad}</b>
      <span>${g ? g + " gün qalıb" : `${GUN} gün ${J} <b>${QIYMET.toLocaleString("de-DE")}</b>`}</span>
      <button class="al" data-al="${q.id}">${taxili ? "Çıxar" : g ? "Tax" : "Özüm üçün al"}</button>
      ${tab === "satis" ? '<button data-hed>🎁 Hədiyyə et</button>' : ""}</div>`;
  };
  let alt;
  if (tab === "tarix") {
    alt = (p.qanadTarix || []).slice().reverse().map((t) => `<div class="kart">${QANADLAR.find((q) => q.id === t.id)?.ad || t.id}: ${J} ${t.qiymet}, ${new Date(t.vaxt).toLocaleDateString("az")}</div>`).join("") || "Hələ alış yoxdur";
  } else {
    const l = QANADLAR.filter((q) => tab === "satis" || qalan(q.id));
    alt = l.length ? `<div class="tor">${l.map(kart).join("")}</div>` : "Hələ qanadın yoxdur. Satış bölməsindən birini seç.";
  }
  const y = el.scrollTop;
  el.innerHTML = `<div class="bas"><button data-geri aria-label="Geri">‹</button><div><h2>Qanadlar</h2><small>Profil şəklinin arxasında</small></div><span class="bal">${J} ${Number(p[acar(p)]) || 0}</span><button data-x aria-label="Bağla">✕</button></div>
    <div class="tab">${[["satis","Satış"],["menim","Qanadlarım"],["tarix","Tarixçə"]].map(([k, a]) => `<button data-tab="${k}" class="${tab === k ? "on" : ""}">${a}</button>`).join("")}</div>
    <div class="boyuk"><b>${s.ad}</b>${gorunus(s)}<small>Profildə belə görünəcək</small></div>${alt}`;
  el.scrollTop = y;
}

function mesaj(t) {
  if (!el) return;
  const m = document.createElement("div");
  m.className = "msj"; m.textContent = t; el.appendChild(m);
  setTimeout(() => m.remove(), 2500);
}

let mesgul = false;
async function al(id) {
  if (!cari || !cari.docId || mesgul) return;
  const ref = doc(fsdb, "users", cari.docId);
  mesgul = true;
  try {
    if (qalan(id)) await updateDoc(ref, { aktivQanad: p.aktivQanad === id ? "" : id });
    else if (confirm(`${QIYMET} jetona ${GUN} günlük alınsın?`)) {
      await runTransaction(fsdb, async (tx) => {
        const d = (await tx.get(ref)).data() || {}, k = acar(d), v = Number(d[k]) || 0;
        if (v < QIYMET) throw new Error("az");
        const baza = Math.max((d.qanadlar || {})[id] || 0, Date.now());
        tx.update(ref, { [k]: v - QIYMET, ["qanadlar." + id]: baza + GUN * GUN_MS, aktivQanad: id,
          qanadTarix: arrayUnion({ id, qiymet: QIYMET, vaxt: Date.now() }) });
      });
    }
  } catch (e) {
    mesaj(e.message === "az" ? "Jeton çatmır" : "Xəta baş verdi, yenidən cəhd et");
  }
  mesgul = false;
}

document.addEventListener("qanad-ac", () => {
  el?.remove();
  el = document.createElement("div"); el.id = "qnd"; tab = "satis";
  document.body.appendChild(el);
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    const t = e.target, h = (s) => t.closest(s);
    if (h("[data-x]")) { el.remove(); el = null; return; }
    if (h("[data-geri]")) { el.remove(); el = null; setTimeout(() => document.getElementById("magazaBtn").click(), 50); return; }
    if (h("[data-hed]")) return mesaj("Hədiyyə etmək tezliklə olacaq");
    if (h("[data-al]")) return al(h("[data-al]").dataset.al);
    if (h("[data-tab]")) { tab = h("[data-tab]").dataset.tab; return ciz(); }
    if (h("[data-q]")) { sec = h("[data-q]").dataset.q; ciz(); }
  });
  ciz();
  cancelAnimationFrame(kadr); kadr = requestAnimationFrame(canlandir);
});

if (cari && cari.docId) onSnapshot(doc(fsdb, "users", cari.docId), (s) => { p = s.data() || {}; ciz(); });
