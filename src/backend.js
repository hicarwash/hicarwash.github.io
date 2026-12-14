// Hi car wash — Firebase backend (bundled to web/app/hicar-fb.js as window.HB)
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithEmailAndPassword, signOut, onAuthStateChanged, GoogleAuthProvider, linkWithPopup, signInWithPopup, signInWithCredential, linkWithCredential } from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, collection, addDoc, doc, updateDoc, getDoc, setDoc,
  query, where, orderBy, limit, onSnapshot, serverTimestamp
} from 'firebase/firestore';

const cfg = window.HICAR_FIREBASE;
const HB = { on: false };
window.HB = HB;

if (cfg && cfg.apiKey && cfg.projectId) {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  let db;
  try { db = initializeFirestore(app, { localCache: persistentLocalCache() }); }
  catch (e) { db = initializeFirestore(app, {}); }
  const col = collection(db, 'bookings');
  HB.on = true;

  // wait for a signed-in user (anonymous for customers)
  const ready = new Promise(res => {
    const off = onAuthStateChanged(auth, u => { if (u) { off(); res(u); } });
  });
  HB.user = () => auth.currentUser;

  // ---------- customer ----------
  // wait until Firebase has restored the saved session (Google or anonymous),
  // only then create an anonymous user if there is none
  let starting = null;
  HB.startCustomer = () => (starting ??= (async () => {
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
    return auth.currentUser;
  })().finally(() => { starting = null; }));
  const FIELDS = ['svc','freq','int','model','plate','size','city','detail','park','date','time','name','phone','memo','lang','pushToken','extraNames','est'];
  HB.submit = async (b) => {
    // sign in (retry once on a slow network)
    let u;
    try { u = await HB.startCustomer(); }
    catch (e) { await new Promise(r => setTimeout(r, 1500)); u = await HB.startCustomer(); }
    const data = { uid: u.uid, status: 'new', createdAt: serverTimestamp() };
    for (const k of FIELDS) if (b[k] !== undefined && b[k] !== null) data[k] = b[k];
    // id is made on the phone, so the write is queued offline and never duplicated
    const ref = doc(col);
    const sent = setDoc(ref, data);
    return { id: ref.id, sent };
  };
  HB.watchMine = async (cb, onErr) => {
    const u = await HB.startCustomer();
    const q = query(col, where('uid', '==', u.uid), limit(100));
    const t = b => (b.createdAt && b.createdAt.toMillis) ? b.createdAt.toMillis() : Date.now();
    return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => t(b) - t(a))), onErr);
  };
  // ---------- customer account (Google) ----------
  HB.onUser = (cb) => onAuthStateChanged(auth, cb);
  HB.googleLogin = async () => {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    const cur = auth.currentUser;
    if (cur && cur.isAnonymous) {
      try { return (await linkWithPopup(cur, p)).user; }
      catch (e) {
        if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') {
          const cred = GoogleAuthProvider.credentialFromError(e);
          if (cred) return (await signInWithCredential(auth, cred)).user;
        }
        throw e;
      }
    }
    return (await signInWithPopup(auth, p)).user;
  };
  // APK: Google sign-in happens in Chrome, the ID token comes back to the app
  HB.googleIdToken = async () => {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    const r = await signInWithPopup(auth, p);
    const c = GoogleAuthProvider.credentialFromResult(r);
    return c && c.idToken;
  };
  HB.googleWithIdToken = async (idToken) => {
    await auth.authStateReady();
    const cred = GoogleAuthProvider.credential(idToken);
    const cur = auth.currentUser;
    if (cur && cur.isAnonymous) {
      try { return (await linkWithCredential(cur, cred)).user; }
      catch (e) { if (e.code !== 'auth/credential-already-in-use' && e.code !== 'auth/email-already-in-use') throw e; }
    }
    return (await signInWithCredential(auth, cred)).user;
  };
  HB.customerLogout = async () => { await signOut(auth); await signInAnonymously(auth); };
  HB.getProfile = async () => { const u = auth.currentUser; if (!u || u.isAnonymous) return null; const d = await getDoc(doc(db, 'users', u.uid)); return d.exists() ? d.data() : {}; };
  HB.saveProfile = async (data) => { const u = auth.currentUser; if (!u || u.isAnonymous) return; await setDoc(doc(db, 'users', u.uid), { ...data, updatedAt: serverTimestamp() }, { merge: true }); };
  HB.requestCancel = (id) => updateDoc(doc(db, 'bookings', id), { status: 'cancel_req' });

  // ---------- admin ----------
  HB.onAuth = (cb) => onAuthStateChanged(auth, cb);
  HB.login = (email, pw) => signInWithEmailAndPassword(auth, email, pw);
  HB.logout = () => signOut(auth);
  HB.isAdmin = async () => {
    const u = auth.currentUser; if (!u || u.isAnonymous) return false;
    try { return (await getDoc(doc(db, 'admins', u.uid))).exists(); } catch (e) { return false; }
  };
  HB.watchAll = (cb, onErr) => {
    const q = query(col, orderBy('createdAt', 'desc'), limit(500));
    return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })), s.docChanges()), onErr);
  };
  HB.getSite = async () => { const d = await getDoc(doc(db, 'site', 'content')); return d.exists() ? JSON.parse(d.data().json || '{}') : {}; };
  HB.saveSite = (obj) => setDoc(doc(db, 'site', 'content'), { json: JSON.stringify(obj), updatedAt: serverTimestamp() });
  HB.update = (id, data) => updateDoc(doc(db, 'bookings', id), { ...data, updatedAt: serverTimestamp() });
}
