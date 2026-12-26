// js/oyun/rol-lent-stiller.js
// Admin / Adminka / Mod lentinin stilləri. Həm oyun, həm admin panel buradan istifadə edir.
export const ROL_STILLER = {
    qizil:    { ad: "Qızılı",    fon: "linear-gradient(180deg,#ffe27a,#f6b51e)", yazi: "#4a2e00", cerceve: "#b97d05" },
    qirmizi:  { ad: "Qırmızı",   fon: "linear-gradient(180deg,#ff6b6b,#c4161c)", yazi: "#ffffff", cerceve: "#ffd36a" },
    goy:      { ad: "Göy",       fon: "linear-gradient(180deg,#6cc4ff,#1763d6)", yazi: "#ffffff", cerceve: "#cfe8ff" },
    yasil:    { ad: "Yaşıl",     fon: "linear-gradient(180deg,#8be36a,#27962f)", yazi: "#ffffff", cerceve: "#e2ffd4" },
    benovse:  { ad: "Bənövşəyi", fon: "linear-gradient(180deg,#c88bff,#6d22c9)", yazi: "#ffffff", cerceve: "#ecd6ff" },
    pembe:    { ad: "Çəhrayı",   fon: "linear-gradient(180deg,#ff9ed0,#e0327f)", yazi: "#ffffff", cerceve: "#ffe0ef" },
    qara:     { ad: "Qara-qızılı", fon: "linear-gradient(180deg,#3a3a3a,#0d0d0d)", yazi: "#ffd45c", cerceve: "#ffd45c" },
    reng:     { ad: "Rəngarəng", fon: "linear-gradient(90deg,#ff3d6e,#ffb02e,#35d07f,#2f9bff,#b14dff,#ff3d6e)", yazi: "#ffffff", cerceve: "#ffffff", hereket: true }
};

export const ROL_ILKIN = {
    admin:   { yazi: "Admin",   stil: "qizil" },
    adminka: { yazi: "Adminka", stil: "qizil" },
    mod:     { yazi: "Mod",     stil: "qizil" }
};

if (typeof document !== "undefined" && !document.getElementById("rolLentStil")) {
    const s = document.createElement("style");
    s.id = "rolLentStil";
    s.textContent =
        ".rol-lent{display:inline-flex;align-items:center;gap:.25em;height:1.75em;padding:0 .6em;border:.09em solid;border-radius:1em;" +
        "font:700 2.4vw/1 Roboto,system-ui,sans-serif;white-space:nowrap;box-sizing:border-box;box-shadow:0 .15em .35em rgba(0,0,0,.4);" +
        "pointer-events:none;-webkit-user-select:none;user-select:none;text-shadow:none}" +
        ".rol-lent svg{width:1.15em;height:1.15em;flex:none;fill:currentColor}" +
        ".rol-lent.hereket{background-size:300% 100%!important;animation:rolLentAx 3s linear infinite;text-shadow:0 0 .2em rgba(0,0,0,.6)}" +
        "@keyframes rolLentAx{to{background-position:150% 0}}";
    document.head.appendChild(s);
}

const TAC = '<svg viewBox="0 0 24 24"><path d="M3 18L2 6l6 5 4-8 4 8 6-5-1 12zM3 20h18v2H3z"/></svg>';

export function rolLentQur(yazi, stilAdi) {
    const st = ROL_STILLER[stilAdi] || ROL_STILLER.qizil;
    const e = document.createElement("span");
    e.className = "rol-lent" + (st.hereket ? " hereket" : "");
    e.style.background = st.fon;
    e.style.color = st.yazi;
    e.style.borderColor = st.cerceve;
    e.innerHTML = TAC + "<b></b>";
    e.lastChild.textContent = yazi;
    return e;
}
