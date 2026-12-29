import { fsdb } from "../core/firebase.js";
import { cariOyuncu, toast } from "./yardimci.js";
import { doc, onSnapshot, runTransaction, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ===== Qiymətlər (jeton): gün -> qiymət =====
const QIYMET = { 7: 500, 30: 1000 };
const GUN_MS = 86400000;

const W = window.WingsV2;
const cari = cariOyuncu();
let p = {};

const aktivQanad = (d) => (d && d.qanadlar && d.qanadlar[d.aktivQanad] > Date.now() && W.has(d.aktivQanad) ? d.aktivQanad : null);
const var_mi = (key) => ((p.qanadlar && p.qanadlar[key]) || 0) > Date.now();
const jetonAcar = (d) => ["jeton", "jetons", "jetonlar", "coins", "coin", "tokens"].find((k) => d[k] !== undefined && d[k] !== "" && !isNaN(Number(d[k]))) || "jeton";

const css = document.createElement("style");
css.textContent = `
.qnd{position:fixed;inset:0;z-index:100000;background:rgba(20,8,30,.82);display:flex;align-items:center;justify-content:center;font-family:Roboto,Arial,sans-serif;color:#fff}
.qnd .pn{width:min(380px,94vw);max-height:92vh;overflow-y:auto;box-sizing:border-box;background:#2a1838;border-radius:20px;padding:14px;text-align:center}
.qnd .tor{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.qnd button{font-family:inherit;border:0;border-radius:12px;padding:11px;cursor:pointer}
.qnd .kart{background:#3b2550;color:#fff;padding:6px}
.qnd canvas{width:100%;display:block}
.qnd .al{width:100%;margin-top:8px;background:#f2c230;color:#2a1838;font-weight:700}
.qnd .bagla{margin-top:8px;background:none;color:#cbb8d8}`;
document.head.appendChild(css);

// 3:2 nisbətli kətanda qanad çəkir
function cek(canvas, scene, t) {
  const g = canvas.getContext("2d"), w = canvas.width, h = canvas.height, s = w / 330;
  g.clearRect(0, 0, w, h);
  W.draw2d(g, scene, t, w / 2, h * 0.56, s, "back");
  W.draw2d(g, scene, t, w / 2, h * 0.56, s, "front");
}

function pencere(html) {
  const d = document.createElement("div");
  d.className = "qnd";
  d.innerHTML = '<div class="pn">' + html + '<button class="bagla" type="button">Bağla</button></div>';
  document.body.appendChild(d);
  return d;
}

function siyahi() {
  const d = pencere('<h3>🪽 Qanadlar</h3><div class="tor"></div>');
  d.querySelector(".bagla").onclick = () => d.remove();
  // Qanad çoxdur: telefonu yormamaq üçün 12-12 göstərilir
  const daha = document.createElement("button");
  daha.className = "al";
  daha.type = "button";
  daha.textContent = "Daha çox";
  d.querySelector(".tor").after(daha);
  let say = 0;
  daha.onclick = () => {
    W.TYPES.slice(say, say + 12).forEach((q) => {
      const k = document.createElement("button");
      k.className = "kart";
      k.type = "button";
      k.innerHTML = '<canvas width="330" height="220"></canvas><span></span>';
      k.querySelector("span").textContent = q.name;
      k.onclick = () => etrafli(q);
      d.querySelector(".tor").appendChild(k);
      setTimeout(() => cek(k.querySelector("canvas"), W.scene(q.key, { seed: 7, dur: 99999 }), 3.1));
    });
    say += 12;
    if (say >= W.TYPES.length) daha.remove();
  };
  daha.onclick();
}

// Karta toxunanda açılan pəncərə
function etrafli(q) {
  const d = pencere('<canvas width="660" height="440"></canvas><h3></h3><p></p>' +
    Object.keys(QIYMET).map((g) => `<button class="al" type="button" data-g="${g}"></button>`).join("") +
    '<button class="al tax" type="button"></button>');
  d.querySelector("h3").textContent = q.name;
  const tax = d.querySelector(".tax");

  function yenile() {
    const bitir = (p.qanadlar && p.qanadlar[q.key]) || 0;
    d.querySelector("p").textContent = var_mi(q.key)
      ? Math.ceil((bitir - Date.now()) / GUN_MS) + " gün qalıb"
      : "Balans: " + (Number(p[jetonAcar(p)]) || 0) + " jeton";
    d.querySelectorAll("[data-g]").forEach((b) => {
      b.textContent = (var_mi(q.key) ? "Uzat: " : "Al: ") + b.dataset.g + " gün, " + QIYMET[b.dataset.g] + " jeton";
    });
    tax.style.display = var_mi(q.key) ? "" : "none";
    tax.textContent = p.aktivQanad === q.key ? "Çıxar" : "Tax";
  }

  let mesgul = false;
  async function emel(f) {
    if (mesgul) return;
    if (!cari || !cari.docId) return toast("Əvvəlcə hesaba daxil ol");
    mesgul = true;
    try { await f(doc(fsdb, "users", cari.docId)); }
    catch (e) { toast(e.message === "az" ? "Jeton çatmır" : "Xəta baş verdi"); }
    mesgul = false;
  }

  d.querySelectorAll("[data-g]").forEach((b) => {
    b.onclick = () => emel((ref) => runTransaction(fsdb, async (tx) => {
      const u = (await tx.get(ref)).data() || {};
      const ja = jetonAcar(u), balans = Number(u[ja]) || 0, qiymet = QIYMET[b.dataset.g];
      if (balans < qiymet) throw new Error("az");
      const baza = Math.max((u.qanadlar && u.qanadlar[q.key]) || 0, Date.now());
      tx.update(ref, { [ja]: balans - qiymet, ["qanadlar." + q.key]: baza + b.dataset.g * GUN_MS, aktivQanad: q.key });
    }));
  });
  tax.onclick = () => emel((ref) => updateDoc(ref, { aktivQanad: p.aktivQanad === q.key ? "" : q.key }));

  const scene = W.scene(q.key, { seed: 7, dur: 99999 }), canvas = d.querySelector("canvas"), start = performance.now();
  let raf;
  (function dovr(now) {
    cek(canvas, scene, Math.max(0, (now - start) / 1000));
    raf = requestAnimationFrame(dovr);
  })(start);

  document.addEventListener("qanad-deyisdi", yenile);
  d.querySelector(".bagla").onclick = () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("qanad-deyisdi", yenile);
    d.remove();
  };
  yenile();
}

if (cari && cari.docId) {
  onSnapshot(doc(fsdb, "users", cari.docId), (s) => {
    p = s.data() || {};
    document.dispatchEvent(new Event("qanad-deyisdi"));
  });
}
document.addEventListener("qanad-ac", siyahi);

// ===== Masada avatarın arxasında qanad =====
const yerler = new Map(); // .yer elementi -> { uid, dayan, scene, canvas }

function izle(yer) {
  const uid = yer.dataset.uid || "";
  const kohne = yerler.get(yer);
  if (kohne && kohne.uid === uid) return;
  if (kohne) { kohne.dayan(); kohne.canvas.remove(); yerler.delete(yer); }
  if (!uid) return;
  const canvas = document.createElement("canvas");
  canvas.width = 330;
  canvas.height = 220;
  canvas.style.cssText = "position:absolute;z-index:-1;pointer-events:none;display:none";
  yer.prepend(canvas);
  const qeyd = { uid, canvas, scene: null, key: null };
  qeyd.dayan = onSnapshot(doc(fsdb, "users", uid), (s) => {
    const key = aktivQanad(s.data());
    if (key === qeyd.key) return;
    qeyd.key = key;
    qeyd.scene = key ? W.scene(key, { seed: 7, dur: 99999 }) : null;
    canvas.style.display = key ? "" : "none";
  });
  yerler.set(yer, qeyd);
}

const masa = document.getElementById("masa");
if (masa) {
  const bax = () => masa.querySelectorAll(".yer").forEach(izle);
  new MutationObserver(bax).observe(masa, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-uid"] });
  bax();
  const start = performance.now();
  setInterval(() => {
    if (document.hidden) return;
    yerler.forEach((q, yer) => {
      const foto = yer.querySelector(".foto");
      if (!q.scene || !foto) return;
      const en = foto.offsetWidth * 2.6, hund = en * 2 / 3;
      q.canvas.style.width = en + "px";
      q.canvas.style.height = hund + "px";
      q.canvas.style.left = foto.offsetLeft + foto.offsetWidth / 2 - en / 2 + "px";
      q.canvas.style.top = foto.offsetTop + foto.offsetHeight / 2 - hund * 0.56 + "px";
      cek(q.canvas, q.scene, (performance.now() - start) / 1000);
    });
  }, 70);
}
