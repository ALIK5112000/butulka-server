// js/oyun/elan.js
// Masa elanı: admin paneldən yazılan elan bütün masaların çatında "Admin:" mesajı kimi görünür.
import { rtdb } from "../core/firebase.js";
import { MASA_NOMRESI } from "../core/config.js";
import { asagidaSaxla } from "./chat-asagi.js";
import { ref, onValue, query, limitToLast } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

let elan = null;
let ferq = 0;         // server saatı ilə telefonun saatı arasındakı fərq
let setir = null;     // çatdakı elan sətri
let gosterilen = "";  // eyni elan çata 2 dəfə düşməsin
let bitmeTaymeri = null;

function sil() {
    if (setir) setir.remove();
    setir = null;
    gosterilen = "";
}

function hisse(tag, sinif, yazi) {
    const e = document.createElement(tag);
    e.className = sinif;
    if (yazi) e.textContent = yazi;
    return e;
}

function ciz() {
    clearTimeout(bitmeTaymeri);
    const qutu = document.getElementById("mesajlar");
    if (!qutu || !elan || !elan.metn) return sil();

    if (elan.bitir) {
        const qalan = elan.bitir - (Date.now() + ferq);
        if (qalan <= 0) return sil();
        bitmeTaymeri = setTimeout(ciz, Math.min(qalan, 2000000000));
    }

    const acar = elan.vaxt + "|" + elan.metn;
    if (acar === gosterilen) return;
    sil();
    gosterilen = acar;

    setir = hisse("div", "mesaj");
    const foto = hisse("div", "mfoto");
    foto.style.backgroundImage = "url('images/avatar/nophoto.svg')";
    const govde = hisse("div", "mgovde mkart");
    const ad = hisse("span", "mad", "Admin: ");
    ad.style.color = "#3f6f9f";
    const metn = hisse("span", "", "📢 " + elan.metn);
    govde.append(ad, metn, hisse("span", "mtercume", "Tərcüməni göstər"));
    setir.append(foto, govde);
    qutu.appendChild(setir);
    asagidaSaxla();
}

onValue(ref(rtdb, ".info/serverTimeOffset"), s => { ferq = s.val() || 0; });

// Əvvəlcə çatın köhnə mesajları yüklənsin, elan onlardan aşağıda görünsün
onValue(query(ref(rtdb, `masalar/${MASA_NOMRESI}/chat`), limitToLast(10)), () => {
    onValue(ref(rtdb, "sistem/elan"), s => { elan = s.val(); ciz(); });
}, { onlyOnce: true });
