// js/core/admin-satis.js
// Admin panel → Rütbə ver: satış paneli ver / al, satıcının satış balansını artır.
import { fsdb } from "./firebase.js";
import { doc, updateDoc, addDoc, collection, increment } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const el = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const say = n => (Number(n) || 0).toLocaleString("az-AZ");
const kimlik = u => String(u.customId || u.id || "");
const saticiMi = u => u.satici === true || u.role === "dealer";   // köhnə "dealer" rütbəsi də satıcıdır

let users = [];

function axtar(yazi) {
    const q = String(yazi).trim().toLowerCase();
    if (!q) return null;
    return users.find(u => [u.customId, u.id].some(x => String(x ?? "").toLowerCase() === q))
        || users.find(u => String(u.username || "").toLowerCase() === q);
}

function ciz() {
    // admin yazı yazarkən siyahı yenilənsə, yazdığı rəqəm itməsin
    const yazilan = {};
    el("satisSiyahi").querySelectorAll("input").forEach(i => yazilan[i.id] = i.value);
    const aktiv = document.activeElement?.id;

    const siyahi = users.filter(u => saticiMi(u) || u.role === "mod");   // modlara da balans göndərmək olur
    el("satisSiyahi").innerHTML = siyahi.length ? siyahi.map(u => `
        <div class="sub-box">
            <div class="sub-title">${u.role === "mod" ? "🟡 Mod" : "🟢"} ${esc(u.username)} · ID ${esc(kimlik(u))}</div>
            <div style="margin-bottom:8px;">Satış balansı: <b>${say(u.satisJeton)} 🪙</b> • <b>${say(u.satisBonus)} ❤️</b></div>
            <input type="number" min="1" class="inp" id="sj_${esc(u.docId)}" placeholder="Əlavə ediləcək jeton">
            <input type="number" min="1" class="inp" id="sb_${esc(u.docId)}" placeholder="Əlavə ediləcək bonus">
            <div class="g-2">
                <button class="btn c-green" data-is="artir" data-uid="${esc(u.docId)}">➕ Balansı artır</button>
                <button class="btn c-gray" data-is="${u.role === "mod" ? "sifir" : "al"}" data-uid="${esc(u.docId)}">${u.role === "mod" ? "Balansı sıfırla" : "Paneli al"}</button>
            </div>
        </div>`).join("") : '<div class="hint">Hələ satıcı yoxdur.</div>';

    for (const id in yazilan) if (el(id)) el(id).value = yazilan[id];
    if (aktiv && el(aktiv)) el(aktiv).focus();
}

el("modSatis").addEventListener("click", async () => {
    const u = axtar(el("modInp").value);
    if (!u) return alert("Oyunçu tapılmadı!");
    if (saticiMi(u)) return alert("Bu oyunçuda artıq satış paneli var.");
    if (!confirm(`${u.username}: satış paneli verilsin?`)) return;
    try {
        await updateDoc(doc(fsdb, "users", u.docId), { satici: true });
        window.modQeyd?.("satış paneli verdi", u);
        el("modInp").value = "";
        alert("✅ Hazırdır. İndi aşağıda satış balansını yaz.");
    } catch (e) { alert("❌ Xəta: " + e.message); }
});

el("satisSiyahi").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const u = users.find(x => x.docId === b.dataset.uid);
    if (!u) return;
    const sened = doc(fsdb, "users", u.docId);

    if (b.dataset.is === "sifir") {
        if (!confirm(`${u.username}: satış balansı sıfırlansın?`)) return;
        try {
            await updateDoc(sened, { satisJeton: 0, satisBonus: 0 });
            window.modQeyd?.("satış balansını sıfırladı", u);
        } catch (e) { alert("❌ Xəta: " + e.message); }
        return;
    }

    if (b.dataset.is === "al") {
        if (!confirm(`${u.username}: satış paneli alınsın? (qalan balans yadda qalır)`)) return;
        try {
            await updateDoc(sened, { satici: false, ...(u.role === "dealer" ? { role: "user" } : {}) });
            window.modQeyd?.("satış panelini aldı", u);
        } catch (e) { alert("❌ Xəta: " + e.message); }
        return;
    }

    const jInp = el("sj_" + u.docId), bInp = el("sb_" + u.docId);
    const jeton = Number(jInp.value || 0), bonus = Number(bInp.value || 0);
    if (![jeton, bonus].every(n => Number.isSafeInteger(n) && n >= 0) || !(jeton + bonus)) return alert("Düzgün miqdar yazın!");
    if (!confirm(`${u.username} satış balansına əlavə edilsin?\n${say(jeton)} jeton, ${say(bonus)} bonus`)) return;
    b.disabled = true;
    try {
        jInp.value = ""; bInp.value = "";
        await updateDoc(sened, { ...(u.role === "mod" ? {} : { satici: true }), satisJeton: increment(jeton), satisBonus: increment(bonus) });
        window.modQeyd?.(`satış balansını artırdı (+${jeton} jeton, +${bonus} bonus)`, u);
        alert("✅ Satış balansı artırıldı.");
    } catch (e) {
        alert("❌ Xəta: " + e.message);
    } finally { b.disabled = false; }
});

window.addEventListener("oyuncular", (ev) => { users = ev.detail; ciz(); });
