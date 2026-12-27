// js/core/admin-mod.js
// Mod və Adminka paneli: "Susdur / aç" və "Ban et / aç" bölmələri (satış: satis-paneli.js).
import { fsdb } from "./firebase.js";
import { doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MAIN_ADMIN_DOC = "ErC7uig5zDYVzXPQpal2";
const sessiya = JSON.parse(localStorage.getItem("currentUser") || "null") || {};
const el = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kimlik = u => String(u.customId || u.id || "");
const vaxtYazi = t => new Date(t).toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

let users = [];
let men = null;

const banli = u => u.banned === true || Number(u.blockedUntil) > Date.now();
const susub = u => Number(u.mutedUntil) > Date.now();
// siyahıda hər kəs öz verdiyi cəzanı görür; adminka əlavə olaraq modun cəzasını da aça bilir
const menimBan = u => banli(u) && (u.banQeyd?.kimId ? u.banQeyd.kimId === sessiya.docId : u.banQeyd?.kim === men.username);
const menimSus = u => susub(u) && u.muteQeyd?.kimId === sessiya.docId && u.muteQeyd.bitme === Number(u.mutedUntil);
const icazeli = () => !!men && (men.role === "mod" || men.role === "adminka");
// admin və adminkaya heç kim toxuna bilmir; moda yalnız adminka toxuna bilir
const heyet = u => u.docId === MAIN_ADMIN_DOC || u.docId === sessiya.docId || u.isAdmin === true
    || ["admin", "adminka"].includes(u.role) || (u.role === "mod" && men.role !== "adminka");
const modVerib = id => users.some(x => x.docId === id && x.role === "mod");
const acaBiler = (b, u) => b.menim(u) || (men.role === "adminka" && modVerib((b.kok === "modban" ? u.banQeyd : u.muteQeyd)?.kimId));

const SAAT = 3600000;
const BOLMELER = {
    ban: {
        kok: "modban", aktiv: banli, menim: menimBan,
        muddetler: [["1 gün ban", 24], ["7 gün ban", 168], ["Daimi ban", 0]],
        acAd: "Banı aç", bos: "Sizin ban etdiyiniz oyunçu yoxdur.",
        ver: saat => ({
            banned: !saat, blockedUntil: saat ? Date.now() + saat * SAAT : 0,
            banQeyd: { vaxt: Date.now(), kim: men.username || "Mod", kimId: sessiya.docId, sebeb: "" }
        }),
        ac: { banned: false, blockedUntil: 0, banQeyd: null },
        qalan: u => u.banned ? "daimi" : vaxtYazi(Number(u.blockedUntil)) + " tarixinədək"
    },
    sus: {
        kok: "modsus", aktiv: susub, menim: menimSus,
        muddetler: [["3 saat sustur", 3], ["1 gün sustur", 24], ["7 gün sustur", 168]],
        acAd: "Səsi aç", bos: "Sizin susdurduğunuz oyunçu yoxdur.",
        ver: saat => {
            const bitme = Date.now() + saat * SAAT;
            return { mutedUntil: bitme, muteQeyd: { vaxt: Date.now(), kim: men.username || "Mod", kimId: sessiya.docId, bitme } };
        },
        ac: { mutedUntil: 0, muteQeyd: null },
        qalan: u => vaxtYazi(Number(u.mutedUntil)) + " tarixinədək"
    }
};

function kart(b, u) {
    const aktiv = b.aktiv(u);
    let duymeler;
    if (aktiv && !acaBiler(b, u)) duymeler = '<div class="hint">Bu cəzanı başqası verib, siz dəyişə bilməzsiniz.</div>';
    else if (aktiv) duymeler = `<button class="btn c-green w-100" data-uid="${esc(u.docId)}" data-is="ac">${b.acAd}</button>`;
    else duymeler = `<div class="g-3">${b.muddetler.map(([ad, saat]) =>
        `<button class="btn c-red" data-uid="${esc(u.docId)}" data-is="ver" data-saat="${saat}">${ad}</button>`).join("")}</div>`;
    return `<div class="sub-box">
        <div class="sub-title">${esc(u.username)} · ID ${esc(kimlik(u))}</div>
        ${aktiv ? `<div class="hint">${b.qalan(u)}</div>` : ""}${duymeler}</div>`;
}

function ciz() {
    if (!icazeli()) return;
    for (const b of Object.values(BOLMELER)) {
        const q = el(b.kok + "Axtar").value.trim().toLowerCase();
        el(b.kok + "Netice").innerHTML = q
            ? users.filter(u => !heyet(u) && [u.username, kimlik(u)].some(v => String(v || "").toLowerCase().includes(q)))
                .slice(0, 10).map(u => kart(b, u)).join("") || '<div class="hint">Oyunçu tapılmadı.</div>'
            : "";
        el(b.kok + "List").innerHTML = users.filter(b.menim).map(u => kart(b, u)).join("") || `<div class="hint">${b.bos}</div>`;
    }
}

for (const b of Object.values(BOLMELER)) {
    el(b.kok + "Axtar").addEventListener("input", ciz);
    el(b.kok + "Sehife").addEventListener("click", async (ev) => {
        const d = ev.target.closest("button[data-is]");
        if (!d || !icazeli()) return;
        const u = users.find(x => x.docId === d.dataset.uid);
        if (!u || heyet(u)) return alert("Bu hesaba toxunmaq olmaz.");
        const ac = d.dataset.is === "ac";
        if (b.aktiv(u) && !acaBiler(b, u)) return alert("Bu cəzanı başqası verib.");
        if (!confirm(`${u.username}: ${d.textContent}?`)) return;
        try {
            await updateDoc(doc(fsdb, "users", u.docId), ac ? b.ac : b.ver(Number(d.dataset.saat)));
            window.modQeyd?.(d.textContent, u);
            el(b.kok + "Axtar").value = "";
            ciz();
        } catch (e) { alert("❌ Xəta: " + e.message); }
    });
}
window.addEventListener("oyuncular", (ev) => {
    users = ev.detail;
    men = users.find(u => u.docId === sessiya.docId) || null;
    ciz();
});
