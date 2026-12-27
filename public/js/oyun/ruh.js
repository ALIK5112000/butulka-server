// RUH MODU: icazəli admin/moderator masanı görünmədən izləyir, susdurur və xəbərdarlıq edir
import { rtdb, fsdb } from "../core/firebase.js";
import { ref, set, get, remove, push, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { doc, getDoc, onSnapshot, updateDoc, addDoc, collection } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MAIN_ADMIN_DOC = "ErC7uig5zDYVzXPQpal2";
const user = JSON.parse(localStorage.getItem("currentUser") || "null");
const masa = new URLSearchParams(location.search).get("masa") || "511";
const aktiv = () => localStorage.getItem("ruhModu") === "1";
let men = null, dug = null, qutu = null;

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const qeyd = (is, kime = "") => addDoc(collection(fsdb, "ruh_log"), { kim: men.username || "", is, kime, masa, vaxt: Date.now() }).catch(() => {});

// Rejim yükləmə ekranı olmadan, yerindəcə dəyişir
async function rejim(ac) {
  await updateDoc(doc(fsdb, "users", user.docId), { gizli: ac }).catch(() => {});
  ac ? localStorage.setItem("ruhModu", "1") : localStorage.removeItem("ruhModu");
  stil();
  window.dispatchEvent(new CustomEvent("ruhDeyisdi"));   // masa.js və dostlar.js dinləyir
  if (dug) ciz();
  qeyd(ac ? "Ruh modunu açdı" : "Ruh modunu bağladı");
}

// Ruh ikən yazmaq və hədiyyə atmaq olmur (görünməsin deyə)
function stil() {
  let st = document.getElementById("ruhStil");
  if (!st) { st = document.createElement("style"); st.id = "ruhStil"; document.head.appendChild(st); }
  st.textContent = aktiv() ? "#yazBar,#musiqiPanel,#smayPanel,#dugmeler,#ramkaAc{display:none!important}#klipAvatarQutu{pointer-events:none!important}" : "";
}
["click", "pointerdown", "pointerup", "touchstart", "touchend"].forEach(tip =>
  window.addEventListener(tip, (e) => {
    if (!aktiv() || !e.target.closest || !e.target.closest("#masa, #mesajlar")) return;
    e.stopPropagation();
    if (tip !== "click") return;
    e.preventDefault();
    const el = e.target.closest("[data-uid]");
    if (el && el.dataset.uid !== user.docId) kart(el.dataset.uid);
  }, true));

const MUDDET_SUS = [["3 saat", 3], ["1 gün", 24], ["7 gün", 168]];
const MUDDET_BAN = [["1 gün", 24], ["7 gün", 168], ["Daimi", 0]];

const IKONLAR = {
  adam: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.5 19c1-2.5 3-3.5 5.5-3.5s4.500 1 5.5 3.5"/>',
  qelem: '<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 013 3L8 19z"/>',
  sessiz: '<path d="M11 5L6 9H3v6h3l5 4zM16 9l5 6M21 9l-5 6"/>',
  ses: '<path d="M11 5L6 9H3v6h3l5 4zM15.500 8.500a5 5 0 010 7M18.500 5.500a9 9 0 010 13"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.600 5.600l12.800 12.800"/>',
  kilid: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.500-2"/>',
  cixis: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  xeber: '<path d="M12 4L2.500 20h19zM12 10v4M12 17.500v.01"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const ikon = (ad, reng = "currentColor") => `<svg viewBox="0 0 24 24" fill="none" stroke="${reng}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IKONLAR[ad]}</svg>`;

const KART_STIL = `
#ruhKart{position:fixed;left:4vw;right:4vw;top:15%;max-width:420px;margin:0 auto;max-height:80%;overflow-y:auto;z-index:99999;box-sizing:border-box;padding:16px;background:rgba(249,247,243,.97);color:#172033;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.28);font-size:14px;text-align:left}
#ruhKart[hidden]{display:none}
#ruhKart *{box-sizing:border-box}
#ruhKart svg{width:16px;height:16px;flex:none}
#ruhKart .rk-bas,#ruhKart .rk-ad{display:flex;align-items:center;gap:7px;font-weight:700}
#ruhKart .rk-bas{font-size:15.5px}
#ruhKart .rk-ad{margin-top:12px}
#ruhKart .rk-sebeb{display:flex;align-items:center;gap:8px;margin:12px 0 0;padding:0 12px;height:36px;border:1px solid #d8dde6;border-radius:10px;background:#fbfbfc;color:#64748b}
#ruhKart input{flex:1;min-width:0;width:auto;height:100%;margin:0;padding:0;border:0;outline:0;background:none;color:#172033;font:inherit}
#ruhKart .rk-sebeb:focus-within{border-color:#64748b}
#ruhKart .rk-sira{display:flex;gap:8px;margin-top:8px}
#ruhKart button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;height:36px;margin:0;padding:0 4px;border:1px solid #cbd2dd;border-radius:10px;background:#f1f2f4;color:#172033;font:500 14px/1 inherit;font-family:inherit;white-space:nowrap;box-shadow:none}
#ruhKart button:active{background:#e2e5ea}
#ruhKart button.rk-yasil{flex:1.3;border-color:#0f9b7a;color:#047857}
`;

// Oyunçuya toxunanda açılan moderasiya pəncərəsi
async function kart(uid) {
  const s = await getDoc(doc(fsdb, "users", uid));
  const p = s.data() || {};
  const dugmeler = (is, l) => l.map(([ad, saat]) => `<button data-is="${is}" data-saat="${saat}">${ad}</button>`).join("");
  qutu.innerHTML = `<div class="rk-bas">${ikon("adam")}<span>${esc(p.username)} · ID ${esc(p.customId || p.id)}</span></div>
    <label class="rk-sebeb">${ikon("qelem")}<input id="ruhSebeb" placeholder="Səbəb yazın..." maxlength="100"></label>
    <div class="rk-ad">${ikon("sessiz")}Susdur</div>
    <div class="rk-sira">${dugmeler("sus", MUDDET_SUS)}<button data-is="ac" class="rk-yasil">${ikon("ses")}Səsi aç</button></div>
    <div class="rk-ad">${ikon("ban", "#dc2626")}Ban</div>
    <div class="rk-sira">${dugmeler("ban", MUDDET_BAN)}</div>
    <div class="rk-sira"><button data-is="banac">${ikon("kilid", "#059669")}Banı aç</button></div>
    <div class="rk-sira"><button data-is="kick">${ikon("cixis", "#dc2626")}Masadan çıxar</button><button data-is="xeber">${ikon("xeber", "#d97706")}Xəbərdarlıq</button></div>
    <div class="rk-sira"><button data-is="bagla">${ikon("x")}Bağla</button></div>`;
  qutu.dataset.uid = uid;
  qutu.dataset.ad = p.username || "Oyunçu";
  qutu.hidden = false;
}

const chata = (metn) => push(ref(rtdb, `masalar/${masa}/chat`), { isAdminBroadcast: true, ad: "Admin", metn, vaxt: serverTimestamp() });

async function emel(is, saat) {
  const uid = qutu.dataset.uid, ad = qutu.dataset.ad;
  if (is === "bagla") { qutu.hidden = true; return; }
  if (uid === MAIN_ADMIN_DOC) return alert("Baş adminə toxunmaq olmaz.");
  const sebeb = document.getElementById("ruhSebeb").value.trim();
  const muddet = saat ? (saat < 24 ? saat + " saat" : saat / 24 + " gün") : "daimi";
  const istifadeci = doc(fsdb, "users", uid);
  try {
    if (is === "banac") {
      await updateDoc(istifadeci, { blockedUntil: 0, banned: false, banQeyd: null, silinib: null });
    } else if (is === "xeber") {
      await chata(`⚠️ ${ad}: ${sebeb || "Qaydalara riayət edin!"}`);
    } else if (is === "sus") {
      await updateDoc(istifadeci, { mutedUntil: Date.now() + saat * 3600000 });
    } else if (is === "ac") {
      await updateDoc(istifadeci, { mutedUntil: 0 });
    } else {
      if (!confirm(`${ad}: ${is === "ban" ? muddet + " ban" : "masadan çıxarılsın"}?`)) return;
      if (is === "ban") await updateDoc(istifadeci, { banned: !saat, blockedUntil: saat ? Date.now() + saat * 3600000 : 0, banQeyd: { vaxt: Date.now(), kim: men.username || "", sebeb } });
      const yerler = (await get(ref(rtdb, `masalar/${masa}/oturacaqlar`))).val() || {};
      for (const k in yerler) if (yerler[k] && String(yerler[k].uid) === uid) await remove(ref(rtdb, `masalar/${masa}/oturacaqlar/${k}`));
      // hədiyyə, öpüş sayğacı və masadakı izlər də silinsin
      for (const yol of ["opus", "yigim", "hediyyeYapisan", "ayrilma"]) await remove(ref(rtdb, `masalar/${masa}/${yol}/${uid}`)).catch(() => {});
      await remove(ref(rtdb, `prezans/${uid}`)).catch(() => {});
      if (is === "kick") await set(ref(rtdb, `sistem/kick/${uid}`), Date.now());
    }
    const adlar = { xeber: "Xəbərdarlıq", sus: muddet + " susdurdu", ac: "Səsini açdı", banac: "Banı açdı", ban: muddet + " ban etdi", kick: "Masadan çıxardı" };
    await qeyd(adlar[is] + (sebeb ? " (" + sebeb + ")" : ""), ad);
    qutu.hidden = true;
    alert(`✅ ${ad}: ${adlar[is]}`);
  } catch (e) { alert("Xəta: " + e.message); }
}

function ciz() {
  dug.textContent = aktiv() ? "👻 Ruh" : "👻";
  dug.style.background = aktiv() ? "#7c3aed" : "rgba(0,0,0,.55)";
  qutu.hidden = true;
}

function qur() {
  if (dug) return;
  dug = document.createElement("button");
  dug.style.cssText = "position:fixed;right:2vw;top:45%;z-index:99999;border:0;border-radius:20px;padding:9px 12px;font-weight:700;color:#fff;";
  qutu = document.createElement("div");
  qutu.id = "ruhKart";
  const kartStil = document.createElement("style");
  kartStil.textContent = KART_STIL;
  document.head.appendChild(kartStil);
  document.body.append(dug, qutu);
  ciz();
  dug.onclick = () => rejim(!aktiv());
  qutu.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) emel(b.dataset.is, Number(b.dataset.saat || 0));
  });
}

if (user && user.docId) {
  stil();
  onSnapshot(doc(fsdb, "users", user.docId), async (s) => {
    men = s.data() || {};
    if (men.banned || Number(men.blockedUntil) > Date.now()) {
      if (window.__banli) return;
      window.__banli = true;      // masa.js yenidən oturtmasın
      window.__masaCixir = true;
      await Promise.race([window.masadanCix?.(), new Promise(r => setTimeout(r, 3000))]).catch(() => {});
      location.replace("profil.html?ban=1");
      return;
    }
    const icaze = user.docId === MAIN_ADMIN_DOC || men.isAdmin === true || men.role === "admin" || (men.ruhIcaze === true && men.role !== "mod");   // mod ruh moduna girə bilməz
    if (icaze) qur();
    else if (aktiv()) rejim(false).catch(() => {});   // icazə geri alınıb
  });
}
