// js/core/firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const realVaxtConfig = {
  apiKey: "AIzaSyAC8wwZfufTvwW8e3kh1T_Zsdt0MhMzhiM",
  authDomain: "butulka-baku.firebaseapp.com",
  databaseURL: "https://butulka-baku-default-rtdb.firebaseio.com",
  projectId: "butulka-baku",
  storageBucket: "butulka-baku.firebasestorage.app",
  messagingSenderId: "798290035471",
  appId: "1:798290035471:web:62348a3b2e8e5cfeb6347a"
};

const istifadeciConfig = {
  apiKey: "AIzaSyAANVVrJKhZyaCErn8YFNVTUPF70A9xlmQ",
  authDomain: "butulka-baku-istifadeci-bazasi.firebaseapp.com",
  projectId: "butulka-baku-istifadeci-bazasi",
  storageBucket: "butulka-baku-istifadeci-bazasi.firebasestorage.app",
  messagingSenderId: "52438073026",
  appId: "1:52438073026:web:1c4a0a8d1fc1ce5f78455b"
};

const rtApp = initializeApp(realVaxtConfig, "realvaxt");
const userApp = initializeApp(istifadeciConfig, "istifadeci");

export const rtdb = getDatabase(rtApp);
export const fsdb = getFirestore(userApp);

// Realtime Database üçün anonim giriş: bu fayldan istifadə edən modullar giriş bitəndən sonra işə düşür
const rtAuth = getAuth(rtApp);
try {
  await rtAuth.authStateReady();
  if (!rtAuth.currentUser) await signInAnonymously(rtAuth);
} catch (e) {
  console.error("anonim giriş:", e);
}

// Firestore sorğuları giriş sessiyasını gözləsin deyə auth burada işə salınır
const auth = getAuth(userApp);
// Oyun səhifəsində sessiyası olmayan (köhnə girişlə qalan) oyunçu yenidən girişə göndərilir
if (/\/oyun(\.html)?$/.test(location.pathname)) {
onAuthStateChanged(auth, (u) => {
  if (!u && localStorage.getItem("currentUser")) {
    localStorage.removeItem("currentUser");
    location.replace("index.html");
  }
});
}
