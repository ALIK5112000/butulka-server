import { fsdb } from "../core/firebase.js";
import { cariOyuncu } from "./yardimci.js";
import { doc, onSnapshot, runTransaction, updateDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// x, y, d: profil şəklinin mərkəzi və diametri (qanad şəklinin %-i ilə)
const QANADLAR = [
  { id: "flag_az", ad: "Azərbaycan qanadı", sekil: "images/magaza/qanad/azerbaycan.webp", tac: true, nisbet: "800/545", x: 50, y: 58, d: 21, qiymet: 5000, gun: 30 }
];
const J = '<img class="j" src="images/jeton.webp" alt="jeton">';
const cari = cariOyuncu();
let p = {}, sec = QANADLAR[0].id, el = null;

const jeton = () => Number(p.jeton ?? p.jetons ?? p.jetonlar ?? p.coins) || 0;
const temiz = (s) => String(s).replace(/"/g, "%22");
const PARILTI = [[10, 17], [23, 40], [31, 78], [69, 80], [78, 38], [91, 15], [50, 27]];

const gorunus = (q) => `<div class="gor" style="aspect-ratio:${q.nisbet}">
  <img class="qn sol" src="${q.sekil}" alt=""><img class="qn sag" src="${q.sekil}" alt=""><img class="qn orta" src="${q.sekil}" alt="">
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
#qnd .qn{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 58%}
#qnd .sol{clip-path:polygon(0.0% 0.0%,42.6% 0.0%,42.6% 24.4%,40.0% 45.6%,38.5% 57.6%,41.6% 71.2%,49.3% 84.8%,49.3% 100.0%,0.0% 100.0%);animation:qsol .5s cubic-bezier(.4,0,.6,1) infinite alternate}
#qnd .sag{clip-path:polygon(100.0% 0.0%,57.4% 0.0%,57.4% 24.4%,60.0% 45.6%,61.5% 57.6%,58.4% 71.2%,50.7% 84.8%,50.7% 100.0%,100.0% 100.0%);animation:qsag .5s cubic-bezier(.4,0,.6,1) infinite alternate}
#qnd .orta{clip-path:polygon(38.3% 22.9%,61.7% 22.9%,59.0% 44.0%,62.7% 51.3%,62.9% 63.7%,59.0% 73.5%,53.7% 79.9%,46.3% 79.9%,41.0% 73.5%,37.1% 63.7%,37.3% 51.3%,41.0% 44.0%)}
@keyframes qsol{to{transform:scaleX(.83) rotate(3deg)}}
@keyframes qsag{to{transform:scaleX(.83) rotate(-3deg)}}
#qnd .uz{position:absolute;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;object-fit:cover}
#qnd .gor i{position:absolute;font-style:normal;color:#fff;text-shadow:0 0 1.5vw #ffb300;animation:qpar 1.8s ease-in-out infinite}
@keyframes qpar{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
#qnd .tor{display:grid;grid-template-columns:1fr 1fr;gap:3vw}
#qnd .kart{background:#fff;border:.4vw solid #ff5d7a;border-radius:5vw;padding:2.5vw;display:flex;flex-direction:column;gap:2vw}
#qnd .msj{position:fixed;left:8vw;right:8vw;bottom:10vw;background:#222e;color:#fff;padding:3vw;border-radius:6vw;text-align:center}
@media (prefers-reduced-motion:reduce){#qnd .qn{animation:none!important}#qnd .gor i{display:none}}`;
document.head.appendChild(css);

function ciz() {
  if (!el) return;
  const s = QANADLAR.find((q) => q.id === sec);
  el.innerHTML = `<div class="bas"><button data-geri aria-label="Geri">‹</button><div><h2>Qanadlar</h2><small>Profil şəklinin arxasında</small></div><span class="bal">${J} ${jeton()}</span><button data-x aria-label="Bağla">✕</button></div>
    <div class="tab"><button class="on">Satış</button><button data-tez>Qanadlarım</button><button data-tez>Tarixçə</button></div>
    <div class="boyuk"><b>${s.ad}</b>${gorunus(s)}<small>Profildə belə görünəcək</small></div>
    <div class="tor">${QANADLAR.map((q) => `<div class="kart" data-q="${q.id}">${gorunus(q)}<b>${q.ad}</b>
      <span>${q.gun} gün ${J} <b>${q.qiymet.toLocaleString("de-DE")}</b></span>
      <button class="al" data-al="${q.id}">${qalan(q.id) ? (p.aktivQanad === q.id ? "Çıxar" : "Tax") : "Özüm üçün al"}</button><button data-tez>🎁 Hədiyyə et</button></div>`).join("")}</div>`;
}

const qalan = (id) => Math.max(0, Math.ceil((((p.qanadlar || {})[id] || 0) - Date.now()) / 86400000));
let mesgul = false;
async function al(id) {
  if (!cari || !cari.docId || mesgul) return;
  const q = QANADLAR.find((x) => x.id === id), ref = doc(fsdb, "users", cari.docId);
  mesgul = true;
  try {
    if (qalan(id)) await updateDoc(ref, { aktivQanad: p.aktivQanad === id ? "" : id });
    else if (confirm(`${q.qiymet} jetona ${q.gun} günlük alınsın?`)) {
      await runTransaction(fsdb, async (tx) => {
        const d = (await tx.get(ref)).data() || {};
        const k = ["jeton", "jetons", "jetonlar", "coins"].find((a) => d[a] !== undefined) || "jeton";
        const v = Number(d[k]) || 0;
        if (v < q.qiymet) throw new Error("az");
        tx.update(ref, { [k]: v - q.qiymet, ["qanadlar." + id]: Date.now() + q.gun * 86400000, aktivQanad: id,
          qanadTarix: arrayUnion({ id, qiymet: q.qiymet, vaxt: Date.now() }) });
      });
    }
  } catch (e) {
    mesaj(e.message === "az" ? "Jeton çatmır" : "Xəta baş verdi, yenidən cəhd et");
  }
  mesgul = false;
}

function mesaj(t) {
  if (!el) return;
  const m = document.createElement("div");
  m.className = "msj"; m.textContent = t; el.appendChild(m);
  setTimeout(() => m.remove(), 2000);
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
    if (h("[data-al]")) return al(h("[data-al]").dataset.al);
    if (h("[data-tez]")) mesaj("Tezliklə");
  });
  ciz();
});

// ===== MASA: qanadın biri şəklin solundan, biri sağından çıxır, tac üstündə =====
// Sınaq: oyun.html?qanadtest=1 — qanad yalnız sənin ekranında hamıda görünür
const SINAQ = new URLSearchParams(location.search).has("qanadtest");
const izlenen = new Map();                          // uid -> { d: users sənədi }
function aktiv(uid) {
  if (SINAQ) return QANADLAR[0];
  const d = izlenen.get(uid).d, q = d && QANADLAR.find((x) => x.id === d.aktivQanad);
  return q && ((d.qanadlar || {})[q.id] || 0) > Date.now() ? q : null;
}
function masaYoxla() {
  document.querySelectorAll("#masa .yer").forEach((yer) => {
    const uid = yer.classList.contains("dolu") && yer._oyuncu && String(yer._oyuncu.uid);
    if (uid && !izlenen.has(uid)) {
      const x = { d: null };
      izlenen.set(uid, x);
      onSnapshot(doc(fsdb, "users", uid), (s) => { x.d = s.data(); masaYoxla(); }, () => {});
    }
    const q = uid ? aktiv(uid) : null, acar = q ? uid + ":" + q.id : "";
    if ((yer.dataset.qanad || "") === acar && (!q || yer.querySelector(".mq"))) return;
    yer.querySelectorAll(".mq").forEach((x) => x.remove());
    yer.dataset.qanad = acar;
    if (!q) return;
    for (const t of q.tac ? ["sol", "sag", "tac"] : ["sol", "sag"]) {
      const w = document.createElement("span");
      w.className = "mq mq-" + t;
      w.innerHTML = `<img src="${q.sekil}" alt="">`;
      yer.appendChild(w);
    }
  });
}
setInterval(masaYoxla, 500);

const masaCss = document.createElement("style");
masaCss.textContent = `
#masa .yer{isolation:isolate}
.mq{position:absolute;pointer-events:none;width:25.3vw;height:17.2vw;top:-2vw}
.mq img{display:block;width:100%;height:100%;transform-origin:50% 58%}
.mq-sol{z-index:-1;left:-9.0vw;animation:mqsol .7s ease-out}
.mq-sag{z-index:-1;left:0.7vw;animation:mqsag .7s ease-out}
.mq-sol img{clip-path:polygon(0.0% 0.0%,42.6% 0.0%,42.6% 24.4%,40.0% 45.6%,38.5% 57.6%,41.6% 71.2%,49.3% 84.8%,49.3% 100.0%,0.0% 100.0%);animation:mqc1 .5s ease-in-out infinite alternate}
.mq-sag img{clip-path:polygon(100.0% 0.0%,57.4% 0.0%,57.4% 24.4%,60.0% 45.6%,61.5% 57.6%,58.4% 71.2%,50.7% 84.8%,50.7% 100.0%,100.0% 100.0%);animation:mqc2 .5s ease-in-out infinite alternate}
.mq-tac{z-index:5;width:46.8vw;height:31.8vw;left:-14.9vw;top:-12.4vw;animation:mqtac .7s ease-out}
.mq-tac img{clip-path:polygon(38.3% 22.2%,61.7% 22.2%,59.4% 44.0%,40.6% 44.0%)}
@keyframes mqsol{from{transform:translateX(9vw);opacity:0}}
@keyframes mqsag{from{transform:translateX(-9vw);opacity:0}}
@keyframes mqtac{from{transform:translateY(-4vw);opacity:0}}
@keyframes mqc1{to{transform:scaleX(.9) rotate(3deg)}}
@keyframes mqc2{to{transform:scaleX(.9) rotate(-3deg)}}
@media (prefers-reduced-motion:reduce){.mq,.mq img{animation:none!important}}`;
document.head.appendChild(masaCss);

if (cari && cari.docId) onSnapshot(doc(fsdb, "users", cari.docId), (s) => { p = s.data() || {}; ciz(); });
