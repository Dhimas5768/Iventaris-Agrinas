// =======================================================================
// APPWRITE BRIDGE - Adapter Appwrite Auth & Databases untuk app.js
// =======================================================================
if (!window.Appwrite) {
  throw new Error('SDK Appwrite belum termuat. Pastikan koneksi internet aktif dan muat ulang halaman.');
}
const { Client, Account, Databases, ID, Query } = window.Appwrite;
const IMPORT_THROTTLE_MS = 350;

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isRateLimitError(error) {
  return Boolean(error && (
    Number(error.code) === 429 ||
    error.type === 'general_rate_limit_exceeded'
  ));
}

async function retryRateLimitedRequest(operation, retries = 2, delayMs = IMPORT_THROTTLE_MS) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isRateLimitError(error) || attempt >= retries) throw error;
      await wait(delayMs * (attempt + 1));
    }
  }
}

const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6b1a2b220006ce39bc90';
const DB_ID = '6b1a2e35003a5acc537b';

const TABLES = {
  karyawan: '6b1a2ee8000d826d5340',
  hardware: '6b1a2ed8000823da6112',
  kebun: '6b1a2ef20028e7bb7427',
  jabatan: '6b1a2f0e001e0f66865e',
  network: '6b1a2f150038c1aebb3e',
  laporan_it: '6b2091ff0036a7239419',
  user_profiles: '6b1a2f2f00347d1d0b40',
  activity_logs: '6b1a2f370007cd5d2682',
  settings: '6b1a2f4600272bb24995'
};

const warnedMissingTables = new Set();

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

const account = new Account(client);
const databases = new Databases(client);

// --- UTILITAS ID & SERIALISASI ---
export function isTableConfigured(colName) {
  const id = String(TABLES[colName] || '').trim();
  return Boolean(id && !/^\[?ISI_/i.test(id));
}

function getTableId(colName) {
  const id = String(TABLES[colName] || '').trim();
  if (!isTableConfigured(colName)) {
    throw new Error(`Collection ID untuk "${colName}" belum diisi di appwrite-bridge.js.`);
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
      const parsed = JSON.parse(rawJson);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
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

function toUserObj(u) {
  return u ? { uid: u.$id, email: u.email, displayName: u.name || '' } : null;
}

function invokeAuthCallback(callback, user) {
  Promise.resolve()
    .then(() => callback(user))
    .catch(error => console.error('Gagal memproses perubahan autentikasi:', error));
}

function notifyAuth(user) {
  auth.currentUser = user;
  authListeners.forEach(callback => invokeAuthCallback(callback, user));
}

export function onAuthStateChanged(_auth, callback) {
  authListeners.add(callback);
  if (authInitialized) {
    invokeAuthCallback(callback, auth.currentUser);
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

export async function updateProfile(user, { displayName }) {
  try {
    await account.updateName(displayName);
    if (user) user.displayName = displayName;
    if (auth.currentUser) auth.currentUser.displayName = displayName;
  } catch (err) {
    throw mapAuthError(err);
  }
}

export async function updatePassword(_user, newPassword, oldPassword) {
  try {
    if (typeof oldPassword !== 'string' || oldPassword.length === 0) {
      const error = new Error('Password lama wajib diisi untuk mengganti password.');
      error.code = 'auth/invalid-credential';
      throw error;
    }
    await account.updatePassword(newPassword, oldPassword);
  } catch (err) {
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
    const res = await retryRateLimitedRequest(
      () => databases.listDocuments(DB_ID, tableId, queries)
    );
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
  if (!isTableConfigured(docRef.col)) {
    return { exists: () => false, id: docRef.id, data: () => undefined, ref: docRef };
  }
  const tableId = getTableId(docRef.col);
  const appwriteId = toAppwriteDocId(docRef.col, docRef.id);
  try {
    const raw = await retryRateLimitedRequest(
      () => databases.getDocument(DB_ID, tableId, appwriteId)
    );
    const data = unpackRecord(docRef.col, raw);
    return { exists: () => true, id: docRef.id, data: () => data, ref: docRef };
  } catch (err) {
    if (err && Number(err.code) === 404) {
      return { exists: () => false, id: docRef.id, data: () => undefined, ref: docRef };
    }
    throw err;
  }
}

export async function getDocs(target) {
  const colName = target.col;
  if (!isTableConfigured(colName)) {
    return { docs: [], empty: true, size: 0 };
  }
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
  const packed = packRecord(colRef.col, newId, dataObj);
  await retryRateLimitedRequest(
    () => databases.createDocument(DB_ID, tableId, newId, packed)
  );
  return { _type: 'doc', col: colRef.col, id: newId, path: `${colRef.col}/${newId}` };
}

export async function setDoc(docRef, dataObj, options = {}) {
  const tableId = getTableId(docRef.col);
  const appwriteId = toAppwriteDocId(docRef.col, docRef.id);
  let finalData = { ...dataObj };
  let exists = false;
  try {
    const current = await retryRateLimitedRequest(
      () => databases.getDocument(DB_ID, tableId, appwriteId)
    );
    exists = true;
    if (options.merge) {
      finalData = { ...unpackRecord(docRef.col, current), ...dataObj };
    }
  } catch (err) {
    if (!err || Number(err.code) !== 404) throw err;
  }
  const packed = packRecord(docRef.col, docRef.id, finalData);
  if (exists) {
    await retryRateLimitedRequest(
      () => databases.updateDocument(DB_ID, tableId, appwriteId, packed)
    );
  } else {
    try {
      await retryRateLimitedRequest(
        () => databases.createDocument(DB_ID, tableId, appwriteId, packed)
      );
    } catch (err) {
      if (err && Number(err.code) === 409) {
        await retryRateLimitedRequest(
          () => databases.updateDocument(DB_ID, tableId, appwriteId, packed)
        );
      } else {
        throw err;
      }
    }
  }
}

export async function updateDoc(docRef, partialData) {
  await setDoc(docRef, partialData, { merge: true });
}

export async function deleteDoc(docRef) {
  const tableId = getTableId(docRef.col);
  const appwriteId = toAppwriteDocId(docRef.col, docRef.id);
  try {
    await retryRateLimitedRequest(
      () => databases.deleteDocument(DB_ID, tableId, appwriteId)
    );
  } catch (err) {
    if (!err || Number(err.code) !== 404) throw err;
  }
}

export function writeBatch(_db, options = {}) {
  const ops = [];
  const throttleMs = Number.isFinite(options.throttleMs) ? options.throttleMs : 0;
  const retries = Number.isFinite(options.retries) ? options.retries : 0;
  return {
    set(docRef, data, options) { ops.push({ type: 'set', docRef, data, options }); },
    update(docRef, data) { ops.push({ type: 'update', docRef, data }); },
    delete(docRef) { ops.push({ type: 'delete', docRef }); },
    async commit() {
      for (const op of ops) {
        if (throttleMs > 0) await wait(throttleMs);
        await retryRateLimitedRequest(async () => {
          if (op.type === 'set') return setDoc(op.docRef, op.data, op.options);
          if (op.type === 'update') return updateDoc(op.docRef, op.data);
          if (op.type === 'delete') return deleteDoc(op.docRef);
        }, retries, throttleMs || IMPORT_THROTTLE_MS);
      }
    }
  };
}

export async function addDocWithRetry(colRef, data, options = {}) {
  const tableId = getTableId(colRef.col);
  const docId = ID.unique();
  const docRef = { _type: 'doc', col: colRef.col, id: docId, path: `${colRef.col}/${docId}` };
  const appwriteId = toAppwriteDocId(colRef.col, docId);
  const packed = packRecord(colRef.col, docId, data);
  const throttleMs = Number.isFinite(options.throttleMs) ? options.throttleMs : IMPORT_THROTTLE_MS;
  const retries = Number.isFinite(options.retries) ? options.retries : 2;

  await wait(throttleMs);
  await retryRateLimitedRequest(
    () => databases.createDocument(DB_ID, tableId, appwriteId, packed),
    retries,
    throttleMs
  );
  return docRef;
}

export function onSnapshot(target, onNext, onError) {
  let active = true;
  let timer = null;
  let emitVersion = 0;
  const colName = target.col;
  if (!isTableConfigured(colName)) {
    if (!warnedMissingTables.has(colName)) {
      warnedMissingTables.add(colName);
      console.warn(`[Appwrite Bridge] Collection ID untuk "${colName}" belum diisi di appwrite-bridge.js.`);
    }
    Promise.resolve().then(() => {
      if (!active) return;
      const emptySnap = target._type === 'doc'
        ? { exists: () => false, id: target.id, data: () => undefined, ref: target }
        : { docs: [], empty: true, size: 0 };
      onNext(emptySnap);
    });
    return () => { active = false; };
  }
  const tableId = getTableId(colName);

  const emit = async () => {
    if (!active) return;
    const version = ++emitVersion;
    try {
      const snap = target._type === 'doc' ? await getDoc(target) : await getDocs(target);
      if (active && version === emitVersion) await onNext(snap);
    } catch (err) {
      if (!active || version !== emitVersion) return;
      if (onError) {
        try {
          await onError(err);
        } catch (callbackError) {
          console.error(`Callback error listener ${colName}:`, callbackError);
        }
      } else {
        console.error(`Gagal memuat data listener ${colName}:`, err);
      }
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
      try {
        unsubRealtime();
      } catch (err) {
        console.warn(`Gagal menghentikan listener realtime ${colName}:`, err);
      }
    }
  };
}