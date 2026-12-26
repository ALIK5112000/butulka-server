// js/core/admin-reytinq.js
// Admin panel: oyunçunu reytinqdən gizlətmək / geri qaytarmaq (xalları silinmir).
import { fsdb } from "./firebase.js";
import { doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const el = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kimlik = u => String(u.customId || u.id || "");
const ad = u => u.username || u.name || "?";

let users = [];

const setir = u => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;">
    <span><b>${esc(ad(u))}</b><br><small>ID ${esc(kimlik(u))}</small></span>
    <button type="button" class="btn ${u.reytinqGizli ? "c-green" : "c-red"}" data-uid="${esc(u.docId)}">${u.reytinqGizli ? "Qaytar" : "Gizlət"}</button></div>`;

function ciz() {
    const q = el("ryAxtar").value.trim().toLowerCase();
    const tapilan = q ? users.filter(u => [ad(u), u.name, kimlik(u)].some(x => String(x || "").toLowerCase().includes(q))).slice(0, 20) : [];
    const gizli = users.filter(u => u.reytinqGizli);
    el("ryNetice").innerHTML = tapilan.map(setir).join("") || (q ? '<div class="hint">Oyunçu tapılmadı.</div>' : "");
    el("rySay").textContent = `Gizlədilənlər (${gizli.length})`;
    el("ryGizli").innerHTML = gizli.map(setir).join("");
}

async function basildi(ev) {
    const b = ev.target.closest("button[data-uid]");
    if (!b) return;
    const u = users.find(x => x.docId === b.dataset.uid);
    if (!u) return;
    const gizlet = !u.reytinqGizli;
    if (!confirm(`${ad(u)}: ${gizlet ? "reytinqdən gizlədilsin?" : "reytinqə qaytarılsın?"}`)) return;
    b.disabled = true;
    try {
        await updateDoc(doc(fsdb, "users", u.docId), { reytinqGizli: gizlet });
    } catch (e) {
        b.disabled = false;
        alert("❌ Xəta: " + e.message);
    }
}

el("ryAxtar").addEventListener("input", ciz);
el("ryNetice").addEventListener("click", basildi);
el("ryGizli").addEventListener("click", basildi);
window.addEventListener("oyuncular", e => { users = e.detail; ciz(); });
