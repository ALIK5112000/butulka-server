const FON_WEBP_YOLU = "images/masa/fon.webp";
const YUKLEME_FON_YOLU = "images/yukleme.webp";

// ================== Yükləmə ekranını özü qurur (HTML/CSS lazım deyil) ==================
const YK_CSS = `
html body #yuklemeEkrani.yk{
  position:fixed;inset:0;z-index:99999;
  background:#12082b url("${YUKLEME_FON_YOLU}") center/cover no-repeat;
  display:flex;flex-direction:column;align-items:center;justify-content:space-between;
  padding:11vh 0 14vh;overflow:hidden;box-sizing:border-box;
  color:#fff;font-family:"Arial Black",Impact,Arial,sans-serif;
}
#yuklemeEkrani.yk *{box-sizing:border-box}

/* brend yazısı: ekranın yuxarısında, tərpənmir, yalnız rəngi parıldayır */
#yuklemeEkrani .yk-brend{
  position:absolute;left:0;right:0;top:9%;
  text-align:center;z-index:3;
  filter:drop-shadow(0 3px 2px rgba(0,0,0,.65)) drop-shadow(0 0 18px rgba(255,184,60,.45));
}
#yuklemeEkrani .yk-ad,#yuklemeEkrani .yk-seher{
  background-size:250% 100%;background-position:100% 0;
  -webkit-background-clip:text;background-clip:text;
  color:transparent;-webkit-text-fill-color:transparent;
  animation:ykParilti 2.8s linear infinite;
}
#yuklemeEkrani .yk-ad{
  font-size:min(14.5vw,74px);line-height:1.15;font-style:italic;letter-spacing:.01em;padding:0 .12em;
  display:inline-block;
  background-image:linear-gradient(105deg,#c98a12 0%,#ffd45a 30%,#fffbe6 45%,#ffd45a 58%,#c98a12 80%,#ffd45a 100%);
}
#yuklemeEkrani .yk-alt-setir{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:2px}
#yuklemeEkrani .yk-alt-setir i{width:14vw;max-width:70px;height:2px;background:linear-gradient(90deg,transparent,#ffd45a)}
#yuklemeEkrani .yk-alt-setir i:last-child{transform:scaleX(-1)}
#yuklemeEkrani .yk-seher{
  font-size:min(9vw,46px);line-height:1.2;letter-spacing:.38em;padding-left:.38em;
  background-image:linear-gradient(105deg,#19b8c9 0%,#5ff0ff 30%,#ffffff 45%,#5ff0ff 58%,#19b8c9 80%,#5ff0ff 100%);
}
/* emblem: images/yukleme-emblem.webp (tərpənmir, yalnız üstündən parıltı keçir) */
#yuklemeEkrani .yk-emblem{
  position:absolute;left:50%;top:43%;transform:translate(-50%,-50%);z-index:2;
  width:min(58.5vw,32vh,300px);aspect-ratio:1;
  filter:drop-shadow(0 4px 6px rgba(0,0,0,.5)) drop-shadow(0 0 14px rgba(255,184,60,.35));
}
#yuklemeEkrani .yk-emblem img{display:block;width:100%;height:100%}
#yuklemeEkrani .yk-emblem i{
  position:absolute;inset:0;
  background:linear-gradient(115deg,transparent 40%,rgba(255,250,225,.45) 50%,transparent 60%) 100% 0/300% 100% no-repeat;
  -webkit-mask:url("images/yukleme-emblem.webp") center/100% 100% no-repeat;
  mask:url("images/yukleme-emblem.webp") center/100% 100% no-repeat;
  animation:ykEmblem 2.8s linear infinite;
}
@keyframes ykEmblem{from{background-position:100% 0}to{background-position:0 0}}
@keyframes ykParilti{from{background-position:100% 0}to{background-position:-66.67% 0}}

/* şüşə panel */
#yuklemeEkrani .yk-panel{
  margin-top:auto;width:76%;max-width:420px;padding:14px 18px 16px;border-radius:40px;z-index:3;
  background:rgba(255,255,255,.12);
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
  border:1.5px solid rgba(255,255,255,.35);
  box-shadow:0 8px 30px rgba(0,0,0,.4),inset 0 0 12px rgba(255,255,255,.1);
}
#yuklemeEkrani .yk-yazi{
  display:flex;justify-content:space-between;color:#fff;
  font:700 14px Arial,sans-serif;letter-spacing:.08em;margin:0 6px 8px;
}
#yuklemeEkrani .yk-yazi #ykFaiz{color:#c58bff}
#yuklemeEkrani .yk-bar{
  height:22px;border-radius:20px;padding:3px;
  background:rgba(20,10,50,.7);border:1.5px solid rgba(255,255,255,.3);
}
#yuklemeEkrani #ykDolu{
  height:100%;width:0;border-radius:20px;
  background:linear-gradient(90deg,#5b6dff,#9b4dff,#d36bff);
  box-shadow:0 0 12px #b36bff;transition:width .25s ease;
}
`;

function yukleEkraniniQur() {
  const ye = document.getElementById("yuklemeEkrani");
  if (!ye) return;

  if (!document.getElementById("ykStil")) {
    const st = document.createElement("style");
    st.id = "ykStil";
    st.textContent = YK_CSS;
    document.head.appendChild(st);
  }

  ye.classList.add("aktiv", "yk");
  ye.innerHTML = `
    <div class="yk-brend">
      <div class="yk-ad">BUTULKA</div>
      <div class="yk-alt-setir"><i></i><span class="yk-seher">BAKU</span><i></i></div>
    </div>
    <div class="yk-emblem"><img src="images/yukleme-emblem.webp" alt="" decoding="async" fetchpriority="high"><i></i></div>
    <div class="yk-panel">
      <div class="yk-yazi"><span>YÜKLƏNİR...</span><span id="ykFaiz">0%</span></div>
      <div class="yk-bar"><div id="ykDolu"></div></div>
    </div>
  `;

  // fon şəklini əvvəlcədən yüklə
  const im = new Image();
  im.src = YUKLEME_FON_YOLU;
}
yukleEkraniniQur();

function faiziYaz(f) {
  const b = document.getElementById("ykDolu");
  const y = document.getElementById("ykFaiz");
  if (b) b.style.width = f + "%";
  if (y) y.textContent = Math.round(f) + "%";
}

// ================== Qalan məntiq ==================
let acildi = false;
let timer = null;
let fallbackTimer = null;

function yuklemeniSil() {
  const ye = document.getElementById("yuklemeEkrani");
  if (ye) {
    ye.classList.remove("aktiv");
    ye.style.opacity = "0";
    ye.style.display = "none";
    ye.remove();
  }
}

function oyunuAc() {
  if (acildi) return;
  acildi = true;
  window.__oyunYuklendi = true;

  try {
    sessionStorage.setItem("oyunYuklendi", "1");
    sessionStorage.removeItem("masaYoneldirilir");
    sessionStorage.removeItem("masaKecidiNoYukleme");
  } catch (e) {}

  clearInterval(timer);
  clearTimeout(fallbackTimer);
  timer = null;
  fallbackTimer = null;

  faiziYaz(100);

  const oe = document.getElementById("oyunEkrani");
  if (oe) {
    oe.style.opacity = "1";
    oe.style.visibility = "visible";
    oe.classList.add("aktiv");
  }

  yuklemeniSil();
}

function taxtaFonunuBaslat() {
  const taxta = document.getElementById("taxta");
  if (taxta && !taxta.style.backgroundImage) {
    taxta.style.backgroundImage = `url("${FON_WEBP_YOLU}")`;
  }
  const img = new Image();
  img.src = FON_WEBP_YOLU;
}

function xetaQutusuGoster(metn) {
  try {
    const d = document.createElement("div");
    d.style.cssText =
      "position:fixed;left:0;right:0;top:0;max-height:60%;overflow:auto;z-index:999999;" +
      "background:#b00020;color:#fff;font:12px monospace;padding:8px;white-space:pre-wrap";
    d.textContent = metn;
    d.addEventListener("click", () => d.remove());
    (document.body || document.documentElement).appendChild(d);
  } catch (e) {}
}

function masaniBirDefeBasla() {
  if (window.__masaBaslandi) return window.__masaBaslandi;

  const hasMasa = new URLSearchParams(location.search).has("masa");
  if (!hasMasa) {
    try { sessionStorage.setItem("masaYoneldirilir", "1"); } catch (e) {}
  }

  taxtaFonunuBaslat();

  // masa.js dinamik yüklənir: fayl və ya onun importları xətalı olsa belə
  // yükləmə ekranı donmur, xəta isə qırmızı qutuda göstərilir.
  window.__masaBaslandi = import("./masa.js")
    .then((m) => {
      if (typeof m.masaniBasla !== "function") {
        throw new Error(
          "masa.js içində masaniBasla yoxdur. Tapılan export-lar: [" +
          Object.keys(m).join(", ") + "]. Yəni brauzer/GitHub köhnə masa.js verir."
        );
      }
      return m.masaniBasla();
    })
    .catch((err) => {
      console.error("Masa xətası:", err);
      xetaQutusuGoster(
        "MASA XƏTASI: " + ((err && (err.stack || err.message)) || err) +
        "\n\n(bağlamaq üçün toxun)"
      );
    });

  return window.__masaBaslandi;
}

function masaHazirOlanaQeder(maksMs) {
  const gozle = new Promise((r) => setTimeout(r, maksMs));
  const masa = window.__masaBaslandi || Promise.resolve();
  return Promise.race([masa.catch(() => {}), gozle]);
}

(function yuklemeniBaslat() {
  let yoneldirilir = false;
  let kecidNoYukleme = false;
  try {
    yoneldirilir = sessionStorage.getItem("masaYoneldirilir") === "1";
    kecidNoYukleme = sessionStorage.getItem("masaKecidiNoYukleme") === "1";
  } catch (e) {}

  masaniBirDefeBasla();

  // Yükləmə ekranı oyunçu masada göründükdən sonra bağlanır (maksimum 5 saniyə gözləyir)
  let faiz = (yoneldirilir || kecidNoYukleme) ? 60 : 35;
  faiziYaz(faiz);

  timer = setInterval(() => {
    if (acildi) {
      clearInterval(timer);
      return;
    }
    faiz = Math.min(92, faiz + 6);
    faiziYaz(faiz);
  }, 120);

  masaHazirOlanaQeder(5000).then(() => oyunuAc());

  fallbackTimer = setTimeout(() => {
    oyunuAc();
  }, 6000);
})();
