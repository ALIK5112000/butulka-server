/* meftun-kilid.js - Mağazadakı "Məftununu kilidlə" pəncərəsi.
   users/{uid}.meftunKilidi = bitmə vaxtı (ms). Bu vaxta qədər başqası bu oyunçuya məftun ola bilmir
   (yoxlama profile-modal.js -> meftunOl). */
import { fsdb } from "../core/firebase.js";
import { cariOyuncu } from "./yardimci.js";
import { doc, getDoc, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const QIYMET = { 30: 3000, 90: 7000 };
const GUN = 86400000;
const NOPHOTO = "images/avatar/nophoto.svg";
const JETON = '<img class="j" src="images/jeton.webp" alt="jeton">';
const QIFIL = '<svg viewBox="0 0 100 124"><path d="M27 58V34a23 23 0 0 1 46 0v24" fill="none" stroke="#8a5a12" stroke-width="14"/><path d="M27 58V34a23 23 0 0 1 46 0v24" fill="none" stroke="#f2c75c" stroke-width="9"/><path d="M50 120C22 100 5 84 5 66c0-13 10-22 22-22 10 0 19 6 23 14 4-8 13-14 23-14 12 0 22 9 22 22 0 18-17 34-45 54z" fill="#dc3545" stroke="#e9b54a" stroke-width="5" stroke-linejoin="round"/><ellipse cx="27" cy="61" rx="12" ry="7" transform="rotate(-35 27 61)" fill="#fff" opacity=".5"/><circle cx="50" cy="76" r="7" fill="#f2c75c"/><path d="M46 79h8l3 16H43z" fill="#f2c75c"/></svg>';

const num = v => Number(v) || 0;
const fmt = n => String(Math.floor(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vaxt = v => (v && v.toMillis) ? v.toMillis() : num(v);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tarix = ms => {
  const d = new Date(ms), s = x => String(x).padStart(2, "0");
  return `${s(d.getDate())}.${s(d.getMonth() + 1)}.${d.getFullYear()}, ${s(d.getHours())}:${s(d.getMinutes())}`;
};

const css = document.createElement("style");
css.textContent = `
#mkl{position:fixed;inset:0;z-index:99995;display:flex;flex-direction:column;background:linear-gradient(#fff3e4,#fbe9f4);font-family:Roboto,Arial,sans-serif;color:#431d3b}
#mkl *{box-sizing:border-box;font-family:inherit}
#mkl button{color:inherit}
#mkl .j{width:1.25em;height:1.25em;vertical-align:-.25em}
#mkl header{display:flex;align-items:center;gap:2.5vw;padding:4vw 3vw}
#mkl .yum{flex:none;width:11.5vw;height:11.5vw;border-radius:50%;border:.3vw solid #f8cfe0;background:#fff;font-size:6vw;line-height:1}
#mkl h2{flex:1;min-width:0;margin:0;font-size:4.6vw;color:#86204f}
#mkl .bal{border:.3vw solid #f8cfe0;background:#fff;border-radius:6vw;padding:2vw 3vw;font-weight:800;font-size:3.8vw;white-space:nowrap}
#mkl main{flex:1;overflow-y:auto;padding:0 3.5vw 8vw}
#mkl .kart{background:#fff;border:.6vw solid #ee7fa9;border-radius:4.5vw;padding:3.5vw}
#mkl .bas{display:flex;align-items:center;gap:2.5vw}
#mkl .dai{flex:none;width:12vw;height:12vw;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fdf0c4,#d6a84a)}
#mkl .dai svg{width:7.4vw}
#mkl h4{margin:0 0 1vw;font-size:4vw;color:#86204f}
#mkl .bas p{margin:0;font-size:3.2vw;line-height:1.5}
#mkl .kim{display:flex;align-items:center;gap:4vw;margin:4vw 0 3vw;padding:2.8vw;border:.3vw solid #f3c3d6;border-radius:4vw;background:#fbeaf1}
#mkl .kim img{flex:none;width:18.6vw;height:18.6vw;border-radius:3.5vw;object-fit:cover}
#mkl .kim span{display:block;font-size:3.3vw;color:#86204f;margin-bottom:1.5vw}
#mkl .kim b{font-size:4.6vw;word-break:break-word}
#mkl .sira{display:flex;gap:2vw;margin-bottom:2.2vw}
#mkl .alt{flex:1;border:.3vw solid #efd5df;border-radius:3.5vw;background:#fff;padding:2.6vw;font-weight:800;font-size:3.6vw}
#mkl .alt small{display:block;font-size:3vw;opacity:.8}
#mkl .alt.on{background:#fff8e2;border-color:#f6d365;color:#7a5a10}
#mkl .aktiv{width:100%;border:0;border-radius:3.5vw;padding:3.8vw;background:linear-gradient(#ffe08a,#e2ab3c);font-weight:800;font-size:3.6vw;color:#2e1708}
#mkl .donub{padding:3.5vw;border-radius:3.5vw;background:#fff8e2;color:#7a5a10;font-size:3.6vw;font-weight:700;text-align:center}
#mkl .pen{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:4.5vw;background:#4a1f4466}
#mkl .qutu{width:100%;max-height:100%;overflow-y:auto;background:#fff;border-radius:7vw;padding:5vw;text-align:center}
#mkl .qutu h4{font-size:4.6vw;margin-bottom:3vw;color:#431d3b}
#mkl .st{display:flex;justify-content:space-between;gap:3vw;padding:3.2vw 0;border-bottom:.3vw dashed #f3cfdc;font-size:3.6vw;text-align:left}
#mkl .st b{text-align:right;word-break:break-word}
#mkl .st.az b{color:#7c0f2a}
#mkl .qeyd{font-size:3.3vw;line-height:1.45;color:#7a5a10}
#mkl .qutu .sira{margin:0}
#mkl .qutu .sira button{flex:1;padding:3.8vw}
#mkl .qutu .aktiv:disabled{opacity:.5}`;
document.head.appendChild(css);

let el = null, sondur = null, d = null, uid = null, gun = 30;
let kim = null, kimUid = null;   // məftunun adı və şəkli (özü-özünə olanda oyunçunun özü)

function bagla() {
  sondur?.(); sondur = null;
  el?.remove(); el = null; d = null; kim = null; kimUid = null;
}

const ozu = () => !d.meftunUid || d.meftunUid === uid;

async function kimiYukle() {
  const h = ozu() ? uid : d.meftunUid;
  if (h === kimUid && kim) { if (ozu()) kim = d; return ciz(); }
  kimUid = h;
  if (ozu()) kim = d;
  else {
    kim = null; ciz();
    let x = {};
    try { x = (await getDoc(doc(fsdb, "users", h))).data() || {}; } catch (e) { console.error(e); }
    if (!el || kimUid !== h) return;
    kim = x;
  }
  ciz();
}

function ciz() {
  if (!el || !d) return;
  el.querySelector(".bal").innerHTML = JETON + " " + fmt(d.jetons);
  const bitis = vaxt(d.meftunKilidi), ad = kim ? (kim.username || "Oyunçu") : "...";
  el.querySelector("main").innerHTML = `<div class="kart">
    <div class="bas"><div class="dai">${QIFIL}</div><div><h4>Məftununu kilidlə</h4>
      <p>Sənə məftun olan sevdiyin insan profilində qalsın - başqası sənə məftun ola bilməz</p></div></div>
    <div class="kim"><img src="${esc((kim && kim.avatar) || NOPHOTO)}" alt="" onerror="this.onerror=null;this.src='${NOPHOTO}'">
      <div><span>${ozu() ? "Özün-özünə məftunsan" : "Sənin məftunun"}</span><b>${esc(ad)}</b></div></div>` +
    (bitis > Date.now()
      ? `<div class="donub">🔒 Kilidlidir. Bitir: ${tarix(bitis)}</div>`
      : `<div class="sira">${Object.entries(QIYMET).map(([g, q]) =>
          `<button class="alt${gun == g ? " on" : ""}" data-gun="${g}">${g} gün<small>${JETON} ${fmt(q)} jeton</small></button>`).join("")}</div>
         <button class="aktiv" data-aktiv ${kim ? "" : "disabled"}>🔒 Kilidə qoy · ${JETON} ${fmt(QIYMET[gun])} jeton</button>`) + `</div>`;
}

function tesdiqPenceresi() {
  const ozune = ozu(), meftunUid = d.meftunUid || null, g = gun;
  const ad = kim.username || "Oyunçu", qiymet = QIYMET[g], catmir = qiymet - num(d.jetons);
  const p = document.createElement("div");
  p.className = "pen";
  p.innerHTML = `<div class="qutu"><h4>🔒 Məftununu kilidlə</h4>
    <div class="st"><span>Məftunun</span><b>${esc(ad)}</b></div>
    <div class="st"><span>Müddət</span><b>${g} gün</b></div>
    <div class="st"><span>Bitir</span><b>${tarix(Date.now() + g * GUN)}</b></div>
    <div class="st"><span>Qiymət</span><b>${JETON} ${fmt(qiymet)} jeton</b></div>
    ${catmir > 0 ? `<div class="st az"><span>Jeton kifayət etmir</span><b>Daha lazımdır: ${JETON} ${fmt(catmir)} jeton</b></div>` : ""}
    <p class="qeyd">${ozune
      ? "Kilid müddətində özün-özünə məftun qalırsan, başqa heç kim sənə məftun ola bilməz."
      : "Kilid müddətində " + esc(ad) + " sənin məftunun qalır, başqa heç kim sənə məftun ola bilməz."}</p>
    <div class="sira"><button class="alt" data-legv>Ləğv et</button><button class="aktiv" data-tesdiq ${catmir > 0 ? "disabled" : ""}>Təsdiq et</button></div></div>`;
  el.appendChild(p);
  p.querySelector("[data-legv]").onclick = () => p.remove();
  p.querySelector("[data-tesdiq]").onclick = async e => {
    e.currentTarget.disabled = true;
    try {
      await kilidle(meftunUid, g);
      p.remove();
    } catch (err) {
      p.remove();
      alert(err.message === "YETMIR" ? "Jeton kifayət etmir"
        : err.message === "KILIDLI" ? "Məftunun artıq kilidlidir"
        : err.message === "DEYISDI" ? "Məftunun dəyişdi, yenidən yoxla" : "Alınmadı, yenidən yoxla");
      console.error(err);
    }
  };
}

function kilidle(meftunUid, g) {
  const r = doc(fsdb, "users", uid);
  return runTransaction(fsdb, async tx => {
    const c = (await tx.get(r)).data() || {};
    if (vaxt(c.meftunKilidi) > Date.now()) throw new Error("KILIDLI");
    if ((c.meftunUid || null) !== meftunUid) throw new Error("DEYISDI");
    if (num(c.jetons) < QIYMET[g]) throw new Error("YETMIR");
    tx.update(r, { jetons: num(c.jetons) - QIYMET[g], meftunKilidi: Date.now() + g * GUN });
  });
}

function ac() {
  uid = cariOyuncu()?.docId;
  if (!uid || el) return;
  gun = 30;
  el = document.createElement("div");
  el.id = "mkl";
  el.innerHTML = `<header><button class="yum" data-bagla aria-label="Geri">‹</button><h2>Məftun kilidləmə</h2>
    <span class="bal">${JETON}</span><button class="yum" data-bagla aria-label="Bağla">✕</button></header><main></main>`;
  document.body.appendChild(el);
  el.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.closest("[data-bagla]")) return bagla();
    const g = e.target.closest("[data-gun]");
    if (g) { gun = Number(g.dataset.gun); return ciz(); }
    if (e.target.closest("[data-aktiv]") && kim) tesdiqPenceresi();
  });
  sondur = onSnapshot(doc(fsdb, "users", uid), s => { d = s.data() || {}; kimiYukle(); });
}

window.MeftunKilid = { ac };
