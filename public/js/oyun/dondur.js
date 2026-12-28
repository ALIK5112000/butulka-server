/* dondur.js - Mağazadakı "Reytinqi dondur" pəncərəsi.
   users/{uid}.xalKilidi.{sahe} = bitmə vaxtı (ms). Bu vaxta qədər həmin xal dəyişmir, reytinqdə seçilən rəqəmlə görünür. */
import { fsdb } from "../core/firebase.js";
import { cariOyuncu } from "./yardimci.js";
import { doc, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const NOVLER = [
  { f: "kisses", ikon: "💋", ad: "Öpüş reytinqi" },
  { f: "music", ikon: "🎵", ad: "Musiqi reytinqi" },
  { f: "smiles", ikon: "😀", ad: "Smaylik reytinqi" },
  { f: "meftunQiymet", ikon: "💙", ad: "Məftunluq reytinqi" }
];
const KOHNE = { kisses: "freeze_kisses", music: "freeze_music", smiles: "freeze_smiles" };
const QIYMET = { 30: 3000, 90: 7000 };
const GUN = 86400000;

const num = v => Number(v) || 0;
const fmt = n => String(Math.floor(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vaxt = v => (v && v.toMillis) ? v.toMillis() : num(v) > 0 && num(v) < 1e12 ? num(v) * 1000 : num(v);
const tarix = ms => {
  const d = new Date(ms), s = x => String(x).padStart(2, "0");
  return `${s(d.getDate())}.${s(d.getMonth() + 1)}.${d.getFullYear()}, ${s(d.getHours())}:${s(d.getMinutes())}`;
};
const xal = (d, f) => f === "meftunQiymet" ? Math.max(1, num(d[f])) : num(d[f]);
/* adminin qoyduğu donma */
const adminBitis = (d, f) => Math.max(vaxt(d.dondurulmusXallar?.[f]), KOHNE[f] ? vaxt(d[KOHNE[f]]) : 0);
const kilidBitis = (d, f) => vaxt(d.xalKilidi?.[f]);

const css = document.createElement("style");
css.textContent = `
#dnd{position:fixed;inset:0;z-index:99995;display:flex;flex-direction:column;background:linear-gradient(#fff3e4,#f6ecff);font-family:Roboto,Arial,sans-serif;color:#431d3b}
#dnd *{box-sizing:border-box;font-family:inherit}
#dnd button{color:inherit}
#dnd header{display:flex;align-items:center;gap:2.5vw;padding:4vw 3vw}
#dnd .yum{flex:none;width:11.5vw;height:11.5vw;border-radius:50%;border:.3vw solid #f8cfe0;background:#fff;font-size:6vw;line-height:1}
#dnd h2{margin:0;font-size:5vw;color:#86204f}
#dnd header small{display:block;font-size:2.8vw}
#dnd header .ad{flex:1;min-width:0}
#dnd .bal{border:.3vw solid #f8cfe0;background:#fff;border-radius:6vw;padding:2vw 3vw;font-weight:800;font-size:3.8vw;white-space:nowrap}
#dnd main{flex:1;overflow-y:auto;padding:0 3.5vw 8vw}
#dnd .izah{border:.3vw solid #f8cfe0;border-radius:4.5vw;padding:3vw;margin-bottom:3vw;font-size:3.2vw;line-height:1.45;color:#6b5320}
#dnd .kart{background:#fff;border:.3vw solid #f8cfe0;border-radius:4.5vw;padding:3vw;margin-bottom:3vw}
#dnd .bas{display:flex;align-items:center;gap:2.5vw}
#dnd .dai{width:11.5vw;height:11.5vw;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:6vw;background:radial-gradient(circle at 35% 30%,#fdf0c4,#d6a84a)}
#dnd h4{margin:0;font-size:4vw;color:#86204f}
#dnd .hazir{font-size:3.3vw;color:#6b5320}
#dnd label{display:block;margin:2.5vw 0 1.5vw;font-size:3.3vw;color:#6b5320}
#dnd .sira{display:flex;gap:2vw;margin-bottom:2vw}
#dnd input{flex:1;min-width:0;border:.3vw solid #efd5df;border-radius:3.5vw;padding:3vw;font-size:4vw;font-weight:600;color:#431d3b;background:#fff}
#dnd .alt{border:.3vw solid #efd5df;border-radius:3.5vw;background:#fff;padding:2.5vw 3vw;font-weight:700;font-size:3.4vw}
#dnd .muddet{flex:1;font-size:3.6vw}
#dnd .muddet small{display:block;font-size:3vw;opacity:.8}
#dnd .muddet.on{background:#fff8e2;border-color:#f6d365;color:#7a5a10}
#dnd .aktiv{width:100%;border:0;border-radius:3.5vw;padding:3.6vw;background:linear-gradient(#ffe08a,#e8a81f);font-weight:800;font-size:3.5vw;color:#2e1708}
#dnd .donub{margin-top:2.5vw;padding:3vw;border-radius:3.5vw;background:#e8f5ff;color:#14557f;font-size:3.5vw;font-weight:700;text-align:center}
#dnd .pen{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:4vw;background:#4a1f4466}
#dnd .qutu{width:100%;max-height:100%;overflow-y:auto;background:#fff;border-radius:7vw;padding:5vw;text-align:center}
#dnd .qutu h4{font-size:4.6vw;margin-bottom:3vw;color:#431d3b}
#dnd .st{display:flex;justify-content:space-between;gap:3vw;padding:3vw 0;border-bottom:.3vw dashed #f3cfdc;font-size:3.5vw;text-align:left}
#dnd .st b{text-align:right}
#dnd .st.az b{color:#7c0f2a}
#dnd .qeyd{font-size:3.3vw;line-height:1.45;color:#7a5a10}
#dnd .qutu .sira{margin:0}
#dnd .qutu .sira button{flex:1;padding:3.8vw}
#dnd .qutu .aktiv:disabled{opacity:.5}`;
document.head.appendChild(css);

let el = null, sondur = null, d = null, uid = null, secim = {};

function bagla() {
  sondur?.(); sondur = null;
  el?.remove(); el = null; d = null;
}

function mesaj(t) {
  alert(t);
}

function kart({ f, ikon, ad }) {
  const s = secim[f] || (secim[f] = { gun: 30, deyer: null });
  const cari = xal(d, f);
  const kb = kilidBitis(d, f), ab = adminBitis(d, f);
  const bas = `<div class="kart" data-f="${f}"><div class="bas"><div class="dai">${ikon}</div><div><h4>${ad}</h4><div class="hazir">Hazırkı reytinq: <b>${fmt(cari)}</b></div></div></div>`;
  if (kb > Date.now()) return bas + `<div class="donub">❄️ Dondurulub. Bitir: ${tarix(kb)}</div></div>`;
  if (ab > Date.now()) return bas + `<div class="donub">❄️ Admin tərəfindən dondurulub. Bitir: ${tarix(ab)}</div></div>`;
  const deyer = s.deyer === null ? cari : s.deyer;
  return bas + `<label>Dondurulacaq rəqəm (0 - ${fmt(cari)})</label>
    <div class="sira"><input inputmode="numeric" value="${deyer}"><button class="alt" data-sifir>0-da dondur</button></div>
    <div class="sira">${Object.entries(QIYMET).map(([g, q]) =>
      `<button class="alt muddet${s.gun == g ? " on" : ""}" data-gun="${g}">${g} gün<small>🪙 ${fmt(q)} jeton</small></button>`).join("")}</div>
    <button class="aktiv" data-aktiv>❄️ Dondurmanı aktiv et · 🪙 ${fmt(QIYMET[s.gun])} jeton</button></div>`;
}

function ciz() {
  if (!el || !d) return;
  el.querySelector(".bal").textContent = "🪙 " + fmt(d.jetons);
  el.querySelector("main").innerHTML = `<div class="izah">Dondurma müddətində seçdiyin reytinqə xal yazılmır və sonradan da əlavə olunmur. Öpüş, musiqi, hədiyyə, smaylik və məftun olmaq normal işləyir.</div>` +
    NOVLER.map(kart).join("");
}

function tesdiqPenceresi(n) {
  const s = secim[n.f], cari = xal(d, n.f);
  const deyer = Math.min(cari, s.deyer === null ? cari : num(s.deyer));
  const gun = s.gun, qiymet = QIYMET[gun], catmir = qiymet - num(d.jetons);
  const p = document.createElement("div");
  p.className = "pen";
  p.innerHTML = `<div class="qutu"><h4>${n.ikon} ${n.ad}</h4>
    <div class="st"><span>Dondurulan rəqəm</span><b>❄️ ${fmt(deyer)}</b></div>
    <div class="st"><span>Müddət</span><b>${gun} gün</b></div>
    <div class="st"><span>Bitir</span><b>${tarix(Date.now() + gun * GUN)}</b></div>
    <div class="st"><span>Qiymət</span><b>🪙 ${fmt(qiymet)} jeton</b></div>
    ${catmir > 0 ? `<div class="st az"><span>Jeton kifayət etmir</span><b>Daha lazımdır: 🪙 ${fmt(catmir)} jeton</b></div>` : ""}
    <p class="qeyd">Dondurma müddətində bu reytinqə gələn xallar yazılmır və sonra geri qaytarılmır. Müddət bitəndə reytinq bu rəqəmdən davam edir.</p>
    <div class="sira"><button class="alt" data-legv>Ləğv et</button><button class="aktiv" data-tesdiq ${catmir > 0 ? "disabled" : ""}>Təsdiq et</button></div></div>`;
  el.appendChild(p);
  p.querySelector("[data-legv]").onclick = () => p.remove();
  p.querySelector("[data-tesdiq]").onclick = async e => {
    e.target.disabled = true;
    try {
      await al(n.f, deyer, gun);
      p.remove();
    } catch (err) {
      p.remove();
      mesaj(err.message === "YETMIR" ? "Jeton kifayət etmir" : err.message === "DONUB" ? "Bu reytinq artıq dondurulub" : "Alınmadı, yenidən yoxla");
      console.error(err);
    }
  };
}

function al(f, deyer, gun) {
  const r = doc(fsdb, "users", uid);
  return runTransaction(fsdb, async tx => {
    const c = (await tx.get(r)).data() || {};
    if (kilidBitis(c, f) > Date.now() || adminBitis(c, f) > Date.now()) throw new Error("DONUB");
    if (num(c.jetons) < QIYMET[gun]) throw new Error("YETMIR");
    tx.update(r, {
      jetons: num(c.jetons) - QIYMET[gun],
      [f]: Math.max(0, Math.min(deyer, xal(c, f))),
      ["xalKilidi." + f]: Date.now() + gun * GUN
    });
  });
}

function ac() {
  uid = cariOyuncu()?.docId;
  if (!uid || el) return;
  secim = {};
  el = document.createElement("div");
  el.id = "dnd";
  el.innerHTML = `<header><button class="yum" data-bagla aria-label="Geri">‹</button>
    <div class="ad"><h2>Reytinq dondurma</h2><small>Öpüş, musiqi, smaylik, məftunluq</small></div>
    <span class="bal">🪙</span><button class="yum" data-bagla aria-label="Bağla">✕</button></header><main></main>`;
  document.body.appendChild(el);

  el.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.closest("[data-bagla]")) return bagla();
    const k = e.target.closest(".kart");
    if (!k || !d) return;
    const n = NOVLER.find(x => x.f === k.dataset.f);
    if (e.target.closest("[data-sifir]")) { secim[n.f].deyer = 0; return ciz(); }
    const g = e.target.closest("[data-gun]");
    if (g) { secim[n.f].gun = Number(g.dataset.gun); return ciz(); }
    if (e.target.closest("[data-aktiv]")) tesdiqPenceresi(n);
  });
  el.addEventListener("input", e => {
    const f = e.target.closest(".kart").dataset.f;
    const t = e.target.value.replace(/\D/g, "");
    secim[f].deyer = t === "" ? null : Math.min(Number(t), xal(d, f));
    e.target.value = t === "" ? "" : secim[f].deyer;
  });

  sondur = onSnapshot(doc(fsdb, "users", uid), s => {
    d = s.data() || {};
    window.Xallar?.donmaYoxla(uid, d);   /* vaxtı bitmiş admin donmasını bərpa et */
    /* yazarkən klaviatura bağlanmasın */
    if (el?.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    ciz();
  });
}

window.ReytinqDondur = { ac };
