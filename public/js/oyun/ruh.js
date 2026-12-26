// RUH MODU: icazəli admin/moderator masanı görünmədən izləyir, susdurur və xəbərdarlıq edir
import { rtdb, fsdb } from "../core/firebase.js";
import { ref, onValue, push, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { doc, onSnapshot, updateDoc, addDoc, collection } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MAIN_ADMIN_DOC = "ErC7uig5zDYVzXPQpal2";
const user = JSON.parse(localStorage.getItem("currentUser") || "null");
const masa = new URLSearchParams(location.search).get("masa") || "511";
const aktiv = () => localStorage.getItem("ruhModu") === "1";
let men = null, qutu = null, oturanlar = {};

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const qeyd = (is, kime = "") => addDoc(collection(fsdb, "ruh_log"), { kim: men.username || "", is, kime, masa, vaxt: Date.now() }).catch(() => {});

async function rejim(ac) {
  await updateDoc(doc(fsdb, "users", user.docId), { gizli: ac }).catch(() => {});
  ac ? localStorage.setItem("ruhModu", "1") : localStorage.removeItem("ruhModu");
  await qeyd(ac ? "Ruh modunu açdı" : "Ruh modunu bağladı");
  location.reload();
}

// Ruh ikən oyunda heç nəyə toxunmaq olmur (görünməsin deyə)
function bagla() {
  const st = document.createElement("style");
  st.textContent = "#yazBar,#musiqiPanel,#smayPanel,#dugmeler,#ramkaAc{display:none!important}#klipAvatarQutu{pointer-events:none!important}";
  document.head.appendChild(st);
  ["click", "pointerdown", "pointerup", "touchstart", "touchend"].forEach(tip =>
    window.addEventListener(tip, (e) => {
      if (e.target.closest && e.target.closest("#masa, #mesajlar")) { e.stopPropagation(); if (e.type === "click") e.preventDefault(); }
    }, true));
}

function siyahi() {
  const box = document.getElementById("ruhSiyahi");
  if (!box) return;
  box.innerHTML = Object.values(oturanlar).filter(p => p && p.uid).map(p => `
    <div style="display:flex;align-items:center;gap:6px;margin:6px 0;">
      <b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.ad)}</b>
      <button data-is="sus" data-uid="${esc(p.uid)}">🔇 1 gün</button>
      <button data-is="ac" data-uid="${esc(p.uid)}">🔊</button>
      <button data-is="xeber" data-uid="${esc(p.uid)}">⚠️</button>
    </div>`).join("") || "<div>Masada oyunçu yoxdur.</div>";
}

async function emel(is, uid) {
  const p = Object.values(oturanlar).find(o => o && String(o.uid) === uid);
  if (!p) return;
  try {
    if (is === "xeber") {
      const metn = prompt(`${p.ad} üçün xəbərdarlıq:`, "Qaydalara riayət edin!");
      if (!metn) return;
      await push(ref(rtdb, `masalar/${masa}/chat`), { isAdminBroadcast: true, ad: "Admin", metn: `⚠️ ${p.ad}: ${metn}`, vaxt: serverTimestamp() });
      await qeyd("Xəbərdarlıq: " + metn, p.ad);
    } else {
      await updateDoc(doc(fsdb, "users", uid), { mutedUntil: is === "sus" ? Date.now() + 86400000 : 0 });
      await qeyd(is === "sus" ? "1 gün susdurdu" : "Səsini açdı", p.ad);
      alert(is === "sus" ? `🔇 ${p.ad} 1 günlük susduruldu` : `🔊 ${p.ad} səsi açıldı`);
    }
  } catch (e) { alert("Xəta: " + e.message); }
}

function qur() {
  if (qutu) return;
  const dug = document.createElement("button");
  dug.textContent = aktiv() ? "👻 Ruh" : "👻";
  dug.style.cssText = "position:fixed;right:2vw;top:45%;z-index:99999;border:0;border-radius:20px;padding:9px 12px;font-weight:700;color:#fff;background:" + (aktiv() ? "#7c3aed" : "rgba(0,0,0,.55)");
  qutu = document.createElement("div");
  qutu.hidden = true;
  qutu.style.cssText = "position:fixed;left:4vw;right:4vw;top:18%;max-height:60%;overflow-y:auto;z-index:99999;background:#171a21;color:#fff;border:1px solid #2a2e38;border-radius:12px;padding:14px;font-size:14px;";
  qutu.innerHTML = aktiv()
    ? `<b>👻 Ruh modu · Masa ${esc(masa)}</b><div id="ruhSiyahi"></div>
       <div style="display:flex;gap:6px;margin:10px 0;"><input id="ruhMasa" type="number" placeholder="Masa №" style="flex:1;min-width:0;padding:8px;"><button id="ruhKec">Keç</button></div>
       <button id="ruhCix" style="width:100%;padding:10px;">👁️ Görünən rejimə qayıt</button>`
    : `<button id="ruhAc" style="width:100%;padding:10px;">👻 Ruh modunu aç</button>`;
  document.body.append(dug, qutu);
  dug.onclick = () => { qutu.hidden = !qutu.hidden; };
  qutu.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "ruhAc") rejim(true);
    else if (b.id === "ruhCix") rejim(false);
    else if (b.id === "ruhKec") {
      const n = document.getElementById("ruhMasa").value.trim();
      if (n) location.href = "oyun.html?masa=" + encodeURIComponent(n);
    } else if (b.dataset.is) emel(b.dataset.is, b.dataset.uid);
  });
  if (aktiv()) onValue(ref(rtdb, `masalar/${masa}/oturacaqlar`), (s) => { oturanlar = s.val() || {}; siyahi(); });
}

if (user && user.docId) {
  if (aktiv()) bagla();
  onSnapshot(doc(fsdb, "users", user.docId), (s) => {
    men = s.data() || {};
    const icaze = user.docId === MAIN_ADMIN_DOC || men.isAdmin === true || men.role === "admin" || men.ruhIcaze === true;
    if (icaze) qur();
    else if (aktiv()) rejim(false);   // icazə geri alınıb
  });
}
