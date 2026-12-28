/* id-satis.js - Mağazadakı "Xüsusi ID" pəncərəsi: ID stili və ID nömrəsi / adı satışı.
   users/{uid}: customId = alınan ID, idStil = aktiv stil, idStiller = alınmış stillər. */
import { fsdb } from "../core/firebase.js";
import { cariOyuncu } from "./yardimci.js";
import { doc, collection, getDocs, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const J = '<img class="j" src="images/jeton.webp" alt="jeton">';
const num = v => Number(v) || 0;
const fmt = n => String(Math.floor(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const norm = s => String(s ?? "").trim().replace(/[İIı]/g, "i").toLowerCase();
const QADAGAN = ["admin", "adminka", "mod"];
/* sahibin ayırdığı ID-lər (böyük-kiçik hərf fərq etmir) */
const AYRILAN = ["alik", "alik511", "aygun"];

/* yazılan ID-nin qiyməti (öndəki sıfırlar sayılmır: 07 = tək rəqəmli) */
function qiymetle(v) {
  if (!v) return {};
  if (QADAGAN.includes(norm(v)) || AYRILAN.includes(norm(v))) return { xeta: "❌ Bu ID satılmır" };
  if (/^\d+$/.test(v)) {
    const n = v.replace(/^0+/, "").length || 1;
    if (n > 4 || v.length > 6) return { xeta: "Ən çox 4 rəqəmli ID almaq olar" };
    return { qiymet: [25000, 15000, 7000, 4000][n - 1] };
  }
  if (!/^[A-ZƏÖÜĞIİŞÇ0-9]{2,12}$/.test(v)) return { xeta: "2-12 hərf və ya rəqəm yaz" };
  return { qiymet: 20000 };
}

const css = document.createElement("style");
css.textContent = `
#ids{position:fixed;inset:0;z-index:99995;display:flex;flex-direction:column;background:#f6f4f7;font-family:Roboto,Arial,sans-serif;color:#1c2238}
#ids *{box-sizing:border-box;font-family:inherit}
#ids button{color:inherit}
#ids .j{width:1.25em;height:1.25em;vertical-align:-.25em}
#ids header{display:flex;align-items:center;gap:2.5vw;padding:4vw}
#ids .yum{flex:none;width:11vw;height:11vw;border:0;border-radius:3.5vw;background:#fff;box-shadow:0 1vw 3vw #00000014;font-size:5.5vw;line-height:1}
#ids .ad{flex:1;min-width:0}
#ids h2{margin:0;font-size:5.4vw}
#ids header small{font-size:3vw;color:#6b7080}
#ids .bal{background:#fff;border-radius:6vw;padding:2.2vw 3.5vw;font-weight:800;font-size:3.8vw;box-shadow:0 1vw 3vw #00000014;white-space:nowrap}
#ids main{flex:1;overflow-y:auto;padding:0 4vw 10vw}
#ids .qutu{background:#fff;border-radius:4.5vw;padding:4vw;margin-bottom:4vw;box-shadow:0 1vw 4vw #0000000f}
#ids .menim{display:flex;align-items:center;gap:3vw;font-size:4vw;font-weight:700}
#ids .menim small{margin-left:auto;color:#6b7080;font-size:3.4vw}
#ids h3{margin:0 0 1vw;font-size:4.4vw}
#ids .izah{font-size:3vw;color:#5c6172}
#ids .bax{display:flex;justify-content:center;padding:4vw;margin:3vw 0;border-radius:3.5vw;background:#f1ece2;--idh:11vw}
#ids .tor{display:grid;grid-template-columns:1fr 1fr;gap:2.5vw}
#ids .st{display:flex;flex-direction:column;align-items:center;gap:1.5vw;padding:3vw 1vw;min-width:0;border:.4vw solid;border-radius:4vw;--idh:8.5vw}
#ids .st b{font-size:3.6vw}
#ids .st span.q{background:#ffffffcc;border-radius:5vw;padding:1vw 3vw;font-size:3vw}
#ids .st.aktiv{outline:.7vw solid #2fa35a}
#ids .standart{width:100%;margin-top:3vw;border:0;border-radius:3.5vw;background:#eeeaf2;padding:3vw;font-size:3.4vw;font-weight:700}
#ids input{width:100%;border:.3vw solid #dcd8e2;border-radius:3.5vw;padding:3.5vw;font-size:4vw;font-weight:700;background:#fff;color:#1c2238;text-transform:uppercase}
#ids input::placeholder{text-transform:none;font-weight:400;font-size:3.3vw}
#ids .netice{text-align:center;--idh:12vw}
#ids .netice .veziyyet{margin:3vw 0;font-size:3.8vw;font-weight:700}
#ids .al{width:100%;border:0;border-radius:3.5vw;padding:3.8vw;background:linear-gradient(#ffe08a,#e8a81f);font-weight:800;font-size:3.8vw}
#ids .qiymetler{display:grid;grid-template-columns:1fr 1fr;gap:2vw;margin-top:2vw}
#ids .qiymetler div{background:#fff;border-radius:3vw;padding:3vw;font-size:3vw}
#ids .qiymetler b{display:block;margin-top:1vw;font-size:3.6vw}`;
document.head.appendChild(css);

const RENG = {
  qizili: ["#fbf0d8", "#dcbd7c"], gumusu: ["#eceef1", "#b9bec6"], brilyant: ["#e2f3fc", "#9fd0ea"], qirmizi: ["#fbe3e4", "#de9a9e"],
  mavi: ["#e3ecfb", "#8fa9dc"], yasil: ["#e0f4e7", "#8fc8a4"], benovsheyi: ["#f2e3fb", "#c59ae0"], goyqurshagi: ["linear-gradient(135deg,#fde4ec,#fdf6d3,#ddf4e4,#dfeafd)", "#dcc7b4"]
};

let el = null, sondur = null, d = null, uid = null, mesgul = false;

const cariId = () => String(d?.customId || d?.id || "");
const idMetni = v => "ID " + v;

function bagla() {
  sondur?.(); sondur = null;
  el?.remove(); el = null; d = null;
}

/* balansdan çıxıb dəyişikliyi yazır */
function odeme(deyis) {
  const r = doc(fsdb, "users", uid);
  return runTransaction(fsdb, async tx => {
    const c = (await tx.get(r)).data() || {};
    const { qiymet, yaz } = deyis(c);
    if (num(c.jetons) < qiymet) throw new Error("YETMIR");
    tx.update(r, qiymet ? { ...yaz, jetons: num(c.jetons) - qiymet } : yaz);
  });
}

async function icra(is, ugur) {
  if (mesgul) return;
  mesgul = true;
  try {
    await is();
    alert(ugur);
  } catch (e) {
    console.error(e);
    alert(e.message === "YETMIR" ? "Jeton kifayət etmir" : e.message === "TUTULUB" ? "Bu ID artıq tutulub" : "Alınmadı, yenidən yoxla");
  }
  mesgul = false;
}

function stilSec(k) {
  const [ad, qiymet] = window.IdStil.STILLER[k];
  if (d.idStil === k) return;
  const var_ = (d.idStiller || []).includes(k);
  if (!var_ && num(d.jetons) < qiymet) return alert(`Jeton kifayət etmir. Daha ${fmt(qiymet - num(d.jetons))} jeton lazımdır`);
  if (!confirm(var_ ? `"${ad}" stili qoyulsun?` : `"${ad}" stili ${fmt(qiymet)} jetona alınsın?`)) return;
  icra(() => odeme(c => {
    const alinan = c.idStiller || [];
    return { qiymet: alinan.includes(k) ? 0 : qiymet, yaz: { idStil: k, idStiller: [...new Set([...alinan, k])] } };
  }), "Stil qoyuldu ✅");
}

/* ID başqasının adı, nömrəsi və ya ID-si olmamalıdır (giriş hər üçü ilə mümkündür) */
async function tutulub(v) {
  const q = norm(v);
  const s = await getDocs(collection(fsdb, "users"));
  return s.docs.some(x => x.id !== uid && [x.data().username, x.data().id, x.data().customId].some(a => norm(a) === q));
}

let yoxlama = 0;
async function yaz() {
  const v = el.querySelector("input").value.trim().toUpperCase();
  const n = el.querySelector(".netice"), no = ++yoxlama;
  const { qiymet, xeta } = qiymetle(v);
  if (!v) return void (n.innerHTML = "");
  n.innerHTML = `<span class="nisan"></span><div class="veziyyet">${xeta || "Yoxlanılır..."}</div>`;
  window.IdStil.ciz(n.querySelector(".nisan"), d.idStil || "gumusu", idMetni(v));
  if (xeta) return;
  await new Promise(r => setTimeout(r, 500)); /* yazıb qurtarmağı gözlə */
  if (no !== yoxlama || !el) return;
  let dolu;
  try { dolu = await tutulub(v); } catch (e) { console.error(e); }
  if (no !== yoxlama || !el) return;
  const z = n.querySelector(".veziyyet");
  if (dolu === undefined) return void (z.textContent = "Yoxlanmadı, yenidən yaz");
  if (dolu) return void (z.textContent = v === cariId() ? "Bu sənin ID-ndir" : "❌ Bu ID tutulub");
  z.innerHTML = `✅ Boşdur · ${J} ${fmt(qiymet)}`;
  n.insertAdjacentHTML("beforeend", `<button class="al" data-v="${v}">ID-ni al</button>`);
}

function idAl(v) {
  const { qiymet } = qiymetle(v);
  if (num(d.jetons) < qiymet) return alert(`Jeton kifayət etmir. Daha ${fmt(qiymet - num(d.jetons))} jeton lazımdır`);
  if (!confirm(`ID-n "${v}" olsun? Qiymət: ${fmt(qiymet)} jeton`)) return;
  icra(async () => {
    if (await tutulub(v)) throw new Error("TUTULUB");
    await odeme(() => ({ qiymet, yaz: { customId: v } }));
    const u = cariOyuncu();
    if (u) localStorage.setItem("currentUser", JSON.stringify({ ...u, customId: v }));
    el?.querySelector("input") && (el.querySelector("input").value = "", el.querySelector(".netice").innerHTML = "");
  }, "Yeni ID-n hazırdır ✅");
}

/* canlı hissələr (yazı xanası yenidən çəkilmir ki, klaviatura bağlanmasın) */
function ciz() {
  if (!el || !d) return;
  const S = window.IdStil, id = idMetni(cariId()), stil = d.idStil || "";
  el.querySelector(".bal").innerHTML = `${J} ${fmt(d.jetons)}`;
  S.ciz(el.querySelector(".menim .nisan"), stil || "qizili", id);
  el.querySelector(".menim small").textContent = d.customId ? "(xüsusi)" : "(daxili)";
  S.ciz(el.querySelector(".bax .nisan"), stil || "qizili", id);
  el.querySelector(".tor").innerHTML = Object.entries(S.STILLER).map(([k, [ad, q]]) => {
    const var_ = (d.idStiller || []).includes(k);
    return `<button class="st${stil === k ? " aktiv" : ""}" data-stil="${k}" style="background:${RENG[k][0]};border-color:${RENG[k][1]}">
      <span class="nisan"></span><b>${ad}</b><span class="q">${stil === k ? "✅ Aktivdir" : var_ ? "Səndə var" : `${J} ${fmt(q)} jeton`}</span></button>`;
  }).join("");
  el.querySelectorAll("[data-stil]").forEach(b => S.ciz(b.querySelector(".nisan"), b.dataset.stil, id));
  el.querySelector(".standart").hidden = !stil;
}

function ac() {
  uid = cariOyuncu()?.docId;
  if (!uid || el || !window.IdStil) return;
  el = document.createElement("div");
  el.id = "ids";
  el.innerHTML = `<header><button class="yum" data-geri aria-label="Geri">←</button>
    <div class="ad"><h2>ID Satışı ✨</h2><small>Birdəfəlik ödəniş • daimi</small></div>
    <span class="bal">${J}</span><button class="yum" data-bagla aria-label="Bağla">✕</button></header>
  <main>
    <div class="qutu menim">Sənin ID-n: <span class="nisan"></span><small></small></div>
    <div class="qutu"><h3>🎨 Premium ID rəngi ✨</h3><div class="izah">Rəngi seç, canlı bax - bir dəfə al, həmişəlik səndə qalır</div>
      <div class="bax"><span class="nisan"></span></div><div class="tor"></div>
      <button class="standart" data-standart hidden>Standart stilə qayıt</button></div>
    <div class="qutu"><input maxlength="12" autocomplete="off" placeholder="✏️ İstədiyin ID-ni yaz (1, 11, 511, 5555)"><div class="netice"></div></div>
    <h3>Qiymətlər</h3><div class="qiymetler">${[["Tək rəqəmli (1)", 25000], ["İki rəqəmli (11)", 15000], ["Üç rəqəmli (511)", 7000], ["Dörd rəqəmli (5555)", 4000], ["Xüsusi ad (ALIK)", 20000], ["Premium (ALIK511)", 20000]]
      .map(([a, q]) => `<div>${a}<b>${J} ${fmt(q)}</b></div>`).join("")}</div>
  </main>`;
  document.body.appendChild(el);

  el.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.closest("[data-bagla]")) return bagla();
    if (e.target.closest("[data-geri]")) { bagla(); return void document.getElementById("magazaBtn")?.click(); }
    if (!d) return;
    const s = e.target.closest("[data-stil]");
    if (s) return void stilSec(s.dataset.stil);
    if (e.target.closest("[data-standart]")) return void icra(() => odeme(() => ({ qiymet: 0, yaz: { idStil: "" } })), "Standart stil qoyuldu ✅");
    const a = e.target.closest(".al");
    if (a) idAl(a.dataset.v);
  });
  el.querySelector("input").addEventListener("input", () => d && yaz());

  sondur = onSnapshot(doc(fsdb, "users", uid), s => { d = s.data() || {}; ciz(); });
}

window.IdSatis = { ac };
