// js/core/admin-elan.js
// Admin panel: Masa elanı bölməsi (yerləşdir / sil / hazırkı vəziyyət).
import { rtdb } from "./firebase.js";
import { ref, set, remove, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const el = id => document.getElementById(id);
let ferq = 0;
let elan = null;

function veziyyet() {
    const qutu = el("elanStatus");
    if (!elan || !elan.metn || (elan.bitir && elan.bitir <= Date.now() + ferq)) {
        qutu.textContent = "Hazırda elan yoxdur.";
        return;
    }
    const qalan = elan.bitir ? ` (${Math.ceil((elan.bitir - Date.now() - ferq) / 60000)} dəq qalıb)` : " (silənə qədər qalacaq)";
    qutu.textContent = "📢 Aktiv elan: " + elan.metn + qalan;
}

onValue(ref(rtdb, ".info/serverTimeOffset"), s => { ferq = s.val() || 0; });
onValue(ref(rtdb, "sistem/elan"), s => { elan = s.val(); veziyyet(); });
setInterval(veziyyet, 15000);

el("elanQoy").addEventListener("click", async () => {
    const metn = el("elanMetn").value.trim();
    const deqiqe = Number(el("elanDeqiqe").value) || 0;
    if (!metn) return alert("Elan mətnini yazın!");
    if (deqiqe < 0) return alert("Dəqiqə mənfi ola bilməz!");
    try {
        const indi = Date.now() + ferq;
        await set(ref(rtdb, "sistem/elan"), { metn, bitir: deqiqe ? Math.round(indi + deqiqe * 60000) : 0, vaxt: indi });
        alert("📢 Elan bütün masalara qoyuldu!");
    } catch (e) { alert("❌ Xəta: " + e.message); }
});

el("elanSil").addEventListener("click", async () => {
    try {
        await remove(ref(rtdb, "sistem/elan"));
        alert("Elan silindi.");
    } catch (e) { alert("❌ Xəta: " + e.message); }
});
