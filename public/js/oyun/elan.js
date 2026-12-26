// js/oyun/elan.js
// Masa elanı: admin paneldən yazılan banner bütün masalarda görünür (istəyə görə geri sayımla).
import { rtdb } from "../core/firebase.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

let elan = null;
let ferq = 0;      // server saatı ilə telefonun saatı arasındakı fərq
let taymer = null;

function sil() {
    clearInterval(taymer);
    taymer = null;
    const b = document.getElementById("masaElani");
    if (b) b.remove();
}

function vaxtYazi(ms) {
    const s = Math.ceil(ms / 1000);
    const iki = n => String(n).padStart(2, "0");
    const saat = Math.floor(s / 3600);
    return (saat ? saat + ":" : "") + iki(Math.floor(s / 60) % 60) + ":" + iki(s % 60);
}

function ciz() {
    if (!elan || !elan.metn) return sil();
    const qalan = elan.bitir ? elan.bitir - (Date.now() + ferq) : 0;
    if (elan.bitir && qalan <= 0) return sil();

    let b = document.getElementById("masaElani");
    if (!b) {
        b = document.createElement("div");
        b.id = "masaElani";
        // toxunuşa mane olmur; açılan pəncərələr bunun üstündə qalır
        b.style.cssText =
            "position:fixed;left:50%;top:15vw;transform:translateX(-50%);z-index:40;pointer-events:none;" +
            "width:max-content;max-width:92vw;box-sizing:border-box;padding:1.6vw 3.5vw;border-radius:3vw;" +
            "background:rgba(20,10,45,.88);border:1px solid #f5c542;color:#fff;text-align:center;" +
            "font:700 3.6vw/1.35 Roboto,system-ui,sans-serif;overflow-wrap:anywhere";
        b.innerHTML = "<span></span> <span style='color:#f5c542;white-space:nowrap'></span>";
        const ekran = document.getElementById("oyunEkrani") || document.body;
        ekran.appendChild(b);
    }
    b.children[0].textContent = "📢 " + elan.metn;
    b.children[1].textContent = elan.bitir ? "⏳ " + vaxtYazi(qalan) : "";
}

onValue(ref(rtdb, ".info/serverTimeOffset"), s => { ferq = s.val() || 0; ciz(); });

onValue(ref(rtdb, "sistem/elan"), s => {
    elan = s.val();
    clearInterval(taymer);
    taymer = elan && elan.bitir ? setInterval(ciz, 1000) : null;
    ciz();
});
