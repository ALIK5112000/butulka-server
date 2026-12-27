// Admin xəbərdarlığı: users/{docId}.xeberdarliq gələndə oyunçuya pəncərə açılır.
import { fsdb } from "./firebase.js";
import { doc, onSnapshot, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const me = JSON.parse(localStorage.getItem("currentUser") || "{}");
let pencere = null;

function bagla() { if (pencere) pencere.remove(); pencere = null; }

if (me.docId) {
    const sened = doc(fsdb, "users", me.docId);
    onSnapshot(sened, snap => {
        const x = snap.data() && snap.data().xeberdarliq;
        bagla();
        if (!x || !x.metn) return;
        pencere = document.createElement("div");
        pencere.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:20px;";
        pencere.innerHTML = '<div style="background:#161a2e;color:#fff;border:2px solid #f59e0b;border-radius:16px;padding:20px;width:100%;max-width:340px;max-height:80vh;overflow:auto;text-align:center;"><h3 style="margin:0 0 12px">⚠️ Xəbərdarlıq</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere;"></p><button type="button" style="margin-top:12px;width:100%;padding:12px;border:0;border-radius:10px;background:#f59e0b;color:#111;font-weight:700;">Başa düşdüm</button></div>';
        pencere.querySelector("p").textContent = x.metn;
        pencere.querySelector("button").onclick = () => {
            bagla();
            updateDoc(sened, { xeberdarliq: null }).catch(e => console.warn(e));
        };
        document.body.appendChild(pencere);
    }, e => console.warn(e));
}
