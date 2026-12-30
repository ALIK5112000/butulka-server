import { fsdb } from "../core/firebase.js";
import { cariOyuncu } from "./yardimci.js";
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// 1-ci addım: yalnız pəncərə. Alış və masa sonrakı addımlarda.
// x, y, d: profil şəklinin mərkəzi və diametri (qanad şəklinin %-i ilə)
const QANADLAR = [
  { id: "flag_az", ad: "Azərbaycan qanadı", sekil: "images/magaza/qanad/azerbaycan.webp", nisbet: "800/545", x: 50, y: 58, d: 21, qiymet: 5000, gun: 30 }
];
const J = '<img class="j" src="images/jeton.webp" alt="jeton">';
const cari = cariOyuncu();
let p = {}, sec = QANADLAR[0].id, el = null;

const jeton = () => Number(p.jeton ?? p.jetons ?? p.jetonlar ?? p.coins) || 0;
const temiz = (s) => String(s).replace(/"/g, "%22");
const PARILTI = [[10, 17], [23, 40], [31, 78], [69, 80], [78, 38], [91, 15], [50, 27]];

const gorunus = (q) => `<div class="gor" style="aspect-ratio:${q.nisbet}">
  <img class="qn" style="transform-origin:${q.x}% ${q.y}%" src="${q.sekil}" alt="">
  <img class="uz" style="left:${q.x}%;top:${q.y}%;width:${q.d}%" src="${temiz(p.avatar || "images/avatar/nophoto.svg")}" alt="">
  ${PARILTI.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:-${i * 0.45}s">✦</i>`).join("")}</div>`;

const css = document.createElement("style");
css.textContent = `
#qnd{position:fixed;inset:0;z-index:99991;overflow-y:auto;padding:4vw 4vw 10vw;background:linear-gradient(#fff3e4,#f8ebfa);font:4vw Roboto,Arial,sans-serif;color:#42213d}
#qnd *{box-sizing:border-box}
#qnd button{font:inherit;font-weight:700;color:inherit;background:#fff;border:.3vw solid #f3cfe0;border-radius:4vw;padding:3vw}
#qnd .bas{display:flex;align-items:center;gap:3vw}
#qnd .bas div{flex:1}#qnd h2{margin:0;font-size:6vw;color:#8b1e58}#qnd small{font-size:3vw}
#qnd .bas button{width:11vw;height:11vw;padding:0;border-radius:50%;font-size:6vw}
#qnd .bal{background:#fff;border-radius:9vw;padding:2.5vw 3vw;font-weight:700}
#qnd .j{width:1.3em;height:1.3em;vertical-align:-.3em}
#qnd .tab{display:flex;gap:2vw;margin:4vw 0}#qnd .tab button{flex:1;padding:3.5vw 1vw}
#qnd button.on,#qnd button.al{background:linear-gradient(#ffdc7a,#e6a823);border-color:#e6a823;color:#2b1608}
#qnd .boyuk{background:#f3e6fb;border-radius:6vw;text-align:center;padding:3vw 1vw;margin-bottom:4vw}
#qnd .gor{position:relative;width:100%;background:radial-gradient(circle,#bcdcff,transparent 68%)}
#qnd .qn{position:absolute;inset:0;width:100%;height:100%;animation:qyel 2.2s ease-in-out infinite}
#qnd .uz{position:absolute;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;object-fit:cover}
#qnd .gor i{position:absolute;font-style:normal;color:#fff;text-shadow:0 0 1.5vw #ffb300;animation:qpar 1.8s ease-in-out infinite}
@keyframes qyel{0%,100%{transform:scale(1,1)}50%{transform:scale(1.035,.99)}}
@keyframes qpar{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
#qnd .tor{display:grid;grid-template-columns:1fr 1fr;gap:3vw}
#qnd .kart{background:#fff;border:.4vw solid #ff5d7a;border-radius:5vw;padding:2.5vw;display:flex;flex-direction:column;gap:2vw}
#qnd .msj{position:fixed;left:8vw;right:8vw;bottom:10vw;background:#222e;color:#fff;padding:3vw;border-radius:6vw;text-align:center}
@media (prefers-reduced-motion:reduce){#qnd .qn{animation:none}#qnd .gor i{display:none}}`;
document.head.appendChild(css);

function ciz() {
  if (!el) return;
  const s = QANADLAR.find((q) => q.id === sec);
  el.innerHTML = `<div class="bas"><button data-geri aria-label="Geri">‹</button><div><h2>Qanadlar</h2><small>Profil şəklinin arxasında</small></div><span class="bal">${J} ${jeton()}</span><button data-x aria-label="Bağla">✕</button></div>
    <div class="tab"><button class="on">Satış</button><button data-tez>Qanadlarım</button><button data-tez>Tarixçə</button></div>
    <div class="boyuk"><b>${s.ad}</b>${gorunus(s)}<small>Profildə belə görünəcək</small></div>
    <div class="tor">${QANADLAR.map((q) => `<div class="kart" data-q="${q.id}">${gorunus(q)}<b>${q.ad}</b>
      <span>${q.gun} gün ${J} <b>${q.qiymet.toLocaleString("de-DE")}</b></span>
      <button class="al" data-tez>Özüm üçün al</button><button data-tez>🎁 Hədiyyə et</button></div>`).join("")}</div>`;
}

function bagla() { el?.remove(); el = null; }

document.addEventListener("qanad-ac", () => {
  bagla();
  el = document.createElement("div"); el.id = "qnd";
  document.body.appendChild(el);
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    const h = (s) => e.target.closest(s);
    if (h("[data-x]")) return bagla();
    if (h("[data-geri]")) { bagla(); setTimeout(() => document.getElementById("magazaBtn").click(), 50); return; }
    if (h("[data-tez]")) {
      const m = document.createElement("div");
      m.className = "msj"; m.textContent = "Növbəti addımda qoşulacaq";
      el.appendChild(m); setTimeout(() => m.remove(), 2000);
    }
  });
  ciz();
});

if (cari && cari.docId) onSnapshot(doc(fsdb, "users", cari.docId), (s) => { p = s.data() || {}; ciz(); });
