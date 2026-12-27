// Mağazadakı jeton paketləri (sistem/aznPaketler) və WhatsApp ilə sifariş.
import { rtdb } from "./firebase.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const grid = document.querySelector("#shopSheet .shop-grid");
let whatsapp = "";

const say = n => n >= 1000 && n % 1000 === 0 ? n / 1000 + "k" : String(n);

if (grid) {
    onValue(ref(rtdb, "sistem/adminElaqe"), s => { whatsapp = String((s.val() || {}).whatsapp || "").replace(/\D/g, ""); });
    onValue(ref(rtdb, "sistem/aznPaketler"), s => {
        const paketler = Object.values(s.val() || {}).filter(p => p && p.jeton > 0 && p.azn > 0);
        if (!paketler.length) return;   // paneldə yazılmayıbsa, səhifədəki hazır paketlər qalır
        grid.replaceChildren(...paketler.map(p => {
            const d = document.createElement("div");
            d.className = "shop-item";
            d.innerHTML = `<div style="font-size:18px; font-weight:800;">${say(Number(p.jeton))} 🪙</div><div style="color:#818cf8; font-size:13px; margin-top:4px;">${Number(p.azn).toFixed(2)} AZN</div>`;
            return d;
        }));
    }, e => console.warn(e));

    grid.addEventListener("click", e => {
        const item = e.target.closest(".shop-item");
        if (!item) return;
        if (!whatsapp) return alert("Sifariş üçün «Adminlə Əlaqə» bölməsindən yazın.");
        const me = JSON.parse(localStorage.getItem("currentUser") || "{}");
        const [jeton, azn] = [...item.children].map(x => x.textContent.trim());
        const metn = `Salam, ${jeton} paketini (${azn}) almaq istəyirəm. Nik: ${me.username || "?"}, ID: ${me.customId || me.id || "?"}`;
        window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(metn)}`, "_blank", "noopener");
    });
}
