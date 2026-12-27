// Eyni telefondan açılan hesabları tapmaq üçün: brauzerə təsadüfi nömrə verilir və hesaba yazılır.
import { fsdb } from "./firebase.js";
import { doc, updateDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

(async () => {
    try {
        const me = JSON.parse(localStorage.getItem("currentUser") || "{}");
        if (!me.docId) return;
        let id = localStorage.getItem("cihazId");
        if (!id) {
            id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
            localStorage.setItem("cihazId", id);
        }
        const yazildi = `cihazYazildi_${me.docId}_${id}`;   // hər hesab üçün bir dəfə yazılır
        if (localStorage.getItem(yazildi)) return;
        await updateDoc(doc(fsdb, "users", me.docId), { cihazlar: arrayUnion(id) });
        localStorage.setItem(yazildi, "1");
    } catch (e) { console.warn(e); }
})();
