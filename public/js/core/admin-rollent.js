// js/core/admin-rollent.js
// Admin panel: masadakı rol lentinin yazısını və stilini seçmək.
import { rtdb } from "./firebase.js";
import { ROL_STILLER, ROL_ILKIN, rolLentQur } from "../oyun/rol-lent-stiller.js";
import { ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const el = id => document.getElementById(id);
let ayar = {};
let rol = "admin";
let stil = "qizil";

const indiki = () => ({ ...ROL_ILKIN[rol], ...(ayar[rol] || {}) });

function onizle() {
    el("rlPrev").replaceChildren(rolLentQur(el("rlYazi").value.trim() || ROL_ILKIN[rol].yazi, stil));
    el("rlStiller").querySelectorAll("button").forEach(b => {
        b.style.outline = b.dataset.stil === stil ? "3px solid #60a5fa" : "none";
    });
}

function yukle() {
    el("rlYazi").value = indiki().yazi;
    stil = indiki().stil;
    el("rlRollar").querySelectorAll("button").forEach(b => {
        b.className = "btn " + (b.dataset.rol === rol ? "c-blue" : "c-gray");
    });
    onizle();
}

for (const [acar, st] of Object.entries(ROL_STILLER)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn c-gray";
    b.dataset.stil = acar;
    b.style.fontSize = "14px";
    const lent = rolLentQur(st.ad, acar);
    lent.style.fontSize = "13px";
    b.appendChild(lent);
    b.addEventListener("click", () => { stil = acar; onizle(); });
    el("rlStiller").appendChild(b);
}

el("rlRollar").addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (b) { rol = b.dataset.rol; yukle(); }
});
el("rlYazi").addEventListener("input", onizle);

el("rlSaxla").addEventListener("click", async () => {
    const yazi = el("rlYazi").value.trim() || ROL_ILKIN[rol].yazi;
    try {
        await set(ref(rtdb, "sistem/rolLent/" + rol), { yazi, stil });
        alert("✅ Yadda saxlanıldı");
    } catch (e) { alert("❌ Xəta: " + e.message); }
});

yukle();
onValue(ref(rtdb, "sistem/rolLent"), s => { ayar = s.val() || {}; yukle(); });
