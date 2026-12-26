// Online sayğacı: ana səhifədə və ya oyunda açıq olan hər pəncərə sistem/onlayn altında qeyd olunur
import { rtdb } from "./firebase.js";
import { ref, push, set, remove, onValue, onDisconnect } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const user = JSON.parse(localStorage.getItem("currentUser") || "null");
if (user && user.docId) {
  const q = new URLSearchParams(location.search);
  const oyunda = location.pathname.endsWith("oyun.html");
  const yazi = push(ref(rtdb, `sistem/onlayn/${user.docId}`));   // hər pəncərənin öz yazısı
  let bagli = false;
  const yaz = async () => {
    if (!bagli) return;
    if (document.hidden) return remove(yazi).catch(() => {});      // arxa plandakı sayılmır
    await onDisconnect(yazi).remove();
    await set(yazi, { yer: oyunda ? "oyun" : "sayt", masa: oyunda ? (q.get("masa") || "511") : "" });
  };
  onValue(ref(rtdb, ".info/connected"), (s) => { bagli = !!s.val(); yaz().catch(() => {}); });
  document.addEventListener("visibilitychange", () => yaz().catch(() => {}));
  addEventListener("pagehide", () => remove(yazi).catch(() => {}));
  addEventListener("pageshow", () => yaz().catch(() => {}));
}
