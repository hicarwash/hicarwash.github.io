// ВСТАВЬТЕ СЮДА настройки вашего проекта Firebase
// (Firebase Console → Project settings → Your apps → Web app → SDK setup → Config).
// Пока здесь null, приложение работает в режиме «заявка по SMS».
window.HICAR_FIREBASE = {
  apiKey: "AIzaSyDJjWE3JZq6r4PCT8OlgkOWzeX_6wlnhz0",
  authDomain: "hicar-carwash.firebaseapp.com",
  projectId: "hicar-carwash",
  storageBucket: "hicar-carwash.firebasestorage.app",
  messagingSenderId: "429048354467",
  appId: "1:429048354467:web:83cd1b3f74fb49ce26d116"
};
/* пример:
window.HICAR_FIREBASE = {
  apiKey: "AIza...",
  authDomain: "hicar-carwash.firebaseapp.com",
  projectId: "hicar-carwash",
  storageBucket: "hicar-carwash.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abc123"
};
*/

// Push-уведомления в Android-приложении. Включайте true ТОЛЬКО после того,
// как положили google-services.json в android/app/ (иначе приложение упадёт при запуске).
window.HICAR_PUSH = false;
