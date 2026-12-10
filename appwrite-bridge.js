// =======================================================================
// APPWRITE BRIDGE - Adapter Appwrite Auth & Databases untuk app.js
// =======================================================================
const { Client, Account, Databases, ID, Query } = window.Appwrite;

const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6b1a2b220006ce39bc90';
const DB_ID = '6b1a2e35003a5acc537b';

const TABLES = {
  karyawan: '6b1a2ee8000d826d5340',
  hardware: '6b1a2ed8000823da6112',
  kebun: '6b1a2ef20028e7bb7427',
  jabatan: '6b1a2f0e001e0f66865e',
  network: '6b1a2f150038c1aebb3e',
  kendaraan: '6b1a2f2200044c229f1a',
  kehadiran: '6b1a52c900382eb111e8',
  user_profiles: '6b1a2f2f00347d1d0b40',
  activity_logs: '6b1a2f370007cd5d2682',
  settings: '6b1a2f4600272bb24995'
};

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

const account = new Account(client);
const databases = new Databases(client);

// --- UTILITAS ID & SERIALISASI ---
function getTableId(colName) {
  const id = TABLES[colName];
  if (!id || id.startsWith('ISI_ID_')) {
    throw new Error(`Table ID untuk "${colName}" belum diisi di appwrite-bridge.js.`);
  }
  return id;
}

// Appwrite $id hanya izinkan [a-zA-Z0-9._-] maks 36 karakter (tidak boleh '@')
function toAppwriteDocId(colName, rawId) {
  if (colName !== 'user_profiles') return rawId;
  const clean = String(rawId || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '_');
  if (clean.length <= 36) return clean;
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) - hash + clean.charCodeAt(i)) | 0;
  }
  return `u_${Math.abs(hash).toString(36)}_${clean.slice(0, 22)}`;
}

function packRecord(colName, docId, dataObj) {
  const json = JSON.stringify(dataObj || {});
  if (colName === 'settings') {
    return { key: String(docId), value: json };
  }
  return { payload: json };
}

function unpackRecord(colName, appwriteDoc) {
  if (!appwriteDoc) return {};
  const rawJson = colName === 'settings' ? appwriteDoc.value : appwriteDoc.payload;
  if (typeof rawJson === 'string' && rawJson.trim()) {
    try {
      return JSON.parse(rawJson);
    } catch (e) {
      console.warn('Gagal parse payload:', appwriteDoc.$id, e);
    }
  }
  const clone = { ...appwriteDoc };
  Object.keys(clone).forEach(k => { if (k.startsWith('$')) delete clone[k]; });
  return clone;
}

function mapAuthError(err) {
  const type = err && err.type ? err.type : '';
  const code = err && err.code ? err.code : 0;
  const wrapped = new Error((err && err.message) || 'Terjadi kesalahan autentikasi.');
  if (type === 'user_invalid_credentials' || code === 401) {
    wrapped.code = 'auth/invalid-credential';
  } else if (type === 'general_rate_limit_exceeded' || code === 429) {
    wrapped.code = 'auth/too-many-requests';
  } else if (type === 'password_recently_used' || type === 'general_argument_invalid') {
    wrapped.code = 'auth/weak-password';
  } else {
    wrapped.code = type || String(code);
  }
  return wrapped;
}

// --- AUTENTIKASI APPWRITE ---
export const auth = { currentUser: null };
const authListeners = new Set();
let authInitialized = false;
let pendingOldPassword = '';

function toUserObj(u) {
  return u ? { uid: u.$id, email: u.email, displayName: u.name || '' } : null;
}

function notifyAuth(user) {
  auth.currentUser = user;
  authListeners.forEach(cb => {
    try { cb(user); } catch (e) { console.error(e); }
  });
}

export function onAuthStateChanged(_auth, callback) {
  authListeners.add(callback);
  if (authInitialized) {
    Promise.resolve().then(() => callback(auth.currentUser));
  } else {
    authInitialized = true;
    account.get()
      .then(u => notifyAuth(toUserObj(u)))
      .catch(() => notifyAuth(null));
  }
  return () => authListeners.delete(callback);
}

export async function signInWithEmailAndPassword(_auth, email, password) {
  try {
    try { await account.deleteSession('current'); } catch (_) {}
    await account.createEmailPasswordSession(email, password);
    const u = await account.get();
    const user = toUserObj(u);
    authInitialized = true;
    notifyAuth(user);
    return { user };
  } catch (err) {
    throw mapAuthError(err);
  }
}

export async function signOut() {
  try { await account.deleteSession('current'); } catch (_) {}
  notifyAuth(null);
}

export const EmailAuthProvider = {
  credential(email, password) {
    return { email, password };
  }
};

export async function reauthenticateWithCredential(user, credential) {
  pendingOldPassword = credential ? credential.password : '';
  return { user };
}

export async function updateProfile(user, { displayName }) {
  try {
    await account.updateName(displayName);
    if (user) user.displayName = displayName;
    if (auth.currentUser) auth.currentUser.displayName = displayName;
  } catch (err) {
    throw mapAuthError(err);
  }
}

export async function updatePassword(_user, newPassword) {
  try {
    await account.updatePassword(newPassword, pendingOldPassword || undefined);
    pendingOldPassword = '';
  } catch (err) {
    pendingOldPassword = '';
    throw mapAuthError(err);
  }
}

// --- DATABASE APPWRITE ---
export const db = { _provider: 'appwrite', dbId: DB_ID };

export function collection(_db, colName) {
  return { _type: 'col', col: colName };
}

export function doc(target, colName, docId) {
  if (target && target._type === 'col') {
    const newId = ID.unique();
    return { _type: 'doc', col: target.col, id: newId, path: `${target.col}/${newId}` };
  }
  const id = String(docId);
  return { _type: 'doc', col: colName, id, path: `${colName}/${id}` };
}

export function query(colRef, ...constraints) {
  return { _type: 'query', col: colRef.col, constraints };
}

export function where(field, op, value) {
  return { _type: 'where', field, op, value };
}

export function orderBy(field, dir = 'asc') {
  return { _type: 'orderBy', field, dir };
}

export function limit(n) {
  return { _type: 'limit', n };
}

export function serverTimestamp() {
  return new Date().toISOString();
}

async function fetchAllAppwriteDocs(colName) {
  const tableId = getTableId(colName);
  const all = [];
  let cursor = null;
  while (true) {
    const queries = [Query.limit(100)];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const res = await databases.listDocuments(DB_ID, tableId, queries);
    all.push(...res.documents);
    if (res.documents.length < 100) break;
    cursor = res.documents[res.documents.length - 1].$id;
  }
  return all;
}

function applyConstraints(items, constraints = []) {
  let result = [...items];
  for (const c of constraints) {
    if (c._type === 'where') {
      if (c.op === '==') {
        result = result.filter(d => d._data[c.field] === c.value);
      } else if (c.op === 'in' && Array.isArray(c.value)) {
        result = result.filter(d => c.value.includes(d._data[c.field]));
      }
    } else if (c._type === 'orderBy') {
      const mult = c.dir === 'desc' ? -1 : 1;
      result.sort((a, b) => {
        const va = a._data[c.field] ?? '';
        const vb = b._data[c.field] ?? '';
        if (va < vb) return -1 * mult;
        if (va > vb) return 1 * mult;
        return 0;
      });
    } else if (c._type === 'limit') {
      result = result.slice(0, c.n);
    }
  }
  return result;
}

export async function getDoc(docRef) {
  const tableId = getTableId(docRef.col);
  const appwriteId = toAppwriteDocId(docRef.col, docRef.id);
  try {
    const raw = await databases.getDocument(DB_ID, tableId, appwriteId);
    const data = unpackRecord(docRef.col, raw);
    return { exists: () => true, id: docRef.id, data: () => data, ref: docRef };
  } catch (err) {
    if (err && err.code === 404) {
      return { exists: () => false, id: docRef.id, data: () => undefined, ref: docRef };
    }
    throw err;
  }
}

export async function getDocs(target) {
  const colName = target.col;
  const rawDocs = await fetchAllAppwriteDocs(colName);
  let wrapped = rawDocs.map(raw => {
    const parsed = unpackRecord(colName, raw);
    return {
      id: raw.$id,
      _data: parsed,
      data: () => parsed,
      ref: { _type: 'doc', col: colName, id: raw.$id, path: `${colName}/${raw.$id}` }
    };
  });
  if (target._type === 'query') {
    wrapped = applyConstraints(wrapped, target.constraints);
  }
  return { docs: wrapped, empty: wrapped.length === 0, size: wrapped.length };
}

export async function addDoc(colRef, dataObj) {
  const tableId = getTableId(colRef.col);
  const newId = ID.unique();
  await databases.createDocument(DB_ID, tableId, newId, packRecord(colRef.col, newId, dataObj));
  return { _type: 'doc', col: colRef.col, id: newId, path: `${colRef.col}/${newId}` };
}

export async function setDoc(docRef, dataObj, options = {}) {
  const tableId = getTableId(docRef.col);
  const appwriteId = toAppwriteDocId(docRef.col, docRef.id);
  let finalData = { ...dataObj };
  let exists = false;
  try {
    const current = await databases.getDocument(DB_ID, tableId, appwriteId);
    exists = true;
    if (options.merge) {
      finalData = { ...unpackRecord(docRef.col, current), ...dataObj };
    }
  } catch (err) {
    if (!err || err.code !== 404) throw err;
  }
  const packed = packRecord(docRef.col, docRef.id, finalData);
  if (exists) {
    await databases.updateDocument(DB_ID, tableId, appwriteId, packed);
  } else {
    await databases.createDocument(DB_ID, tableId, appwriteId, packed);
  }
}

export async function updateDoc(docRef, partialData) {
  await setDoc(docRef, partialData, { merge: true });
}

export async function deleteDoc(docRef) {
  const tableId = getTableId(docRef.col);
  const appwriteId = toAppwriteDocId(docRef.col, docRef.id);
  await databases.deleteDocument(DB_ID, tableId, appwriteId);
}

export function writeBatch() {
  const ops = [];
  return {
    set(docRef, data, options) { ops.push({ type: 'set', docRef, data, options }); },
    update(docRef, data) { ops.push({ type: 'update', docRef, data }); },
    delete(docRef) { ops.push({ type: 'delete', docRef }); },
    async commit() {
      for (const op of ops) {
        if (op.type === 'set') await setDoc(op.docRef, op.data, op.options);
        else if (op.type === 'update') await updateDoc(op.docRef, op.data);
        else if (op.type === 'delete') await deleteDoc(op.docRef);
      }
    }
  };
}

export function onSnapshot(target, onNext, onError) {
  let active = true;
  let timer = null;
  const colName = target.col;
  const tableId = getTableId(colName);

  const emit = async () => {
    if (!active) return;
    try {
      const snap = target._type === 'doc' ? await getDoc(target) : await getDocs(target);
      if (active) onNext(snap);
    } catch (err) {
      if (active && onError) onError(err);
    }
  };

  emit();

  let unsubRealtime = null;
  try {
    unsubRealtime = client.subscribe(
      `databases.${DB_ID}.collections.${tableId}.documents`,
      () => {
        clearTimeout(timer);
        timer = setTimeout(emit, 250);
      }
    );
  } catch (err) {
    console.warn(`Realtime fallback untuk ${colName}:`, err);
  }

  return () => {
    active = false;
    clearTimeout(timer);
    if (typeof unsubRealtime === 'function') {
      try { unsubRealtime(); } catch (_) {}
    }
  };
}