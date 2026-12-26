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

// Oyunçuya toxunanda açılan moderasiya pəncərəsi
async function kart(uid) {
  const s = await getDoc(doc(fsdb, "users", uid));
  const p = s.data() || {};
  const dugmeler = (is, l) => l.map(([ad, saat]) => `<button data-is="${is}" data-saat="${saat}" style="flex:1;padding:10px 4px;">${ad}</button>`).join("");
  qutu.innerHTML = `<b>${esc(p.username)}</b> · ID ${esc(p.customId || p.id)}
    <input id="ruhSebeb" placeholder="Səbəb" maxlength="100" style="width:100%;box-sizing:border-box;padding:8px;margin:10px 0;">
    <div>🔇 Susdur</div><div style="display:flex;gap:6px;margin:4px 0 8px;">${dugmeler("sus", MUDDET_SUS)}<button data-is="ac">🔊</button></div>
    <div>🚫 Ban</div><div style="display:flex;gap:6px;margin:4px 0 8px;">${dugmeler("ban", MUDDET_BAN)}</div>
    <div style="display:flex;gap:6px;"><button data-is="kick" style="flex:1;padding:10px;">🚪 Masadan çıxar</button><button data-is="xeber" style="flex:1;padding:10px;">⚠️ Xəbərdarlıq</button></div>
    <button data-is="bagla" style="width:100%;padding:8px;margin-top:10px;">✕ Bağla</button>`;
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
    if (is === "xeber") {
      await chata(`⚠️ ${ad}: ${sebeb || "Qaydalara riayət edin!"}`);
    } else if (is === "sus") {
      await updateDoc(istifadeci, { mutedUntil: Date.now() + saat * 3600000 });
    } else if (is === "ac") {
      await updateDoc(istifadeci, { mutedUntil: 0 });
    } else {
      if (!confirm(`${ad}: ${is === "ban" ? muddet + " ban" : "masadan çıxarılsın"}?`)) return;
      if (is === "ban") await updateDoc(istifadeci, saat ? { blockedUntil: Date.now() + saat * 3600000 } : { banned: true });
      const yerler = (await get(ref(rtdb, `masalar/${masa}/oturacaqlar`))).val() || {};
      for (const k in yerler) if (yerler[k] && String(yerler[k].uid) === uid) await remove(ref(rtdb, `masalar/${masa}/oturacaqlar/${k}`));
      if (is === "kick") await set(ref(rtdb, `sistem/kick/${uid}`), Date.now());
    }
    const adlar = { xeber: "Xəbərdarlıq", sus: muddet + " susdurdu", ac: "Səsini açdı", ban: muddet + " ban etdi", kick: "Masadan çıxardı" };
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
  qutu.style.cssText = "position:fixed;left:4vw;right:4vw;top:15%;max-height:70%;overflow-y:auto;z-index:99999;background:#171a21;color:#fff;border:1px solid #2a2e38;border-radius:12px;padding:14px;font-size:14px;";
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
  onSnapshot(doc(fsdb, "users", user.docId), (s) => {
    men = s.data() || {};
    if (Number(men.blockedUntil) > Date.now()) {
      alert("Admin tərəfindən müvəqqəti ban olunmusunuz!");
      location.replace("profil.html");
      return;
    }
    const icaze = user.docId === MAIN_ADMIN_DOC || men.isAdmin === true || men.role === "admin" || men.ruhIcaze === true;
    if (icaze) qur();
    else if (aktiv()) rejim(false).catch(() => {});   // icazə geri alınıb
  });
}
