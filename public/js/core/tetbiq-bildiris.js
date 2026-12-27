// "Oyunu telefona yüklə" bildirişi. Admin paneldən sistem/tetbiqBildiris ilə açılıb-bağlanır.
import { rtdb } from "./firebase.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const ACAR = "tetbiqBildirisBaglandi";
const qurulub = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let sorgu = null, qutu = null;

window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); sorgu = e; });
window.addEventListener("appinstalled", () => bagla());

function bagla() { if (qutu) qutu.remove(); qutu = null; }

function goster(metn) {
    bagla();
    qutu = document.createElement("div");
    qutu.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:99998;background:#161a2e;color:#fff;border:1px solid #7c3aed;border-radius:16px;padding:14px;max-width:420px;margin:auto;";
    qutu.innerHTML = '<div style="margin-bottom:10px;"></div><div style="display:flex;gap:8px;"><button type="button" style="flex:1;padding:10px;border:0;border-radius:10px;background:#7c3aed;color:#fff;font-weight:700;">📲 Yüklə</button><button type="button" style="padding:10px 14px;border:0;border-radius:10px;background:#232742;color:#fff;">Sonra</button></div>';
    const yazi = qutu.firstChild;
    yazi.textContent = metn || "Butulka Baku oyununu telefonuna yüklə!";
    const [yukle, sonra] = qutu.querySelectorAll("button");
    yukle.onclick = async () => {
        if (sorgu) { sorgu.prompt(); await sorgu.userChoice; sorgu = null; bagla(); return; }
        /* brauzer avtomatik quraşdırma vermirsə, yolunu yazırıq */
        yazi.textContent = /iphone|ipad|ipod/i.test(navigator.userAgent)
            ? "Safari-də Paylaş düyməsini basın, sonra «Ana ekrana əlavə et» seçin."
            : "Brauzerin menyusunu (⋮) açın və «Ana ekrana əlavə et» seçin.";
    };
    sonra.onclick = () => {   // 3 gün bir daha göstərilmir
        try { localStorage.setItem(ACAR, String(Date.now())); } catch (e) {}
        bagla();
    };
    document.body.appendChild(qutu);
}

if (!qurulub) onValue(ref(rtdb, "sistem/tetbiqBildiris"), s => {
    const x = s.val();
    let son = 0;
    try { son = Number(localStorage.getItem(ACAR)) || 0; } catch (e) {}
    if (!x || !x.aktiv || Date.now() - son < 3 * 86400000) return bagla();
    goster(x.metn);
}, e => console.warn(e));
