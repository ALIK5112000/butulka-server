// Admin göndərən jeton/ürək bildirişi: oyun və ana səhifədə 2 saniyə görünür.
// Oyunçu saytda deyilsə, users sənədində gözləyir və daxil olanda göstərilir.
import { fsdb } from "./firebase.js";
import { doc, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const NOVLER = {
  hearts: { ad: "Bonus", ikon: "images/anasehife/ikon-urek.webp" },
  jetons: { ad: "Jeton", ikon: "images/anasehife/ikon-jeton.webp" }
};
const user = JSON.parse(localStorage.getItem("currentUser") || "null");
let gozleyen = null, mesgul = false;

function goster(sahe, say) {
  return new Promise((bitdi) => {
    const n = NOVLER[sahe];
    const el = document.createElement("div");
    el.setAttribute("role", "status");
    el.style.cssText = "position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:2147483647;box-sizing:border-box;width:max-content;max-width:88vw;padding:14px 30px;border-radius:999px;background:#eef0fd;color:#0b0d14;font:800 17px/1.45 system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4);pointer-events:none;";
    el.innerHTML = `<div>🎁 ${n.ad}: +${say} <img src="${n.ikon}" alt="" style="width:20px;height:20px;vertical-align:-4px;object-fit:contain;"> 🎁</div><div>Admin bonusu</div>`;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); bitdi(); }, 2000);
  });
}

async function yoxla() {
  if (mesgul || document.hidden || !gozleyen) return;
  if (!Object.keys(NOVLER).some(k => gozleyen[k] > 0)) return;
  mesgul = true;
  let ugurlu = false;
  try {
    const sened = doc(fsdb, "users", user.docId);
    gozleyen = null;   // yeni məlumat yalnız onSnapshot-dan gəlir (sonsuz dövr olmasın)
    // Əvvəlcə götürüb sıfırlayırıq ki, iki səhifədə təkrar görünməsin
    const al = await runTransaction(fsdb, async (t) => {
      const b = (await t.get(sened)).data()?.adminBonus || {};
      t.update(sened, { adminBonus: { hearts: 0, jetons: 0 } });
      return b;
    });
    ugurlu = true;
    for (const k in NOVLER) if (al[k] > 0) await goster(k, al[k]);
  } catch (e) {
    console.error("Admin bonusu bildirişi:", e);
  } finally {
    mesgul = false;
    if (ugurlu) yoxla();
  }
}

if (user && user.docId) {
  onSnapshot(doc(fsdb, "users", user.docId), (s) => { gozleyen = s.data()?.adminBonus || null; yoxla(); });
  document.addEventListener("visibilitychange", yoxla);
}
