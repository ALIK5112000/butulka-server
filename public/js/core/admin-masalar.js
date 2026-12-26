// js/core/admin-masalar.js
// Admin panel: Parollu masalar (alınmış masalar: sahibi, vaxtı, parolu; vermək, uzatmaq, geri almaq).
import { fsdb } from "./firebase.js";
import { collection, doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const ADMIN_MASA = "511";
const GUN = 86400000;
const el = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kimlik = u => String(u.customId || u.id || "");
const tarix = t => new Date(t).toLocaleDateString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric" });

let users = [];
let masalar = [];
let dinleyir = false;

/* Oyundakı masalar.js ilə EYNİ üsul, yoxsa parol işləməz */
async function hash(s) {
    if (!s) return "";
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("butulka:" + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

function axtar(yazi) {
    const q = String(yazi).trim().toLowerCase();
    if (!q) return null;
    return users.find(u => [u.customId, u.id].some(x => String(x ?? "").toLowerCase() === q))
        || users.find(u => String(u.username || "").toLowerCase() === q);
}

const sahibi = m => users.find(u => u.docId === m.sahib) || { docId: m.sahib, username: m.sahibAd || "?" };

function ciz() {
    const axt = el("pmAxtar").value.trim().toLowerCase();
    const indi = Date.now();
    const siyahi = masalar
        .filter(m => m.sahib)
        .filter(m => {
            const u = sahibi(m);
            return !axt || [m.no, u.username, kimlik(u)].some(x => String(x || "").toLowerCase().includes(axt));
        })
        .sort((a, b) => Number(a.no) - Number(b.no));
    const aktiv = masalar.filter(m => m.sahib && m.bitis > indi).length;
    el("pmSay").textContent = `Aktiv masa: ${aktiv}`;
    el("pmSiyahi").innerHTML = siyahi.map(m => {
        const u = sahibi(m);
        const bitib = !(m.bitis > indi);
        const veziyyet = bitib ? "⌛ Vaxtı bitib" : `${Math.ceil((m.bitis - indi) / GUN)} gün qalıb (${tarix(m.bitis)})`;
        const d = (is, yazi, reng) => `<button class="btn ${reng}" data-is="${is}" data-no="${esc(m.no)}">${yazi}</button>`;
        return `<div style="background:#0e1020;border-radius:10px;padding:10px;margin-bottom:8px;">
            <div><b>Masa #${esc(m.no)}</b> ${m.parolHash ? "🔒" : "🔓"}<br><small>${esc(u.username)} · ID ${esc(kimlik(u))}<br>${veziyyet}</small></div>
            <div class="g-2" style="margin-top:8px;">
                ${d("uzat", "+30 gün", "c-green")}
                ${d("parol", "Parol qoy", "c-blue")}
                ${m.parolHash ? d("parolsil", "Parolu sil", "c-yellow") : ""}
                ${d("al", "Geri al", "c-red")}
            </div></div>`;
    }).join("") || '<div class="hint">Masa tapılmadı.</div>';
}

async function ver() {
    const u = axtar(el("pmKime").value);
    const no = String(parseInt(el("pmNo").value, 10) || "");
    const gun = Number(el("pmGun").value) || 30;
    const parol = el("pmParol").value.trim();
    if (!u) return alert("Oyunçu tapılmadı!");
    if (!no || Number(no) < 1) return alert("Masa nömrəsini yaz!");
    if (no === ADMIN_MASA) return alert(`${ADMIN_MASA} admin masasıdır, verilmir.`);
    if (gun < 1) return alert("Gün sayı ən azı 1 olmalıdır!");
    try {
        const movcud = await getDoc(doc(fsdb, "masalar", no));
        if (movcud.exists() && movcud.data().bitis > Date.now()) return alert(`Masa #${no} artıq tutulub.`);
        const onun = masalar.find(m => m.sahib === u.docId && m.bitis > Date.now());
        if (onun) return alert(`${u.username} artıq #${onun.no} masasının sahibidir.`);
        if (!confirm(`Masa #${no} → ${u.username}, ${gun} gün. Verilsin?`)) return;
        await setDoc(doc(fsdb, "masalar", no), {
            sahib: u.docId, sahibAd: u.username || "", parolHash: await hash(parol),
            yaradildi: Date.now(), bitis: Date.now() + gun * GUN
        });
        window.modQeyd?.(`#${no} masasını verdi`, u);
        el("pmNo").value = el("pmKime").value = el("pmParol").value = "";
        alert("✅ Masa verildi");
    } catch (e) { alert("❌ Xəta: " + e.message); }
}

async function emel(is, no) {
    const m = masalar.find(x => x.no === no);
    if (!m) return;
    const u = sahibi(m);
    const sened = doc(fsdb, "masalar", no);
    try {
        if (is === "uzat") {
            if (!confirm(`Masa #${no}: 30 gün uzadılsın?`)) return;
            await updateDoc(sened, { bitis: Math.max(Date.now(), Number(m.bitis) || 0) + 30 * GUN });
        } else if (is === "parol") {
            const yeni = (prompt(`Masa #${no} üçün yeni parol:`) || "").trim();
            if (!yeni) return;
            await updateDoc(sened, { parolHash: await hash(yeni) });
        } else if (is === "parolsil") {
            if (!confirm(`Masa #${no}: parol silinsin?`)) return;
            await updateDoc(sened, { parolHash: "" });
        } else if (is === "al") {
            if (!confirm(`Masa #${no} ${u.username} adlı oyunçudan geri alınsın? (jeton qaytarılmır)`)) return;
            await deleteDoc(sened);
        }
        const adlar = { uzat: "müddətini uzatdı", parol: "parolunu dəyişdi", parolsil: "parolunu sildi", al: "geri aldı" };
        window.modQeyd?.(`#${no} masasının ${adlar[is]}`, u);
    } catch (e) { alert("❌ Xəta: " + e.message); }
}

el("pmVer").addEventListener("click", ver);
el("pmAxtar").addEventListener("input", ciz);
el("pmSiyahi").addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (b) emel(b.dataset.is, b.dataset.no);
});

/* Masalar yalnız bölmə açılanda oxunur */
function basla() {
    if (dinleyir || !users.length || location.hash !== "#/masalar") return;
    dinleyir = true;
    onSnapshot(collection(fsdb, "masalar"), snap => {
        masalar = snap.docs.map(d => ({ ...d.data(), no: d.id }));
        ciz();
    }, e => { el("pmSay").textContent = "Masalar oxunmadı: " + e.message; });
}

window.addEventListener("oyuncular", ev => { users = ev.detail; ciz(); basla(); });
window.addEventListener("hashchange", basla);
