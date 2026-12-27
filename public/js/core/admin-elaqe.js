// Ayarlarda admin əlaqələri (sistem/adminElaqe): WhatsApp və Telegram.
import { rtdb } from "./firebase.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const box = document.getElementById("adminElaqe");

function duyme(yazi, url) {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.className = "settings-btn";
    a.style.cssText = "text-decoration:none;text-align:center;flex:1;";
    a.textContent = yazi;
    return a;
}

if (box) onValue(ref(rtdb, "sistem/adminElaqe"), s => {
    const x = s.val() || {};
    const wa = String(x.whatsapp || "").replace(/\D/g, "");
    const tg = String(x.telegram || "").replace(/[^A-Za-z0-9_]/g, "");
    box.replaceChildren();
    if (!wa && !tg) return;
    const bas = document.createElement("label");
    bas.className = "field-label";
    bas.textContent = "Adminlə əlaqə";
    const sira = document.createElement("div");
    sira.style.cssText = "display:flex;gap:8px;margin-bottom:16px;";
    if (wa) sira.appendChild(duyme("💬 WhatsApp", "https://wa.me/" + wa));
    if (tg) sira.appendChild(duyme("✈️ Telegram", "https://t.me/" + tg));
    box.append(bas, sira);
}, e => console.warn(e));
