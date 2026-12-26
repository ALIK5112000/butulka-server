// js/oyun/rol-lent.js
// Masada admin / adminka / mod oyunçusunun şəklinin üstündə rol lenti göstərir.
// Yalnız masadakı şəkildə görünür, profil kartında görünmür.
import { rtdb, fsdb } from "../core/firebase.js";
import { rolLentQur, ROL_ILKIN } from "./rol-lent-stiller.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MAIN_ADMIN_DOC = "ErC7uig5zDYVzXPQpal2";
const masa = document.getElementById("masa");
let rollar = {};        // docId -> rol
let ayar = {};          // admin paneldən seçilən yazı və stil
let gozleyir = false;

const st = document.createElement("style");
st.textContent =
    ":where(.yer .foto){position:relative}" +
    "#masa .foto>.rol-lent{position:absolute;left:7%;bottom:6%;max-width:90%;overflow:hidden;font-size:1.55vw;height:1.55em;padding:0 .55em;border-width:.12vw;box-shadow:0 .2vw .4vw rgba(0,0,0,.4)}";
document.head.appendChild(st);

function uidTap(el) {
    if (el.classList.contains("yer")) return el.dataset.uid;
    const y = masa.querySelector(".yer-" + el.dataset.yer);   // ortaya gələn kart
    return y && y.dataset.uid;
}

function yenile() {
    gozleyir = false;
    masa.querySelectorAll(".yer, .orta").forEach(el => {
        const foto = el.querySelector(".foto");
        if (!foto) return;
        const uid = uidTap(el);
        const rol = uid === MAIN_ADMIN_DOC ? "admin" : rollar[uid];
        const kohne = foto.querySelector(":scope > .rol-lent");
        if (!ROL_ILKIN[rol]) { if (kohne) kohne.remove(); return; }

        const a = { ...ROL_ILKIN[rol], ...(ayar[rol] || {}) };
        const acar = a.yazi + "|" + a.stil;
        if (kohne && kohne.dataset.acar === acar) return;
        if (kohne) kohne.remove();
        const lent = rolLentQur(a.yazi, a.stil);
        lent.dataset.acar = acar;
        foto.appendChild(lent);
    });
}

function planla() {
    if (gozleyir) return;
    gozleyir = true;
    requestAnimationFrame(yenile);
}

if (masa) {
    new MutationObserver(planla).observe(masa, {
        subtree: true, childList: true, attributes: true, attributeFilter: ["data-uid", "data-yer"]
    });

    onSnapshot(query(collection(fsdb, "users"), where("role", "in", ["admin", "adminka", "mod"])), snap => {
        rollar = {};
        snap.forEach(d => { rollar[d.id] = d.data().role; });
        planla();
    }, e => console.warn("Rollar oxunmadı:", e.message));

    onValue(ref(rtdb, "sistem/rolLent"), s => { ayar = s.val() || {}; planla(); });
}
