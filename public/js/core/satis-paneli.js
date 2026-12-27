// js/core/satis-paneli.js
// Satış paneli (balans, ID/ad ilə axtarış, göndərmə, tarixçə).
// Satıcıya profil səhifəsində, moda isə Mod Panelinin "Satış" bölməsində göstərilir.
import { fsdb } from "./firebase.js";
import { collection, doc, getDocs, onSnapshot, query, where, limit, increment, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const sessiya = JSON.parse(localStorage.getItem("currentUser") || "null");
const el = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const say = n => (Number(n) || 0).toLocaleString("az-AZ");
const kimlik = u => String(u.customId || u.id || "");

let men = null;          // satıcının users sənədi
let secilen = null;      // göndəriləcək oyunçu
let tarixceDayandir = null;
let mesgul = false;

const panelYeri = el("modsatisSehife");     // yalnız admin.html-də var
const K = panelYeri
    ? { inp: "inp", btn: "btn c-green w-100", sec: "btn c-blue w-100", sira: "log-row" }
    : { inp: "input-box", btn: "primary-btn", sec: "settings-btn", sira: "user-row" };
const satisIcazesi = m => m.satici === true || m.role === "dealer" || m.role === "mod";

const forma = () => `<div id="satisBalans" style="font-size:18px;font-weight:800;margin-bottom:14px;"></div>
    <input type="text" id="satisAxtarInp" class="${K.inp}" placeholder="Oyunçunun ID nömrəsi və ya adı">
    <button type="button" class="${K.btn}" id="satisAxtar" style="margin-bottom:10px;">🔎 Axtar</button>
    <div id="satisNetice"></div>
    <div id="satisSecilen" style="font-size:13px;color:#94a3b8;margin-bottom:10px;">Oyunçu seçilməyib.</div>
    <input type="number" id="satisJetonInp" class="${K.inp}" min="1" placeholder="Jeton miqdarı">
    <input type="number" id="satisBonusInp" class="${K.inp}" min="1" placeholder="Bonus miqdarı">
    <button type="button" class="${K.btn}" id="satisGonder">Göndər</button>
    <div style="font-size:13px;font-weight:700;color:#94a3b8;margin:18px 0 8px;">TARİXÇƏ</div>
    <div id="satisTarixce">Yüklənir...</div>`;

function hadiseler() {
    el("satisAxtar").onclick = axtar;
    el("satisAxtarInp").onkeydown = e => { if (e.key === "Enter") axtar(); };
    el("satisGonder").onclick = gonder;
}

function qur() {
    if (panelYeri) {
        panelYeri.insertAdjacentHTML("beforeend", forma());
        hadiseler();
        return;
    }

    const duyme = document.createElement("button");
    duyme.type = "button";
    duyme.id = "satisDuyme";
    duyme.className = "primary-btn";
    duyme.textContent = "🟢 Satış paneli";
    duyme.style.cssText = "display:none;background:linear-gradient(135deg,#16a34a,#15803d);margin:8px 0;";
    duyme.onclick = ac;
    const yer = document.querySelector(".id-row");
    yer.parentNode.insertBefore(duyme, yer.nextSibling);

    const pencere = document.createElement("div");
    pencere.id = "satisSheet";
    pencere.className = "sheet-overlay";
    pencere.innerHTML = `<div class="sheet" style="max-height:88vh;overflow-y:auto;">
        <div class="sheet-header"><div class="sheet-title">🟢 Satış paneli</div><button type="button" class="close-btn" id="satisBagla">✕</button></div>
        ${forma()}
    </div>`;
    document.body.appendChild(pencere);
    pencere.onclick = e => { if (e.target === pencere) bagla(); };
    el("satisBagla").onclick = bagla;
    hadiseler();
}

function balansYaz() {
    el("satisBalans").innerHTML = `Satış balansı: ${say(men.satisJeton)} 🪙 • ${say(men.satisBonus)} ❤️`;
}

function ac() {
    el("satisSheet").classList.add("open");
    tarixce();
}

function tarixce() {
    if (tarixceDayandir) return;
    tarixceDayandir = onSnapshot(query(collection(fsdb, "transfer_logs"), where("fromId", "==", sessiya.docId)), (snap) => {
        const sira = snap.docs.map(d => d.data()).sort((a, b) => b.createdAt - a.createdAt);
        el("satisTarixce").innerHTML = sira.map(l => `
            <div class="${K.sira}"><div>
                <div style="font-weight:700;">${esc(l.toName)} <span style="font-size:11px;color:#fbbf24;">(ID ${esc(l.toId)})</span></div>
                <div style="font-size:12px;color:#94a3b8;">${new Date(l.createdAt).toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
            </div><b>${say(l.amount)} ${/jeton/i.test(l.type) ? "🪙" : "❤️"}</b></div>`).join("")
            || '<div style="font-size:13px;color:#94a3b8;">Hələ göndəriş yoxdur.</div>';
    }, e => { el("satisTarixce").textContent = "Tarixçə oxunmadı: " + e.message; });
}

function bagla() {
    el("satisSheet")?.classList.remove("open");
}

function sec(u) {
    secilen = u;
    el("satisNetice").replaceChildren();
    el("satisSecilen").innerHTML = u ? `✅ Seçildi: <b>${esc(u.username)}</b> (ID ${esc(kimlik(u))})` : "Oyunçu seçilməyib.";
}

async function axtar() {
    const q = el("satisAxtarInp").value.trim();
    if (!q) return;
    sec(null);
    const box = el("satisNetice");
    box.textContent = "Axtarılır...";
    const users = collection(fsdb, "users");
    const sorgular = [query(users, where("customId", "==", q), limit(5))];
    if (/^\d+$/.test(q)) sorgular.push(query(users, where("id", "==", Number(q)), limit(5)), query(users, where("customId", "==", Number(q)), limit(5)));
    // ad: əvvəlindən axtarılır, böyük/kiçik ilk hərf də yoxlanır
    for (const ad of new Set([q, q[0].toLocaleUpperCase("az") + q.slice(1), q[0].toLocaleLowerCase("az") + q.slice(1)])) {
        sorgular.push(query(users, where("username", ">=", ad), where("username", "<=", ad + "\uf8ff"), limit(10)));
    }
    try {
        const tapilan = new Map();
        for (const s of await Promise.all(sorgular.map(x => getDocs(x)))) {
            s.forEach(d => { if (d.id !== sessiya.docId) tapilan.set(d.id, { docId: d.id, ...d.data() }); });
        }
        box.replaceChildren();
        if (!tapilan.size) { box.textContent = "❌ Oyunçu tapılmadı."; return; }
        tapilan.forEach(u => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = K.sec;
            b.style.cssText = "display:block;width:100%;margin-bottom:6px;padding:10px;";
            b.textContent = `${u.username} (ID ${kimlik(u)})`;
            b.onclick = () => sec(u);
            box.appendChild(b);
        });
    } catch (e) { box.textContent = "❌ Xəta: " + e.message; }
}

async function gonder() {
    if (mesgul) return;
    if (!secilen) return alert("Əvvəlcə oyunçunu axtarıb seçin!");
    const jeton = Number(el("satisJetonInp").value || 0), bonus = Number(el("satisBonusInp").value || 0);
    if (![jeton, bonus].every(n => Number.isSafeInteger(n) && n >= 0) || !(jeton + bonus)) return alert("Düzgün miqdar yazın!");
    const hedef = secilen;
    if (!confirm(`${hedef.username} (ID ${kimlik(hedef)}) hesabına göndərilsin?\n${say(jeton)} jeton, ${say(bonus)} bonus`)) return;

    mesgul = true;
    el("satisGonder").disabled = true;
    try {
        const menRef = doc(fsdb, "users", sessiya.docId);
        const hedefRef = doc(fsdb, "users", hedef.docId);
        // balans yoxlaması, çıxma, göndərmə və tarixçə bir əməliyyatdır: ya hamısı olur, ya heç biri
        await runTransaction(fsdb, async (tx) => {
            const m = (await tx.get(menRef)).data();
            const h = await tx.get(hedefRef);
            if (!m || !satisIcazesi(m)) throw new Error("Satış paneliniz bağlanıb.");
            if (!h.exists()) throw new Error("Oyunçu tapılmadı.");
            const qalanJ = Number(m.satisJeton) || 0, qalanB = Number(m.satisBonus) || 0;
            if (jeton > qalanJ) throw new Error(`Satış balansında cəmi ${say(qalanJ)} jeton var.`);
            if (bonus > qalanB) throw new Error(`Satış balansında cəmi ${say(qalanB)} bonus var.`);

            tx.update(menRef, { satisJeton: qalanJ - jeton, satisBonus: qalanB - bonus });
            tx.update(hedefRef, { jetons: increment(jeton), hearts: increment(bonus) });
            for (const [miqdar, nov] of [[jeton, "Jeton"], [bonus, "Bonus (ürək)"]]) {
                if (!miqdar) continue;
                tx.set(doc(collection(fsdb, "transfer_logs")), {
                    fromId: sessiya.docId, fromName: m.username, fromRole: "dealer",
                    toName: hedef.username, toId: kimlik(hedef),
                    type: nov, amount: miqdar, createdAt: Date.now()
                });
            }
        });
        el("satisJetonInp").value = "";
        el("satisBonusInp").value = "";
        alert(`✅ ${hedef.username} hesabına göndərildi.`);
    } catch (e) {
        alert("❌ " + e.message);
    } finally {
        mesgul = false;
        el("satisGonder").disabled = false;
    }
}

if (sessiya && sessiya.docId) {
    qur();
    onSnapshot(doc(fsdb, "users", sessiya.docId), (s) => {
        men = s.data() || {};
        if (panelYeri) {
            if (men.role !== "mod") return;
            balansYaz();
            tarixce();
            return;
        }
        // mod satışı Mod Panelindən edir, profildə ayrıca düymə çıxmır
        const icaze = satisIcazesi(men) && men.role !== "mod";
        el("satisDuyme").style.display = icaze ? "block" : "none";
        if (icaze) balansYaz(); else bagla();
    });
}
