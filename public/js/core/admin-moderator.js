// js/core/admin-moderator.js
// Admin panel: Moderatorlar bölməsi (təyin et / geri al, gördükləri işlər, ban və susdurmanı götürmək).
import { fsdb } from "./firebase.js";
import { collection, doc, updateDoc, addDoc, onSnapshot, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MAIN_ADMIN_DOC = "ErC7uig5zDYVzXPQpal2";
const ROL = { mod: "🟡 Moderator", adminka: "🔴 Adminka" };
const el = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vaxtYazi = t => new Date(t).toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const kimlik = u => String(u.customId || u.id || "");

let users = [];
let loglar = [];
let secilen = null;     // açıq moderatorun docId-si
let dinleyir = false;

/* Paneldə görülən hər iş bura yazılır (admin.html çağırır). Oyundakı gizli rejimin jurnalı ilə eyni yerdir. */
window.modQeyd = (is, hedef) => {
    const men = JSON.parse(localStorage.getItem("currentUser") || "null") || {};
    const u = users.find(x => x.docId === men.docId) || men;
    addDoc(collection(fsdb, "ruh_log"), {
        kim: u.username || "Admin", kimId: men.docId || "",
        is, kime: hedef.username || "", kimeId: hedef.docId || "",
        masa: "panel", vaxt: Date.now()
    }).catch(e => console.warn("Jurnal yazılmadı:", e.message));
};

const onunIsleri = m => loglar.filter(l => l.kimId ? l.kimId === m.docId : l.kim === m.username);

function ciz() {
    const siyahi = users.filter(u => ROL[u.role]);
    el("modSay").textContent = siyahi.length ? `Cəmi: ${siyahi.length}` : "Hazırda moderator yoxdur.";
    el("modSiyahi").innerHTML = siyahi.map(m => `
        <div class="seat-row"><span><b>${esc(m.username)}</b> · ID ${esc(kimlik(m))}<br><small>${ROL[m.role]} · ${onunIsleri(m).length} iş</small></span>
        <button class="btn c-blue" data-mod="${esc(m.docId)}">${secilen === m.docId ? "Bağla" : "İşləri"}</button></div>
        ${secilen === m.docId ? detal(m) : ""}`).join("");
}

function detal(m) {
    const isler = onunIsleri(m);
    const hedefler = new Set(isler.map(l => l.kimeId).filter(Boolean));
    const cezali = users.filter(u => hedefler.has(u.docId)).map(u => {
        const banli = u.banned || Number(u.blockedUntil) > Date.now();
        const susub = Number(u.mutedUntil) > Date.now();
        if (!banli && !susub) return "";
        return `<div class="seat-row"><span><b>${esc(u.username)}</b> · ID ${esc(kimlik(u))}</span><span>
            ${banli ? `<button class="btn c-green" data-ac="ban" data-uid="${esc(u.docId)}">Banı aç</button>` : ""}
            ${susub ? `<button class="btn c-yellow" data-ac="ses" data-uid="${esc(u.docId)}">Səsi aç</button>` : ""}</span></div>`;
    }).join("");
    return `<div style="margin:0 0 12px;padding:8px;border-radius:10px;background:#0e1020;">
        <div class="hint">Toxunduğu və hazırda cəzalı olan oyunçular:</div>${cezali || '<div class="hint">Yoxdur.</div>'}
        <div class="hint" style="margin-top:8px;">Son işləri:</div>
        <div style="max-height:40vh;overflow-y:auto;">${isler.map(l =>
            `<div class="log-row">${vaxtYazi(l.vaxt)} · ${esc(l.is)} ${esc(l.kime)} <small>(${l.masa === "panel" ? "panel" : "masa " + esc(l.masa)})</small></div>`
        ).join("") || '<div class="hint">Qeyd yoxdur.</div>'}</div></div>`;
}

function axtar(yazi) {
    const q = String(yazi).trim().toLowerCase();
    if (!q) return null;
    return users.find(u => [u.customId, u.id].some(x => String(x ?? "").toLowerCase() === q))
        || users.find(u => String(u.username || "").toLowerCase() === q);
}

async function rolVer(rol, ad) {
    const u = axtar(el("modInp").value);
    if (!u) return alert("Oyunçu tapılmadı!");
    if (u.docId === MAIN_ADMIN_DOC || u.role === "admin" || u.isAdmin === true) return alert("Bu hesaba toxunmaq olmaz.");
    if (!confirm(`${u.username}: ${ad}?`)) return;
    try {
        await updateDoc(doc(fsdb, "users", u.docId), { role: rol, isAdmin: false, ...(rol === "user" ? { ruhIcaze: false } : {}) });
        window.modQeyd(ad, u);
        el("modInp").value = "";
        alert("✅ Hazırdır");
    } catch (e) { alert("❌ Xəta: " + e.message); }
}

el("modEt").addEventListener("click", () => rolVer("mod", "moderator etdi"));
el("modAdminka").addEventListener("click", () => rolVer("adminka", "adminka etdi"));
el("modAl").addEventListener("click", () => rolVer("user", "rütbəni geri aldı"));

el("modSiyahi").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.mod) {
        secilen = secilen === b.dataset.mod ? null : b.dataset.mod;
        return ciz();
    }
    const u = users.find(x => x.docId === b.dataset.uid);
    if (!u) return;
    const ban = b.dataset.ac === "ban";
    if (!confirm(`${u.username}: ${ban ? "ban" : "susdurma"} götürülsün?`)) return;
    try {
        await updateDoc(doc(fsdb, "users", u.docId), ban ? { banned: false, blockedUntil: 0, banQeyd: null } : { mutedUntil: 0 });
        window.modQeyd(ban ? "banı açdı" : "səsini açdı", u);
    } catch (e) { alert("❌ Xəta: " + e.message); }
});

/* Jurnal yalnız bölmə açılanda oxunur (Firebase oxuma sayı artmasın) */
function basla() {
    if (dinleyir || !users.length || location.hash !== "#/moderator") return;
    dinleyir = true;
    onSnapshot(query(collection(fsdb, "ruh_log"), orderBy("vaxt", "desc"), limit(200)), (snap) => {
        loglar = snap.docs.map(d => d.data());
        ciz();
    }, (e) => { el("modSay").textContent = "Jurnal oxunmadı: " + e.message; });
}

window.addEventListener("oyuncular", (ev) => { users = ev.detail; ciz(); basla(); });
window.addEventListener("hashchange", basla);
