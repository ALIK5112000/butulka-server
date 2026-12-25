/* js/oyun/hediyye/chat-bildiris.js
 * Göndərilən hədiyyəni çata yazır: [göndərən] [hədiyyə] xN » [alan]
 * (sətri chat.js çəkir). Eyni adam eyni adama eyni hədiyyəni ardıcıl atanda say artır və sətir ən aşağıya düşür.
 * Başqa hədiyyəyə keçəndə köhnə say bağlanır: geri qayıdanda yeni sətir 1-dən başlayır.
 */
import { rtdb } from '../../core/firebase.js';
import { MASA_NOMRESI } from '../../core/config.js';
import { ref, push, set, update, query, limitToLast, onChildAdded, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

const CHAT_YOL = `masalar/${MASA_NOMRESI}/chat`;
const BIRLESME_MS = 5000; // bu müddətdə təkrar atılan hədiyyə eyni sətirdə sayılır
const sonSetirler = new Map();

// Çatdakı ən son mesajın açarı: sətrim hələ sondadırmı, yoxsa kimsə ondan sonra yazıb?
let sonMesajAcari = null;
onChildAdded(query(ref(rtdb, CHAT_YOL), limitToLast(1)), (s) => { sonMesajAcari = s.key; });

export function chatHediyyeYaz(cfg, gonderenUid, alanUid, sekilIdx) {
  if (!gonderenUid || !alanUid) return;
  const img = (cfg.sekiller && cfg.sekiller[sekilIdx]) || cfg.sekil || '';
  const acar = `${gonderenUid}_${alanUid}_${cfg.id}`;
  const indi = Date.now();

  // Başqa hədiyyəyə keçilib: bu göndərənin qalan hədiyyələrinin sayı bağlanır
  sonSetirler.forEach((v, k) => {
    if (v.gonderen === String(gonderenUid) && v.hediyye !== cfg.id) sonSetirler.delete(k);
  });

  let s = sonSetirler.get(acar);
  const davam = !!s && indi - s.vaxt < BIRLESME_MS;

  // Sətrim hələ ən sondadır: yalnız say artır
  if (davam && s.ref.key === sonMesajAcari) {
    s.say += 1;
    s.vaxt = indi;
    update(s.ref, { c: s.say, img }).catch(() => {});
    return;
  }

  const kohne = davam ? s.ref.key : null;
  s = {
    ref: push(ref(rtdb, CHAT_YOL)),
    say: davam ? s.say + 1 : 1,
    vaxt: indi,
    gonderen: String(gonderenUid),
    hediyye: cfg.id
  };
  sonSetirler.set(acar, s);
  const setir = {
    isHediyyeNotice: true,
    uid: String(gonderenUid),
    hedef: String(alanUid),
    img,
    img0: cfg.sekil || '',
    c: s.say,
    vaxt: serverTimestamp()
  };

  if (!kohne) {
    set(s.ref, setir).catch(() => {});
    return;
  }

  // Aradan başqa mesaj keçib: köhnə sətir silinir, say ilə birlikdə ən aşağıda yenidən yazılır
  setir.evez = kohne;
  update(ref(rtdb, CHAT_YOL), { [kohne]: null, [s.ref.key]: setir }).catch(() => {});
}
