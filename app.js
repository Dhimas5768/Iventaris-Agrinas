/**
 * =======================================================================
 * SISTEM MANAJEMEN INVENTARIS IT - PT AGRINAS PALMA NUSANTARA CRO 6
 * Cloud Engine: Appwrite Authentication & Appwrite Databases (Real-Time)
 * =======================================================================
 */

import {
  auth,
  db,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  collection,
  doc,
  addDoc,
  addDocWithRetry,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  writeBatch,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  isTableConfigured
} from "./appwrite-bridge.js?v=20261216-appwrite-18";

const ADMIN_EMAIL = 'admin@agrinas.co.id';
const DEFAULT_IT_EMAILS = [ADMIN_EMAIL, 'dhimasarrasy@gmail.com'];
const DEFAULT_EDIT_EMAILS = ['pimpinan@agrinas.co.id', 'hrd@agrinas.co.id', 'elvis@agrinas.co.id'];
const DEFAULT_USER_ROLES = {
  'admin@agrinas.co.id': 'Admin Agrinas',
  'dhimasarrasy@gmail.com': 'Admin Agrinas',
  'pimpinan@agrinas.co.id': 'Pimpinan',
  'hrd@agrinas.co.id': 'HRD',
  'manajer@agrinas.co.id': 'Manajer IT',
  'elvis@agrinas.co.id': 'Koordinator'
};
const USER_PROFILE_BY_EMAIL = {
  'admin@agrinas.co.id': { name: 'Admin Agrinas', role: 'Admin Agrinas', initial: 'A' },
  'dhimasarrasy@gmail.com': { name: 'Admin IT', role: 'Admin Agrinas', initial: 'D' },
  'manajer@agrinas.co.id': { name: 'Manajer IT', role: 'Manajer IT', initial: 'M' },
  'pimpinan@agrinas.co.id': { name: 'Pimpinan', role: 'Pimpinan', initial: 'P' },
  'hrd@agrinas.co.id': { name: 'HRD', role: 'HRD', initial: 'H' },
  'elvis@agrinas.co.id': { name: 'Elvis Hendra', role: 'Koordinator', initial: 'E' },
  'kaunen@agrinas.co.id': { name: 'User Kaunen', role: 'User Kebun', initial: 'K' },
  'agung@agrinas.co.id': { name: 'Agung Setiawan', role: 'User Kebun', initial: 'A' },
  'deri@agrinas.co.id': { name: 'Deri Saputra', role: 'User Kebun', initial: 'D' },
  'faisal@agrinas.co.id': { name: 'Rifaldi Faisal', role: 'User Kebun', initial: 'R' },
  'pks@agrinas.co.id': { name: 'User PKS', role: 'User Kebun', initial: 'P' }
};
const ROLE_USER_KEBUN = 'user_kebun';
const USER_KEBUN_LABEL = 'User Kebun';
const IT_ROLE_NAMES = new Set(['Admin Agrinas', 'IT / Admin IT']);
const EDIT_ROLE_NAMES = new Set([
  'Pimpinan',
  'HRD',
  'Koordinator',
  'Admin Produksi',
  'Admin Payroll',
  'Admin Tanaman',
  'Asisten Keuangan',
  'Asisten Keuangan PKS',
  'Manager Unit Pabrik',
  'Distrik Manager',
  'Asset Keuangan'
]);
const VIEW_ONLY_ROLE_NAMES = new Set(['Kerani', 'User Kebun']);
// Pemetaan awal akun User Kebun -> array nama kebun (dapat ditambah lewat Pengaturan oleh Admin)
const DEFAULT_KEBUN_USERS = {
  'ledo1@agrinas.co.id': ['Ledo 1'],
  'ledo2@agrinas.co.id': ['Ledo 2'],
  'ledo3@agrinas.co.id': ['Ledo 3'],
  'ledo4@agrinas.co.id': ['Ledo 4'],
  'pks@agrinas.co.id': ['PKS', 'PKS Wirata', 'PKS Darmex', 'PKS WHS', 'PKS CP 1', 'PKS CP 2', 'PKS Ledo'],
  'kaunen@agrinas.co.id': ['Wirata 2', 'Wirata 3', 'PKS Wirata', 'Darmex', 'PKS Darmex', 'Dermaga Kartiasa'],
  'agung@agrinas.co.id': ['WHS 1', 'WHS 2', 'WHS 3', 'PKS WHS', 'Teluk Keramat', 'KMP', 'Gudang Interport'],
  'deri@agrinas.co.id': ['CP 1', 'CP 2', 'CP 3', 'Wirata 1', 'PKS CP 1', 'PKS CP 2'],
  'faisal@agrinas.co.id': ['KBL', 'BJI', 'Aset', 'Ledo 1', 'Ledo 2', 'Ledo 3', 'PKS Ledo']
};
const DEFAULT_KEBUN_EDIT_EMAILS = [
  'faisal@agrinas.co.id',
  'kaunen@agrinas.co.id',
  'deri@agrinas.co.id',
  'agung@agrinas.co.id'
];
const IT_SUPPORT_AREAS = [
  {
    id: 'area:kaunen',
    label: 'Area Kaunen (Wirata 2, Wirata 3, PKS Wirata, Darmex, PKS Darmex, Dermaga Kartiasa)',
    shortLabel: 'Area Kaunen',
    units: ['Wirata 2', 'Wirata 3', 'PKS Wirata', 'Darmex', 'PKS Darmex', 'Dermaga Kartiasa']
  },
  {
    id: 'area:faisal',
    label: 'Area Faisal (KBL, BJI, Aset, Ledo 1, Ledo 2, Ledo 3, PKS Ledo)',
    shortLabel: 'Area Faisal',
    units: ['KBL', 'BJI', 'Aset', 'Ledo 1', 'Ledo 2', 'Ledo 3', 'PKS Ledo']
  },
  {
    id: 'area:deri',
    label: 'Area Deri (CP 1, CP 2, CP 3, Wirata 1, PKS CP 1, PKS CP 2)',
    shortLabel: 'Area Deri',
    units: ['CP 1', 'CP 2', 'CP 3', 'Wirata 1', 'PKS CP 1', 'PKS CP 2']
  },
  {
    id: 'area:agung',
    label: 'Area Agung (WHS 1, WHS 2, WHS 3, PKS WHS, Teluk Keramat, KMP, Gudang Interport)',
    shortLabel: 'Area Agung',
    units: ['WHS 1', 'WHS 2', 'WHS 3', 'PKS WHS', 'Teluk Keramat', 'KMP', 'Gudang Interport']
  }
];
const LAPORAN_IT_SUPPORT_STAFF = [
  { email: 'deri@agrinas.co.id', shortName: 'Deri', fullName: 'Deri Saputra' },
  { email: 'faisal@agrinas.co.id', shortName: 'Faisal', fullName: 'Rifaldi Faisal' },
  { email: 'agung@agrinas.co.id', shortName: 'Agung', fullName: 'Agung Setiawan' },
  { email: 'kaunen@agrinas.co.id', shortName: 'Kaunen', fullName: 'User Kaunen' }
];
const KEBUN_USER_RESTRICTED_VIEWS = ['dashboard', 'kebun', 'jabatan', 'pengaturan'];
const IT_ONLY_VIEWS = ['jabatan', 'pengaturan'];
const KEBUN_USER_HOME_VIEW = 'inventaris';
const ACCESS_DENIED_MESSAGE = 'Akses ditolak. Akun Anda belum terdaftar dalam daftar peran resmi portal inventaris Agrinas.';
const DEFAULT_IT_SUPPORT_PHONE = '6282138098917';
const AUDIT_SIGNATURE_ADMIN_KEY = 'agrinas.auditSignature.admin';
const AUDIT_SIGNATURE_CHECKER_KEY = 'agrinas.auditSignature.checker';
const AUDIT_SIGNATURE_MANAGER_KEY = 'agrinas.auditSignature.manager';
const AUDIT_SIGNATURE_ADMIN_ROLE_KEY = 'agrinas.auditSignature.adminRole';
const AUDIT_SIGNATURE_CHECKER_ROLE_KEY = 'agrinas.auditSignature.checkerRole';
const AUDIT_SIGNATURE_MANAGER_ROLE_KEY = 'agrinas.auditSignature.managerRole';
const LAPORAN_IT_SIGNATURE_ADMIN_KEY = 'agrinas.laporanItSignature.admin';
const LAPORAN_IT_SIGNATURE_CHECKER_KEY = 'agrinas.laporanItSignature.checker';
const LAPORAN_IT_SIGNATURE_MANAGER_KEY = 'agrinas.laporanItSignature.manager';
const LAPORAN_IT_SIGNATURE_ADMIN_ROLE_KEY = 'agrinas.laporanItSignature.adminRole';
const LAPORAN_IT_SIGNATURE_CHECKER_ROLE_KEY = 'agrinas.laporanItSignature.checkerRole';
const LAPORAN_IT_SIGNATURE_MANAGER_ROLE_KEY = 'agrinas.laporanItSignature.managerRole';

function getUserFacingError(error) {
  const message = error && typeof error.message === 'string'
    ? error.message
    : 'Silakan coba lagi.';
  return message.replace(/\bAppwrite(?:\s+(?:Authentication|Auth|Databases|Cloud|Error))?\b/gi, 'sistem');
}

// =======================================================================
// 2. DATA MASTER REFERENSI (UNIT KEBUN & JABATAN)
// =======================================================================
const DEFAULT_KEBUN = [
  // Kantor
  { kode_kebun: 'KBL', nama_kebun: 'KBL', kategori: 'Kantor' },
  { kode_kebun: 'HO', nama_kebun: 'HO', kategori: 'Kantor' },
  { kode_kebun: 'CRO', nama_kebun: 'CRO', kategori: 'Kantor' },
  { kode_kebun: 'AST', nama_kebun: 'Aset', kategori: 'Kantor' },
  // Kebun
  { kode_kebun: 'WR1', nama_kebun: 'Wirata 1', kategori: 'Kebun' },
  { kode_kebun: 'WR2', nama_kebun: 'Wirata 2', kategori: 'Kebun' },
  { kode_kebun: 'WR3', nama_kebun: 'Wirata 3', kategori: 'Kebun' },
  { kode_kebun: 'WHS1', nama_kebun: 'WHS 1', kategori: 'Kebun' },
  { kode_kebun: 'WHS2', nama_kebun: 'WHS 2', kategori: 'Kebun' },
  { kode_kebun: 'WHS3', nama_kebun: 'WHS 3', kategori: 'Kebun' },
  { kode_kebun: 'CP1', nama_kebun: 'CP 1', kategori: 'Kebun' },
  { kode_kebun: 'CP2', nama_kebun: 'CP 2', kategori: 'Kebun' },
  { kode_kebun: 'CP3', nama_kebun: 'CP 3', kategori: 'Kebun' },
  { kode_kebun: 'TKR', nama_kebun: 'Teluk Keramat', kategori: 'Kebun' },
  { kode_kebun: 'KMP', nama_kebun: 'KMP', kategori: 'Kebun' },
  { kode_kebun: 'DMK', nama_kebun: 'Darmex', kategori: 'Kebun' },
  { kode_kebun: 'LD1', nama_kebun: 'Ledo 1', kategori: 'Kebun' },
  { kode_kebun: 'LD2', nama_kebun: 'Ledo 2', kategori: 'Kebun' },
  { kode_kebun: 'LD3', nama_kebun: 'Ledo 3', kategori: 'Kebun' },
  { kode_kebun: 'LD4', nama_kebun: 'Ledo 4', kategori: 'Kebun' },
  { kode_kebun: 'BJI', nama_kebun: 'BJI', kategori: 'Kebun' },
  // PKS
  { kode_kebun: 'PKS', nama_kebun: 'PKS', kategori: 'PKS' },
  { kode_kebun: 'PKS-WR', nama_kebun: 'PKS Wirata', kategori: 'PKS' },
  { kode_kebun: 'PKS-DMK', nama_kebun: 'PKS Darmex', kategori: 'PKS' },
  { kode_kebun: 'PKS-WHS', nama_kebun: 'PKS WHS', kategori: 'PKS' },
  { kode_kebun: 'PKS-CP1', nama_kebun: 'PKS CP 1', kategori: 'PKS' },
  { kode_kebun: 'PKS-CP2', nama_kebun: 'PKS CP 2', kategori: 'PKS' },
  { kode_kebun: 'PKS-LD', nama_kebun: 'PKS Ledo', kategori: 'PKS' },
  // Fasilitas
  { kode_kebun: 'DMG-KT', nama_kebun: 'Dermaga Kartiasa', kategori: 'Fasilitas' },
  { kode_kebun: 'GDG-IP', nama_kebun: 'Gudang Interport', kategori: 'Fasilitas' }
];

const LOCATION_ALIASES = new Map([
  ['kantor besar ledo', 'KBL'],
  ['kantor besar', 'KBL'],
  ['kantor regional', 'CRO'],
  ['cro 6', 'CRO'],
  ['kantor cro', 'CRO'],
  ['regional pontianak', 'CRO'],
  ['kantor pusat', 'HO'],
  ['head office', 'HO'],
  ['darmek', 'Darmex'],
  ['pks darmek', 'PKS Darmex']
]);
const BUILT_IN_LOCATION_NAMES = new Map();
const addBuiltInLocation = name => {
  const cleaned = String(name || '').trim().replace(/\s+/g, ' ');
  if (cleaned) BUILT_IN_LOCATION_NAMES.set(cleaned.toLowerCase(), cleaned);
};
DEFAULT_KEBUN.forEach(item => addBuiltInLocation(item.nama_kebun));
Object.values(DEFAULT_KEBUN_USERS).forEach(units => units.forEach(addBuiltInLocation));
IT_SUPPORT_AREAS.forEach(area => area.units.forEach(addBuiltInLocation));

const DEFAULT_JABATAN = [
  { kode_jabatan: 'IT-ADM', nama_jabatan: 'IT / Admin IT', level_akses: 'it', keterangan: 'Akses penuh seluruh sistem, Master Jabatan, manajemen akun/role, dan pilih unit operasional' },
  { kode_jabatan: 'ADM-PRD', nama_jabatan: 'Admin Produksi', level_akses: 'edit', keterangan: 'Melihat, menambah, dan mengedit data operasional produksi' },
  { kode_jabatan: 'ADM-PYR', nama_jabatan: 'Admin Payroll', level_akses: 'edit', keterangan: 'Melihat, menambah, dan mengedit data administrasi payroll' },
  { kode_jabatan: 'ADM-TNM', nama_jabatan: 'Admin Tanaman', level_akses: 'edit', keterangan: 'Melihat, menambah, dan mengedit data operasional tanaman' },
  { kode_jabatan: 'AST-KEU', nama_jabatan: 'Asisten Keuangan', level_akses: 'edit', keterangan: 'Melihat, menambah, dan mengedit data administrasi keuangan' },
  { kode_jabatan: 'AST-KEU-PKS', nama_jabatan: 'Asisten Keuangan PKS', level_akses: 'edit', keterangan: 'Melihat, menambah, dan mengedit data keuangan unit PKS' },
  { kode_jabatan: 'MGR-PBR', nama_jabatan: 'Manager Unit Pabrik', level_akses: 'edit', keterangan: 'Mengawasi dan mengelola data unit pabrik (PKS)' },
  { kode_jabatan: 'AST-AST', nama_jabatan: 'Asset Keuangan', level_akses: 'edit', keterangan: 'Melihat, menambah, dan mengedit data aset keuangan' },
  { kode_jabatan: 'DST-MGR', nama_jabatan: 'Distrik Manager', unit: 'Kebun', level_akses: 'edit', keterangan: 'Pimpinan operasional wilayah kebun' },
  { kode_jabatan: 'KRN', nama_jabatan: 'Kerani', level_akses: 'view', keterangan: 'Akses lihat saja sesuai lokasi unit kerja' }
];

// =======================================================================
// 3. STATE & REAL-TIME LISTENERS APPWRITE
// =======================================================================
const State = {
  user: null,
  itEmails: [...DEFAULT_IT_EMAILS],
  adminEmails: [...DEFAULT_IT_EMAILS],
  editEmails: [...DEFAULT_EDIT_EMAILS],
  userRoles: { ...DEFAULT_USER_ROLES },
  kebunUsers: { ...DEFAULT_KEBUN_USERS },
  kebunEditEmails: [...DEFAULT_KEBUN_EDIT_EMAILS],
  assignedKebun: '',
  assignedKebuns: [],
  selectedUserUnit: '',
  itSelectedUnit: '',
  activeRole: '',
  userPhotoData: '',
  userAvatarInitial: 'A',
  itSupportPhone: DEFAULT_IT_SUPPORT_PHONE,
  karyawan: [],
  hardware: [],
  network: [],
  kebun: [],
  jabatan: [],
  laporan_it: [],
  activityLogs: [],
  hardwareLoaded: false,
  networkLoaded: false,
  unsubscribers: []
};

// Data mentah dari Appwrite; State.* berisi data yang sudah dibatasi sesuai role (User Kebun)
const Raw = {
  karyawan: [],
  hardware: [],
  network: [],
  laporan_it: [],
  kebun: [],
  jabatan: []
};

const App = {
  currentView: 'dashboard',
  hardwareFilter: 'all',
  networkFilter: 'all',
  hardwareStatusFilter: 'all',
  hardwareLocationFilter: 'all',
  networkStatusFilter: 'all',
  inventoryCategoryFilter: 'all',
  inventorySearchQuery: '',
  inventoryLocationFilter: 'all',
  inventoryLocationListOpen: false,
  inventoryAllocationFilter: 'all',
  inventoryAllocationListOpen: false,
  auditLocationFilter: 'all',
  auditLocationListOpen: false,
  auditReportTab: 'assets',
  jabatanSearchQuery: '',
  laporanItSearchQuery: '',
  laporanItMonthFilter: '',
  laporanItYearFilter: '',
  laporanItTypeFilter: 'all',
  laporanItLocationFilter: 'all',
  laporanItStatusFilter: 'all',
  rekapLaporanMonthFilter: '',
  rekapLaporanYearFilter: '',
  rekapLaporanStaffFilter: 'all',
  rekapLaporanUnitFilter: 'all',
  rekapLaporanTypeFilter: 'all',
  rekapLaporanStatusFilter: 'all',
  signatureModalScope: 'audit',
  itUnitPrompted: false,
  expandedInventoryEmployeeIds: new Set(),
  expandedHardwareIds: new Set(),
  globalKeyword: '',
  expandedKaryawanIds: new Set(),
  dateRefreshTimer: null,
  realtimeGeneration: 0,
  realtimeRestartTimer: null,
  realtimeCleanupAt: 0,
  assetDeepLinkHandled: false,
  publicQrData: null,
  pendingAvatarData: '',
  pendingExcelImport: null,
  isPrinting: false,
  deferredPrintCallbacks: [],

  init() {
    this.resetLaporanItPeriodToCurrentMonth();
    this.resetRekapLaporanItPeriodToCurrentMonth();
    this.updateHeaderDate();
    this.loadAuditSignatureSettings();
    window.addEventListener('beforeprint', () => {
      this.isPrinting = true;
    });
    window.addEventListener('afterprint', () => {
      this.isPrinting = false;
      document.body.classList.remove('printing-qr');
      if (this.deferredPrintCallbacks.length > 0) {
        const queued = this.deferredPrintCallbacks.splice(0);
        queued.forEach(fn => {
          try { fn(); } catch (err) { console.error('Gagal menjalankan sinkronisasi pasca-cetak:', err); }
        });
      }
    });
    if (!this.dateRefreshTimer) {
      this.dateRefreshTimer = setInterval(() => this.updateHeaderDate(), 60000);
    }
    this.bindEvents();
    this.initializePublicQr();
    this.listenAuthState();
  },

  // --- AUTENTIKASI APPWRITE ---
  listenAuthState() {
    const loginOverlay = document.getElementById('login-overlay');
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        State.user = user;
        await this.loadAdminEmails();
        if (auth.currentUser !== user) return;
        if (!this.hasAuthorizedAccess(user)) {
          await this.denyUnauthorizedUser();
          return;
        }
        loginOverlay.style.display = 'none';
        document.getElementById('login-alert').style.display = 'none';
        this.updateProfileUI(user);
        this.loadUserProfilePhoto(user);
        this.navigateTo(State.assignedKebun ? KEBUN_USER_HOME_VIEW : 'dashboard');
        this.startRealtimeListeners();
        if (this.isITUser(user) && !this.itUnitPrompted) {
          this.openUnitSelectorModal(true);
        }
      } else {
        State.user = null;
        document.body.classList.remove('role-viewer', 'role-non-admin', 'role-non-it');
        this.stopRealtimeListeners();
        this.renderAll();
        loginOverlay.style.display = 'flex';
      }
    });
  },

  async login(email, password) {
    const alertBox = document.getElementById('login-alert');
    const btnSubmit = document.getElementById('btn-login-submit');
    alertBox.style.display = 'none';
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Memverifikasi...';

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      console.error('Login error:', error.code);
      alertBox.style.display = 'block';
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        alertBox.textContent = 'Email atau kata sandi salah. Periksa kembali kredensial akun Anda.';
      } else if (error.code === 'auth/too-many-requests') {
        alertBox.textContent = 'Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat.';
      } else {
        alertBox.textContent = 'Gagal masuk: ' + getUserFacingError(error);
      }
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Masuk ke Sistem';
    }
  },

  async denyUnauthorizedUser() {
    const alertBox = document.getElementById('login-alert');
    const activeUser = auth.currentUser;
    document.getElementById('login-overlay').style.display = 'flex';
    alertBox.textContent = ACCESS_DENIED_MESSAGE;
    alertBox.style.display = 'block';
    State.user = null;
    document.body.classList.remove('role-viewer', 'role-non-admin', 'role-non-it');
    this.stopRealtimeListeners();
    this.renderAll();
    if (activeUser) {
      try {
        await signOut(auth);
      } catch (error) {
        console.error('Gagal mengeluarkan akun yang tidak berwenang:', error);
      }
    }
  },

  async logout() {
    if (confirm('Apakah Anda yakin ingin keluar dari sistem inventaris?')) {
      try {
        await signOut(auth);
      } catch (err) {
        console.warn('Sesi lokal dibersihkan saat logout:', err);
      } finally {
        document.getElementById('user-dropdown').classList.remove('show');
        document.getElementById('form-login').reset();
        const loginCard = document.getElementById('login-card');
        if (loginCard) loginCard.classList.remove('show-info');
      }
    }
  },

  updateProfileUI(user) {
    const email = user.email || ADMIN_EMAIL;
    const mappedProfile = USER_PROFILE_BY_EMAIL[email.trim().toLowerCase()];
    const assignedUnits = this.getAssignedKebuns(user);
    const emailLocal = String(email.split('@')[0] || '').trim();
    const formattedEmailName = emailLocal
      ? emailLocal
          .split(/[._-]+/)
          .filter(Boolean)
          .map(part => part.toLowerCase() === 'pks'
            ? 'PKS'
            : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ')
      : '';
    const fallbackKebunName = assignedUnits.length > 1
      ? (formattedEmailName ? `User ${formattedEmailName}` : 'User Wilayah')
      : (assignedUnits.length === 1 ? `User ${assignedUnits[0]}` : 'Admin Agrinas');
    const displayName = mappedProfile
      ? mappedProfile.name
      : (user.displayName || fallbackKebunName);
    const initial = mappedProfile
      ? mappedProfile.initial
      : (assignedUnits.length > 1 && formattedEmailName
          ? formattedEmailName.charAt(0).toUpperCase()
          : displayName.charAt(0).toUpperCase());

    State.userAvatarInitial = initial;
    this.applyAvatarToElements(State.userPhotoData, initial);
    document.getElementById('header-user-name').textContent = displayName;

    document.getElementById('dropdown-user-name').textContent = displayName;
    document.getElementById('dropdown-user-role').textContent = email;

    document.getElementById('info-account-name').textContent = displayName;
    document.getElementById('info-account-email').textContent = email;

    document.getElementById('settings-name').value = displayName;
    document.getElementById('settings-email').value = email;
    document.getElementById('settings-password').value = '';
    document.getElementById('settings-old-password').value = '';
    document.getElementById('settings-old-password').required = false;
    this.updateRoleUI(user);
    this.updateReportSignatureNames();
    this.renderAdminEmailList();
    this.renderEditEmailList();
    this.renderKebunUserList();
  },

  updateRoleUI(user) {
    const isAdmin = this.isAdmin(user);
    const isIT = this.isITUser(user);
    const canManage = this.canManageData(user);
    const isUnitEditor = this.isUnitEditor(user);
    const canMutateOp = this.canMutateOperationalData(user);
    const assignedKebuns = isIT ? [] : this.getAssignedKebuns(user);
    const assignedKebunLabel = assignedKebuns.join(', ');
    const email = user && user.email ? user.email.trim().toLowerCase() : '';
    const roleLabel = isUnitEditor
      ? 'Admin Unit'
      : ((USER_PROFILE_BY_EMAIL[email] && USER_PROFILE_BY_EMAIL[email].role) || this.getUserRole(user));
    const headerRole = document.getElementById('header-user-role');
    const accountRole = document.getElementById('info-account-role');

    headerRole.textContent = roleLabel;
    headerRole.classList.toggle('role-admin', canMutateOp);
    headerRole.classList.toggle('role-viewer', !canMutateOp);
    document.body.classList.toggle('role-viewer', !canMutateOp);
    document.body.classList.toggle('role-unit-editor', isUnitEditor);
    document.body.classList.toggle('role-non-admin', !isAdmin);
    document.body.classList.toggle('role-non-it', !isIT);
    accountRole.textContent = assignedKebunLabel ? `${roleLabel} (${assignedKebunLabel})` : roleLabel;
    accountRole.classList.toggle('badge-success', canMutateOp);
    accountRole.classList.toggle('badge-info', !canMutateOp);

    // Role & kebun aktif: User Kebun / Admin Unit hanya mengakses data unit yang ditetapkan
    const isUserKebunScoped = assignedKebuns.length > 0 && !canManage;
    document.body.classList.toggle('role-user-kebun', isUserKebunScoped);
    State.activeRole = isIT ? 'it' : (canManage ? 'edit' : (isUnitEditor ? 'unit_editor' : (isUserKebunScoped ? ROLE_USER_KEBUN : 'view')));
    const prevKey = State.assignedKebuns.join('|');
    const nextKey = assignedKebuns.join('|');
    if (prevKey !== nextKey || State.assignedKebun !== assignedKebunLabel) {
      State.assignedKebuns = assignedKebuns;
      State.assignedKebun = assignedKebunLabel;
      if (State.selectedUserUnit && !assignedKebuns.includes(State.selectedUserUnit)) {
        State.selectedUserUnit = '';
      }
      if (prevKey !== nextKey && State.unsubscribers.length > 0 && !this._restartingScopedListeners) {
        this._restartingScopedListeners = true;
        try {
          this.restartRealtimeListeners();
        } finally {
          this._restartingScopedListeners = false;
        }
      } else {
        this.applyDataScope();
        this.renderAll();
      }
    }
    this.updateHeaderUnitIndicator(isIT);
    if (this.resolveAllowedView(this.currentView) !== this.currentView) {
      this.navigateTo(this.resolveAllowedView(this.currentView));
    }
  },

  isAdmin(user = State.user) {
    if (!user || !user.email) return false;
    const email = user.email.trim().toLowerCase();
    return email === ADMIN_EMAIL || State.itEmails.includes(email) || State.adminEmails.includes(email);
  },

  isITUser(user = State.user) {
    if (!user || !user.email) return false;
    if (this.isAdmin(user)) return true;
    const email = user.email.trim().toLowerCase();
    if (State.editEmails.includes(email)) return false;
    const role = State.userRoles[email] || '';
    if (IT_ROLE_NAMES.has(role)) return true;
    const jabatanDoc = Raw.jabatan.find(j => String(j.nama_jabatan || '').trim().toLowerCase() === role.toLowerCase());
    return Boolean(jabatanDoc && jabatanDoc.level_akses === 'it');
  },

  getAccessLevel(user = State.user) {
    if (!user || !user.email) return '';
    if (this.isITUser(user)) return 'it';
    const email = user.email.trim().toLowerCase();
    if (State.editEmails.includes(email)) return 'edit';
    const role = State.userRoles[email] || '';
    if (role) {
      if (EDIT_ROLE_NAMES.has(role)) return 'edit';
      if (VIEW_ONLY_ROLE_NAMES.has(role)) return 'view';
      const jabatanDoc = Raw.jabatan.find(j => String(j.nama_jabatan || '').trim().toLowerCase() === role.toLowerCase());
      if (jabatanDoc && (jabatanDoc.level_akses === 'edit' || jabatanDoc.level_akses === 'view' || jabatanDoc.level_akses === 'it')) {
        return jabatanDoc.level_akses;
      }
      return 'view';
    }
    if (State.kebunUsers[email]) return 'view';
    return '';
  },

  canManageData(user = State.user) {
    const level = this.getAccessLevel(user);
    return level === 'it' || level === 'edit';
  },

  isUnitEditor(user = State.user) {
    if (!user || !user.email) return false;
    if (this.canManageData(user)) return false;
    const email = user.email.trim().toLowerCase();
    return this.getAssignedKebuns(user).length > 0 && State.kebunEditEmails.includes(email);
  },

  canMutateOperationalData(user = State.user) {
    return this.canManageData(user) || this.isUnitEditor(user);
  },

  canDeleteOperationalData(user = State.user) {
    // IT dan Admin bisa hapus semua
    if (this.canManageData(user)) return true;
    // Admin Unit hanya bisa hapus karyawan di unitnya sendiri
    if (!this.isUnitEditor(user)) return false;
    return true;
  },

  canDeleteKaryawanItem(item, user = State.user) {
    if (!item) return false;
    if (this.canManageData(user)) return true;
    if (!this.isUnitEditor(user)) return false;
    const lokasi = this.normalizeLocationName(item.lokasi || item.lokasi_kerja);
    if (!lokasi) return false;
    return this.getAssignedKebuns(user).some(unit =>
      this.normalizeLocationName(unit).toLowerCase() === lokasi.toLowerCase()
    );
  },

  canDeleteHardwareItem(item = null, user = State.user) {
    if (this.canManageData(user)) return true;
    if (!this.isUnitEditor(user)) return false;
    if (!item) return true;
    const itemLokasi = this.normalizeLocationName(this.getHardwareLocation(item) || item.lokasi);
    if (!itemLokasi) return false;
    const assigned = this.getAssignedKebuns(user).map(u => this.normalizeLocationName(u).toLowerCase());
    return assigned.includes(itemLokasi.toLowerCase());
  },

  isLaporanItCreatedByUser(item, user = State.user) {
    if (!item || !user || !user.email) return false;
    const email = String(user.email || '').trim().toLowerCase();
    if (!email) return false;
    const petugasEmail = String(item.petugas_email || '').trim().toLowerCase();
    const createdByEmail = String(item.created_by_email || '').trim().toLowerCase();
    if (petugasEmail && petugasEmail === email) return true;
    if (createdByEmail && createdByEmail === email) return true;
    const petugasText = String(item.petugas || '').trim().toLowerCase();
    if (petugasText && petugasText.includes(email)) return true;

    const belongsToOtherStaffEmail = Boolean(
      (petugasEmail && LAPORAN_IT_SUPPORT_STAFF.some(s => s.email.toLowerCase() === petugasEmail && s.email.toLowerCase() !== email)) ||
      (createdByEmail && LAPORAN_IT_SUPPORT_STAFF.some(s => s.email.toLowerCase() === createdByEmail && s.email.toLowerCase() !== email))
    );
    if (!belongsToOtherStaffEmail && petugasText) {
      const staff = LAPORAN_IT_SUPPORT_STAFF.find(s => s.email.toLowerCase() === email);
      if (staff) {
        const fullLower = staff.fullName.toLowerCase();
        const shortEscaped = staff.shortName.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (petugasText === fullLower || new RegExp(`(^|[^a-z0-9])${shortEscaped}($|[^a-z0-9])`, 'i').test(petugasText)) {
          return true;
        }
      }
    }
    return false;
  },

  canMutateLaporanItItem(item = null, user = State.user) {
    if (this.canManageData(user)) return true;
    if (!this.isUnitEditor(user)) return false;
    if (!item) return true;
    if (this.isLaporanItCreatedByUser(item, user)) return true;
    const itemLokasi = this.normalizeLocationName(item.lokasi);
    if (!itemLokasi) return false;
    const assigned = this.getAssignedKebuns(user).map(u => this.normalizeLocationName(u).toLowerCase());
    return assigned.includes(itemLokasi.toLowerCase());
  },

  getUserRole(user = State.user) {
    if (!user || !user.email) return '';
    const email = user.email.trim().toLowerCase();
    if (this.isAdmin(user)) return (USER_PROFILE_BY_EMAIL[email] && USER_PROFILE_BY_EMAIL[email].role) || 'Admin IT';
    if (State.userRoles[email]) return State.userRoles[email];
    if (State.editEmails.includes(email)) return 'Staf Edit';
    if (this.isUnitEditor(user)) return 'Admin Unit';
    return State.kebunUsers[email] ? USER_KEBUN_LABEL : '';
  },

  getDynamicPksUnits() {
    const source = Raw.kebun.length ? Raw.kebun : (State.kebun.length ? State.kebun : DEFAULT_KEBUN);
    const masterPks = source
      .filter(item => String(item.kategori || '').trim().toLowerCase() === 'pks')
      .map(item => this.normalizeLocationName(item.nama_kebun))
      .filter(Boolean);
    return this.normalizeKebunList([...DEFAULT_KEBUN_USERS['pks@agrinas.co.id'], ...masterPks]);
  },

  // Daftar kebun/lokasi yang ditetapkan untuk akun User Kebun / Wilayah (mendukung multi-unit)
  getAssignedKebuns(user = State.user) {
    if (!user || !user.email) return [];
    const email = user.email.trim().toLowerCase();
    if (this.isITUser(user)) return [];
    if (State.kebunUsers[email]) {
      const configured = this.normalizeKebunList(State.kebunUsers[email]);
      if (email === 'pks@agrinas.co.id') {
        const dynamicPks = this.getDynamicPksUnits();
        return this.normalizeKebunList([...configured, ...dynamicPks]);
      }
      return configured;
    }
    const role = State.userRoles[email] || '';
    if (role === 'Asisten Keuangan PKS' || role === 'Manager Unit Pabrik') {
      return this.getDynamicPksUnits();
    }
    return [];
  },

  resolveAllowedView(viewId) {
    if (!this.isITUser() && IT_ONLY_VIEWS.includes(viewId)) {
      return State.assignedKebuns.length > 0 && !this.canManageData() ? KEBUN_USER_HOME_VIEW : 'dashboard';
    }
    if (State.assignedKebuns.length > 0 && !this.canManageData() && KEBUN_USER_RESTRICTED_VIEWS.includes(viewId)) {
      return KEBUN_USER_HOME_VIEW;
    }
    return viewId;
  },

  updateHeaderUnitIndicator(isIT = this.isITUser()) {
    const btn = document.getElementById('btn-switch-unit');
    const label = document.getElementById('header-active-unit-label');
    if (!btn) return;
    const isMultiUnitUser = !isIT && State.assignedKebuns.length > 1;
    btn.hidden = !(isIT || isMultiUnitUser);
    if (label) {
      if (isIT) {
        label.textContent = State.itSelectedUnit || 'Semua Unit';
      } else if (isMultiUnitUser) {
        label.textContent = State.selectedUserUnit || 'Semua Unit Saya';
      }
    }
  },

  renderITUnitCategoryOptions(category) {
    const subunitPanel = document.getElementById('it-subunit-panel');
    const subunitTitle = document.getElementById('it-subunit-title');
    const subunitGrid = document.getElementById('it-subunit-options');
    if (!subunitPanel || !subunitGrid) return;
    const locations = this.getSelectableLocations().filter(item =>
      this.getLocationCategoryGroup(item) === category
    );
    if (subunitTitle) subunitTitle.textContent = `Pilih Unit ${category}:`;
    subunitGrid.innerHTML = locations.length
      ? locations.map(item => `
          <button type="button" class="unit-subunit-btn${State.itSelectedUnit === item.nama_kebun ? ' is-active' : ''}" data-unit-direct="${this.escape(item.nama_kebun)}">${this.escape(item.nama_kebun)}</button>
        `).join('')
      : `<span style="font-size: 0.82rem; color: var(--text-muted);">Belum ada unit pada kategori ${this.escape(category)}.</span>`;
    subunitPanel.hidden = false;
  },

  openUnitSelectorModal(isInitialPrompt = false) {
    const isIT = this.isITUser();
    const isMultiUnitUser = !isIT && State.assignedKebuns.length > 1;
    if (!isIT && !isMultiUnitUser) return;

    const modal = document.getElementById('modal-select-unit');
    const closeBtn = document.getElementById('btn-close-select-unit');
    const primaryGrid = document.getElementById('it-unit-primary-options');
    const subunitPanel = document.getElementById('it-subunit-panel');
    const userMultiPanel = document.getElementById('user-multiunit-panel');
    const userMultiGrid = document.getElementById('user-multiunit-options');
    if (!modal) return;

    modal.dataset.lockOutside = isIT && isInitialPrompt ? 'true' : 'false';
    if (closeBtn) closeBtn.hidden = isIT && isInitialPrompt;

    if (isMultiUnitUser) {
      if (primaryGrid) primaryGrid.hidden = true;
      if (subunitPanel) subunitPanel.hidden = true;
      if (userMultiPanel) userMultiPanel.hidden = false;
      if (userMultiGrid) {
        const allActive = !State.selectedUserUnit;
        userMultiGrid.innerHTML = `
          <button type="button" class="unit-subunit-btn${allActive ? ' is-active' : ''}" data-user-unit="all">Semua Unit Saya</button>
          ${State.assignedKebuns.map(name => `
            <button type="button" class="unit-subunit-btn${State.selectedUserUnit === name ? ' is-active' : ''}" data-user-unit="${this.escape(name)}">${this.escape(name)}</button>
          `).join('')}
        `;
      }
      this.openModal('modal-select-unit');
      return;
    }

    if (primaryGrid) primaryGrid.hidden = false;
    if (userMultiPanel) userMultiPanel.hidden = true;

    const activeLoc = State.itSelectedUnit
      ? this.getSelectableLocations().find(item => item.nama_kebun.toLowerCase() === State.itSelectedUnit.toLowerCase())
      : null;
    const activeCategory = activeLoc ? this.getLocationCategoryGroup(activeLoc) : '';

    if (activeCategory) {
      this.renderITUnitCategoryOptions(activeCategory);
    } else if (subunitPanel) {
      subunitPanel.hidden = true;
    }

    modal.querySelectorAll('.unit-option-card').forEach(card => {
      const matchCat = Boolean(activeCategory && card.dataset.unitCategory === activeCategory);
      const matchAll = card.dataset.unitDirect === 'all' && !State.itSelectedUnit && !isInitialPrompt;
      card.classList.toggle('is-selected', Boolean(matchCat || matchAll));
    });

    this.openModal('modal-select-unit');
  },

  applyITSelectedUnit(unitValue) {
    if (!this.isITUser()) return;
    const selected = unitValue === 'all' ? '' : String(unitValue || '').trim();
    State.itSelectedUnit = selected;
    this.itUnitPrompted = true;
    this.inventoryLocationFilter = selected || 'all';
    this.auditLocationFilter = selected || 'all';
    this.rekapLaporanUnitFilter = selected || 'all';
    this.hardwareLocationFilter = 'all';
    this.updateHeaderUnitIndicator(true);
    this.applyDataScope();
    this.closeModal('modal-select-unit');
    this.renderAll();
    this.showToast(`Unit operasional aktif: ${selected || 'Semua Unit'}.`);
  },

  applyUserSelectedUnit(unitValue) {
    if (State.assignedKebuns.length <= 1) return;
    const selected = unitValue === 'all' ? '' : this.normalizeLocationName(unitValue);
    if (selected && !State.assignedKebuns.includes(selected)) return;
    State.selectedUserUnit = selected;
    this.inventoryLocationFilter = selected || 'all';
    this.auditLocationFilter = selected || 'all';
    this.rekapLaporanUnitFilter = selected || 'all';
    this.hardwareLocationFilter = 'all';
    this.updateHeaderUnitIndicator(false);
    this.applyDataScope();
    this.closeModal('modal-select-unit');
    this.renderAll();
    this.showToast(`Unit aktif: ${selected || 'Semua Unit Saya'}.`);
  },

  textMentionsKebun(text, kebun) {
    const target = String(kebun || '').trim().toLowerCase();
    if (!target) return false;
    const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(String(text || '').toLowerCase());
  },

  // Isi State.* dari Raw.*; User Kebun (1 atau multi-unit) & IT yang memilih unit hanya menerima data unit tersebut
  applyDataScope() {
    State.jabatan = Raw.jabatan;
    let activeUnits = [];
    if (State.assignedKebuns.length > 0) {
      activeUnits = State.selectedUserUnit ? [State.selectedUserUnit] : State.assignedKebuns;
    } else if (this.isITUser() && State.itSelectedUnit) {
      activeUnits = [State.itSelectedUnit];
    }

    if (activeUnits.length === 0) {
      State.karyawan = Raw.karyawan;
      State.hardware = Raw.hardware;
      State.network = Raw.network;
      State.laporan_it = Raw.laporan_it;
      State.kebun = Raw.kebun;
      return;
    }

    const norm = value => String(value || '').trim().toLowerCase();
    const normLoc = value => norm(this.normalizeLocationName(value));
    const unitSet = new Set(activeUnits.map(normLoc));
    const matchesAnyUnitText = text => activeUnits.some(unit =>
      this.textMentionsKebun(this.normalizeLocationName(text), unit)
    );

    const employees = Raw.karyawan.filter(item => unitSet.has(normLoc(item.lokasi)));
    const names = new Set(employees.map(item => norm(item.nama)));
    State.karyawan = employees;
    State.hardware = Raw.hardware.filter(item => {
      const loc = normLoc(item.lokasi);
      if (loc) return unitSet.has(loc);
      return names.has(norm(item.pemegang));
    });
    State.network = Raw.network.filter(item => matchesAnyUnitText(item.lokasi));
    const editorFullUnitSet = this.isUnitEditor()
      ? new Set(this.getAssignedKebuns().map(normLoc))
      : unitSet;
    State.laporan_it = Raw.laporan_it.filter(item =>
      unitSet.has(normLoc(item.lokasi)) ||
      (!State.selectedUserUnit && editorFullUnitSet.has(normLoc(item.lokasi))) ||
      this.isLaporanItCreatedByUser(item, State.user)
    );
    State.kebun = State.assignedKebuns.length > 0
      ? Raw.kebun.filter(item => unitSet.has(normLoc(item.nama_kebun)))
      : Raw.kebun;
  },

  normalizeKebunList(val) {
    const rawItems = Array.isArray(val) ? val : (typeof val === 'string' ? [val] : []);
    const seen = new Set();
    const result = [];
    rawItems.forEach(item => {
      if (typeof item !== 'string') return;
      const cleaned = this.normalizeLocationName(item);
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(cleaned);
      }
    });
    return result;
  },

  // Akun bawaan (kode) selalu berlaku; daftar dari Appwrite (settings/roles.kebunUsers) mendukung string lama & array multi-unit.
  normalizeKebunUsers(value) {
    const normalized = {};
    Object.entries(DEFAULT_KEBUN_USERS).forEach(([email, units]) => {
      normalized[email] = this.normalizeKebunList(units);
    });
    if (!value || typeof value !== 'object' || Array.isArray(value)) return normalized;
    Object.entries(value).forEach(([email, kebunVal]) => {
      const normalizedEmail = String(email).trim().toLowerCase();
      const unitList = this.normalizeKebunList(kebunVal);
      if (normalizedEmail.includes('@') && unitList.length > 0) {
        const isLegacySinglePks = normalizedEmail === 'pks@agrinas.co.id' &&
          unitList.length === 1 && unitList[0].toLowerCase() === 'pks';
        normalized[normalizedEmail] = isLegacySinglePks
          ? this.normalizeKebunList(DEFAULT_KEBUN_USERS['pks@agrinas.co.id'])
          : unitList;
      }
    });
    return normalized;
  },

  hasAuthorizedAccess(user = State.user) {
    return Boolean(this.getUserRole(user));
  },

  normalizeAdminEmails(emails) {
    const list = Array.isArray(emails) ? emails : [];
    const normalized = [...new Set([
      ...DEFAULT_IT_EMAILS,
      ...list
        .filter(email => typeof email === 'string')
        .map(email => email.trim().toLowerCase())
        .filter(Boolean)
    ])];
    return normalized;
  },

  normalizeEditEmails(emails) {
    if (!Array.isArray(emails)) return [...DEFAULT_EDIT_EMAILS];
    return [...new Set(
      emails
        .filter(email => typeof email === 'string')
        .map(email => email.trim().toLowerCase())
        .filter(email => email.includes('@') && !DEFAULT_IT_EMAILS.includes(email))
    )];
  },

  normalizeUserRoles(userRoles) {
    if (!userRoles || typeof userRoles !== 'object' || Array.isArray(userRoles)) {
      return { ...DEFAULT_USER_ROLES };
    }

    const allowedRoles = new Set([
      ...Object.values(DEFAULT_USER_ROLES),
      ...IT_ROLE_NAMES,
      ...EDIT_ROLE_NAMES,
      ...VIEW_ONLY_ROLE_NAMES,
      ...DEFAULT_JABATAN.map(j => j.nama_jabatan)
    ]);
    const normalized = {};
    Object.entries(userRoles).forEach(([email, role]) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail.includes('@') && typeof role === 'string' && role.trim() && (allowedRoles.has(role.trim()) || Raw.jabatan.some(j => j.nama_jabatan === role.trim()))) {
        normalized[normalizedEmail] = role.trim();
      }
    });
    return normalized;
  },

  normalizeKebunEditEmails(list) {
    const base = Array.isArray(list) ? list : [];
    return [...new Set([
      ...DEFAULT_KEBUN_EDIT_EMAILS,
      ...base.map(e => String(e || '').trim().toLowerCase()).filter(e => e.includes('@'))
    ])];
  },

  sanitizeLegacyKebunUsers(rawKebunUsers) {
    let hasLegacyChanges = false;
    const cleanedRaw = {};
    if (rawKebunUsers && typeof rawKebunUsers === 'object' && !Array.isArray(rawKebunUsers)) {
      Object.entries(rawKebunUsers).forEach(([email, kebunVal]) => {
        const items = Array.isArray(kebunVal) ? kebunVal : (typeof kebunVal === 'string' ? [kebunVal] : []);
        const mapped = items.map(unit => {
          const text = String(unit || '').trim();
          if (/^darmek$/i.test(text)) {
            hasLegacyChanges = true;
            return 'Darmex';
          }
          if (/^pks\s+darmek$/i.test(text)) {
            hasLegacyChanges = true;
            return 'PKS Darmex';
          }
          return text;
        });
        cleanedRaw[email] = mapped;
        const emailLower = String(email || '').trim().toLowerCase();
        if ((emailLower === 'agung@agrinas.co.id' || emailLower === 'pks@agrinas.co.id') &&
            !mapped.some(u => String(u || '').trim().toLowerCase() === 'pks whs')) {
          // Pastikan PKS WHS otomatis masuk ke daftar unit Agung & PKS di settings/roles lama
          const hasWhsOrPks = mapped.some(u => /^(whs\s*1|pks\s*wirata|pks)$/i.test(String(u || '').trim()));
          if (hasWhsOrPks) {
            cleanedRaw[email] = [...mapped, 'PKS WHS'];
            hasLegacyChanges = true;
          }
        }
      });
    }
    return {
      normalized: this.normalizeKebunUsers(cleanedRaw),
      hasLegacyChanges
    };
  },

  async syncLegacyKebunUsersIfIT(normalizedKebunUsers, hasLegacyChanges) {
    if (!hasLegacyChanges || !this.isITUser() || this._legacyKebunUsersSynced) return;
    this._legacyKebunUsersSynced = true;
    try {
      await setDoc(doc(db, 'settings', 'roles'), { kebunUsers: normalizedKebunUsers }, { merge: true });
    } catch (err) {
      this._legacyKebunUsersSynced = false;
      console.warn('Gagal menyinkronkan pembersihan nama unit lama di settings/roles:', err);
    }
  },

  async loadAdminEmails() {
    try {
      const snapshot = await getDoc(doc(db, 'settings', 'roles'));
      const settings = snapshot.exists() ? snapshot.data() : {};
      const itList = this.normalizeAdminEmails(
        Array.isArray(settings.itEmails) ? settings.itEmails : settings.adminEmails
      );
      State.itEmails = itList;
      State.adminEmails = itList;
      State.editEmails = this.normalizeEditEmails(settings.editEmails);
      State.userRoles = this.normalizeUserRoles(settings.userRoles);
      const { normalized: cleanedKebunUsers, hasLegacyChanges } = this.sanitizeLegacyKebunUsers(settings.kebunUsers);
      State.kebunUsers = cleanedKebunUsers;
      State.kebunEditEmails = this.normalizeKebunEditEmails(settings.kebunEditEmails);
      await this.syncLegacyKebunUsersIfIT(cleanedKebunUsers, hasLegacyChanges);
    } catch (error) {
      console.error('Gagal membaca daftar akses pengelola dari Appwrite:', error);
      State.itEmails = [...DEFAULT_IT_EMAILS];
      State.adminEmails = [...DEFAULT_IT_EMAILS];
      State.editEmails = [...DEFAULT_EDIT_EMAILS];
      State.userRoles = { ...DEFAULT_USER_ROLES };
      State.kebunUsers = { ...DEFAULT_KEBUN_USERS };
      State.kebunEditEmails = [...DEFAULT_KEBUN_EDIT_EMAILS];
    }
  },

  renderAdminEmailList() {
    const list = document.getElementById('admin-email-list');
    if (!list) return;
    list.innerHTML = State.itEmails.map(email => {
      const isPrimary = DEFAULT_IT_EMAILS.includes(email);
      return `
      <li class="admin-email-item">
        <span>${this.escape(email)}${isPrimary ? ' (default)' : ''}</span>
        <button type="button" class="btn btn-outline btn-remove-admin" data-remove-admin="${this.escape(email)}"
          ${isPrimary || State.itEmails.length <= 1 ? 'disabled title="Akun Super Admin default tidak dapat dihapus"' : ''}>
          Hapus
        </button>
      </li>
    `;
    }).join('');
  },

  setAdminAccessStatus(message, isError = false) {
    const status = document.getElementById('admin-access-status');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
  },

  async saveAdminEmailList(emails) {
    const normalized = this.normalizeAdminEmails(emails);
    await setDoc(doc(db, 'settings', 'roles'), { itEmails: normalized, adminEmails: normalized }, { merge: true });
    State.itEmails = normalized;
    State.adminEmails = normalized;
    if (State.user) {
      if (this.hasAuthorizedAccess(State.user)) this.updateRoleUI(State.user);
      else await this.denyUnauthorizedUser();
    }
    this.renderAdminEmailList();
  },

  async addAdminEmail(e) {
    e.preventDefault();
    if (!this.requireIT()) return;

    const input = document.getElementById('admin-access-email');
    const email = input.value.trim().toLowerCase();
    if (!input.checkValidity()) {
      input.reportValidity();
      return;
    }
    if (State.itEmails.includes(email)) {
      this.setAdminAccessStatus('Email tersebut sudah terdaftar sebagai Super Admin / Khusus IT.', true);
      this.showToast('Email tersebut sudah terdaftar sebagai Super Admin / Khusus IT.', 'warning');
      return;
    }

    try {
      await this.saveAdminEmailList([...State.itEmails, email]);
      input.value = '';
      this.setAdminAccessStatus(`Akses Super Admin / Khusus IT ditambahkan untuk ${email}.`);
      this.showToast('Akses Super Admin / Khusus IT berhasil ditambahkan.');
    } catch (error) {
      console.error('Gagal menambahkan Super Admin / IT:', error);
      this.setAdminAccessStatus('Gagal menyimpan perubahan akses IT. Silakan coba kembali.', true);
      this.showToast('Gagal menambahkan akses Super Admin / IT.', 'error');
    }
  },

  async removeAdminEmail(email) {
    if (!this.requireIT()) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (DEFAULT_IT_EMAILS.includes(normalizedEmail)) {
      this.setAdminAccessStatus('Akun Super Admin default tidak dapat dihapus agar sistem tidak terkunci.', true);
      this.showToast('Akun Super Admin default tidak dapat dihapus.', 'warning');
      return;
    }
    if (!State.itEmails.includes(normalizedEmail)) {
      this.showToast('Email Super Admin / IT tidak ditemukan.', 'warning');
      return;
    }
    if (State.itEmails.length <= 1) {
      this.setAdminAccessStatus('Minimal satu Super Admin / Khusus IT harus tetap terdaftar.', true);
      this.showToast('Minimal satu Super Admin / Khusus IT harus tetap terdaftar.', 'warning');
      return;
    }
    if (!confirm(`Hapus ${normalizedEmail} dari daftar Super Admin / Khusus IT?`)) return;

    const currentUser = State.user;
    const currentEmail = (currentUser && currentUser.email) || '';
    const wasCurrentUserRemoved = currentEmail.trim().toLowerCase() === normalizedEmail;
    try {
      await this.saveAdminEmailList(State.itEmails.filter(adminEmail => adminEmail !== normalizedEmail));
      if (wasCurrentUserRemoved) {
        const remainingRole = this.getUserRole(currentUser);
        if (remainingRole) {
          alert(`Akses Super Admin / IT akun ini telah dilepas. Akun tetap dapat mengakses sistem sebagai ${remainingRole}.`);
        } else if (State.user) {
          await this.denyUnauthorizedUser();
          return;
        }
      } else {
        this.setAdminAccessStatus(`Akses Super Admin / IT untuk ${normalizedEmail} telah dihapus.`);
      }
      this.showToast('Akses Super Admin / IT berhasil dihapus.');
    } catch (error) {
      console.error('Gagal menghapus Super Admin / IT:', error);
      this.setAdminAccessStatus('Gagal menyimpan perubahan akses IT. Silakan coba kembali.', true);
      this.showToast('Gagal menghapus akses Super Admin / IT.', 'error');
    }
  },

  // --- STAF / LEVEL EDIT (PENGATURAN, KHUSUS IT) ---
  renderEditEmailList() {
    const list = document.getElementById('edit-email-list');
    if (!list) return;
    if (State.editEmails.length === 0) {
      list.innerHTML = '<li class="admin-email-item"><span>Belum ada akun Pengelola / Level Edit.</span></li>';
      return;
    }
    list.innerHTML = State.editEmails.map(email => `
      <li class="admin-email-item">
        <span>${this.escape(email)}</span>
        <button type="button" class="btn btn-outline btn-remove-admin" data-remove-edit="${this.escape(email)}">Hapus</button>
      </li>
    `).join('');
  },

  setEditAccessStatus(message, isError = false) {
    const status = document.getElementById('edit-access-status');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
  },

  async saveEditEmailList(emails) {
    const normalized = this.normalizeEditEmails(emails);
    await setDoc(doc(db, 'settings', 'roles'), { editEmails: normalized }, { merge: true });
    State.editEmails = normalized;
    this.renderEditEmailList();
  },

  async addEditEmail(e) {
    e.preventDefault();
    if (!this.requireIT()) return;
    const input = document.getElementById('edit-access-email');
    const email = input.value.trim().toLowerCase();
    if (!input.checkValidity()) {
      input.reportValidity();
      return;
    }
    if (State.itEmails.includes(email)) {
      this.setEditAccessStatus('Email ini sudah terdaftar sebagai Super Admin / Khusus IT.', true);
      this.showToast('Email sudah terdaftar sebagai Super Admin / Khusus IT.', 'warning');
      return;
    }
    if (State.editEmails.includes(email)) {
      this.setEditAccessStatus('Email tersebut sudah terdaftar di Pengelola / Level Edit.', true);
      this.showToast('Email sudah terdaftar di Pengelola / Level Edit.', 'warning');
      return;
    }
    try {
      await this.saveEditEmailList([...State.editEmails, email]);
      input.value = '';
      this.setEditAccessStatus(`Akses Pengelola / Level Edit ditambahkan untuk ${email}.`);
      this.showToast('Akun Pengelola / Level Edit berhasil ditambahkan.');
    } catch (error) {
      console.error('Gagal menambahkan Pengelola / Level Edit:', error);
      this.setEditAccessStatus('Gagal menyimpan perubahan Pengelola / Level Edit.', true);
      this.showToast('Gagal menambahkan Pengelola / Level Edit.', 'error');
    }
  },

  async removeEditEmail(email) {
    if (!this.requireIT()) return;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!State.editEmails.includes(normalizedEmail)) return;
    if (!confirm(`Hapus ${normalizedEmail} dari daftar Pengelola / Level Edit?`)) return;
    try {
      await this.saveEditEmailList(State.editEmails.filter(item => item !== normalizedEmail));
      this.setEditAccessStatus(`Akses Pengelola / Level Edit untuk ${normalizedEmail} telah dihapus.`);
      this.showToast('Akun Pengelola / Level Edit berhasil dihapus.');
    } catch (error) {
      console.error('Gagal menghapus Pengelola / Level Edit:', error);
      this.setEditAccessStatus('Gagal menghapus Pengelola / Level Edit.', true);
      this.showToast('Gagal menghapus Pengelola / Level Edit.', 'error');
    }
  },

  // --- AKUN USER KEBUN (PENGATURAN, KHUSUS ADMIN) ---
  setKebunUserStatus(message, isError = false) {
    const status = document.getElementById('kebun-user-status');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
  },

  populateKebunUserSelect(selectedUnitsOverride = null) {
    const container = document.getElementById('kebun-user-kebun-list');
    if (!container) return;
    const rawChecked = Array.isArray(selectedUnitsOverride)
      ? selectedUnitsOverride
      : Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
    const normalizedCheckedList = this.normalizeKebunList(rawChecked);
    const checkedLowerSet = new Set(normalizedCheckedList.map(u => u.toLowerCase()));

    const locations = this.getDynamicMasterKebunLocations();
    if (locations.length === 0 && normalizedCheckedList.length === 0) {
      container.innerHTML = '<span style="font-size: 0.78rem; color: var(--text-muted);">Belum ada lokasi di Master Kebun.</span>';
      return;
    }

    const knownLower = new Set(locations.map(item => item.nama_kebun.toLowerCase()));
    const extraAssigned = normalizedCheckedList
      .filter(name => !knownLower.has(name.toLowerCase()))
      .map(name => ({ nama_kebun: name, kategori: 'Unit Terdaftar Lainnya' }));

    const groups = this.groupLocationsByCategory([...locations, ...extraAssigned]);
    container.innerHTML = groups.map(({ group, items }) => `
      <div class="kebun-checkbox-group-title">${this.escape(group)}</div>
      ${items.map(item => {
        const val = this.escape(item.nama_kebun);
        const checked = checkedLowerSet.has(item.nama_kebun.toLowerCase()) ? ' checked' : '';
        return `
          <label class="kebun-checkbox-item">
            <input type="checkbox" name="kebun-user-units" value="${val}"${checked}>
            <span>${val}</span>
          </label>
        `;
      }).join('')}
    `).join('');
  },

  async syncKebunCollection() {
    if (this._syncingKebunCollection) return;
    this._syncingKebunCollection = true;
    try {
      const snap = await getDocs(collection(db, 'kebun'));
      Raw.kebun = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.nama_kebun || '').localeCompare(String(b.nama_kebun || ''), 'id', { numeric: true }));
      this.applyDataScope();
      this.populateKebunUserSelect();
    } catch (error) {
      console.warn('Gagal memuat ulang koleksi kebun terbaru:', error);
    } finally {
      this._syncingKebunCollection = false;
    }
  },

  renderSettingsView() {
    this.renderAdminEmailList();
    this.renderEditEmailList();
    this.renderKebunUserList();
    this.syncKebunCollection();
  },

  renderKebunUserList() {
    const list = document.getElementById('kebun-user-list');
    if (!list) return;
    const entries = Object.entries(State.kebunUsers);
    if (entries.length === 0) {
      list.innerHTML = '<li class="admin-email-item"><span>Belum ada akun User Kebun.</span></li>';
    } else {
      list.innerHTML = entries.map(([email, kebunVal]) => {
        const isBuiltIn = Object.prototype.hasOwnProperty.call(DEFAULT_KEBUN_USERS, email);
        const isUnitEditorEmail = State.kebunEditEmails.includes(String(email || '').trim().toLowerCase());
        const accessBadgeHtml = isUnitEditorEmail
          ? '<span class="kebun-access-badge kebun-access-badge--editor">Editor Unit</span>'
          : '<span class="kebun-access-badge kebun-access-badge--readonly">Lihat Saja</span>';
        const baseUnits = this.normalizeKebunList(kebunVal);
        const units = email === 'pks@agrinas.co.id'
          ? this.normalizeKebunList([...baseUnits, ...this.getDynamicPksUnits()])
          : baseUnits;
        const badgesHtml = units.map(u => `<span class="kebun-unit-pill">${this.escape(u)}</span>`).join('');
        return `
        <li class="admin-email-item">
          <div class="kebun-user-info">
            <div class="kebun-user-header">
              <span>${this.escape(email)}${isBuiltIn ? ' (bawaan)' : ''}</span>
              ${accessBadgeHtml}
            </div>
            <div class="kebun-unit-badges">${badgesHtml}</div>
          </div>
          <div class="admin-email-actions">
            <button type="button" class="btn btn-outline btn-edit-admin" data-edit-kebun-user="${this.escape(email)}" title="Edit cakupan unit untuk ${this.escape(email)}">Edit</button>
            <button type="button" class="btn btn-outline btn-remove-admin" data-remove-kebun-user="${this.escape(email)}"${isBuiltIn ? ' disabled title="Akun bawaan sistem tidak dapat dihapus dari menu ini"' : ''}>Hapus</button>
          </div>
        </li>
      `;
      }).join('');
    }
    this.populateKebunUserSelect();
  },

  editKebunUser(email) {
    if (!this.requireIT()) return;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !State.kebunUsers[normalizedEmail]) return;
    const emailInput = document.getElementById('kebun-user-email');
    const form = document.getElementById('form-kebun-user');
    const baseUnits = this.normalizeKebunList(State.kebunUsers[normalizedEmail]);
    const units = normalizedEmail === 'pks@agrinas.co.id'
      ? this.normalizeKebunList([...baseUnits, ...this.getDynamicPksUnits()])
      : baseUnits;

    if (emailInput) {
      emailInput.value = normalizedEmail;
    }
    this.populateKebunUserSelect(units);
    this.setKebunUserStatus(
      `Mode edit: ${normalizedEmail} (${units.length} unit dicentang). Tambah atau kurangi centang unit lalu klik Simpan User Kebun.`
    );
    if (form) {
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (emailInput) {
      emailInput.focus({ preventScroll: true });
    }
  },

  async saveKebunUsers(map) {
    const normalized = this.normalizeKebunUsers(map);
    await setDoc(doc(db, 'settings', 'roles'), { kebunUsers: normalized }, { merge: true });
    State.kebunUsers = normalized;
    this.renderKebunUserList();
    this.populateLaporanItLocationFilter();
    this.populateRekapLaporanStaffFilter();
  },

  async addKebunUser(e) {
    e.preventDefault();
    if (!this.requireIT()) return;
    const emailInput = document.getElementById('kebun-user-email');
    const checkboxContainer = document.getElementById('kebun-user-kebun-list');
    const email = emailInput.value.trim().toLowerCase();
    if (!emailInput.checkValidity()) {
      emailInput.reportValidity();
      return;
    }
    const selectedUnits = checkboxContainer
      ? Array.from(checkboxContainer.querySelectorAll('input[type="checkbox"]:checked'))
          .map(cb => this.normalizeLocationName(cb.value))
          .filter(Boolean)
      : [];
    if (selectedUnits.length === 0) {
      this.setKebunUserStatus('Centang minimal satu lokasi / unit dari Master Kebun.', true);
      this.showToast('Pilih minimal satu lokasi untuk User Kebun.', 'warning');
      return;
    }
    if (State.itEmails.includes(email) || State.editEmails.includes(email) || State.userRoles[email]) {
      this.setKebunUserStatus('Email ini sudah terdaftar sebagai Super Admin / IT atau Pengelola Level Edit.', true);
      this.showToast('Email sudah terdaftar dengan role lain.', 'warning');
      return;
    }

    try {
      await this.saveKebunUsers({ ...State.kebunUsers, [email]: selectedUnits });
      emailInput.value = '';
      if (checkboxContainer) {
        checkboxContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
      }
      this.setKebunUserStatus(`Akun ${email} ditetapkan untuk unit: ${selectedUnits.join(', ')}.`);
      this.showToast('Akun User Kebun / Wilayah berhasil disimpan.');
    } catch (error) {
      console.error('Gagal menyimpan akun User Kebun:', error);
      this.setKebunUserStatus('Gagal menyimpan akun User Kebun. Silakan coba kembali.', true);
      this.showToast('Gagal menyimpan akun User Kebun.', 'error');
    }
  },

  async removeKebunUser(email) {
    if (!this.requireAdmin()) return;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!State.kebunUsers[normalizedEmail]) return;
    if (Object.prototype.hasOwnProperty.call(DEFAULT_KEBUN_USERS, normalizedEmail)) {
      this.setKebunUserStatus('Akun bawaan sistem tidak dapat dihapus dari menu ini.', true);
      return;
    }
    if (!confirm(`Hapus akses User Kebun untuk ${normalizedEmail}?`)) return;
    const next = { ...State.kebunUsers };
    delete next[normalizedEmail];
    try {
      await this.saveKebunUsers(next);
      this.setKebunUserStatus(`Akses User Kebun untuk ${normalizedEmail} telah dihapus.`);
      this.showToast('Akun User Kebun berhasil dihapus.');
    } catch (error) {
      console.error('Gagal menghapus akun User Kebun:', error);
      this.setKebunUserStatus('Gagal menghapus akun User Kebun. Silakan coba kembali.', true);
      this.showToast('Gagal menghapus akun User Kebun.', 'error');
    }
  },

  requireAdmin() {
    if (this.isAdmin()) return true;
    alert('Aksi ini hanya tersedia untuk Admin Agrinas.');
    return false;
  },

  requireIT() {
    if (this.isITUser()) return true;
    alert('Aksi ini hanya tersedia untuk akun khusus IT / Admin IT.');
    return false;
  },

  requireManager() {
    if (this.canManageData()) return true;
    alert('Aksi ini hanya tersedia untuk akun dengan Level Edit atau Khusus IT.');
    return false;
  },

  requireOperationalMutate() {
    if (this.canMutateOperationalData()) return true;
    alert('Aksi ini hanya tersedia untuk akun IT, Pengelola, atau Admin Unit.');
    return false;
  },

  requireOperationalDelete() {
    if (this.canDeleteOperationalData()) return true;
    alert('Aksi hapus hanya tersedia untuk akun IT atau Pengelola.');
    return false;
  },

  getUnitScopedFormLocations() {
    const all = this.getSelectableLocations();
    if (!this.isUnitEditor()) return all;
    const assigned = this.getAssignedKebuns();
    const byName = new Map(all.map(item => [item.nama_kebun.toLowerCase(), item]));
    return assigned.map(name => {
      const cleaned = this.normalizeLocationName(name);
      return byName.get(cleaned.toLowerCase()) || { nama_kebun: cleaned, kategori: '' };
    });
  },

  validateUnitEditorLocation(lokasi) {
    if (!this.isUnitEditor()) return true;
    const cleaned = this.normalizeLocationName(lokasi);
    const assigned = this.getAssignedKebuns().map(u => this.normalizeLocationName(u).toLowerCase());
    if (!cleaned || !assigned.includes(cleaned.toLowerCase())) {
      this.showToast('Lokasi yang dipilih tidak termasuk dalam unit wilayah hak akses Anda.', 'warning');
      return false;
    }
    return true;
  },

  showToast(message, type = 'success') {
    const region = document.querySelector('.toast-region');
    if (!region) return;

    while (region.children.length >= 4) {
      region.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.className = `app-toast app-toast--${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.textContent = message;
    region.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 180);
    }, 4500);
  },

  async findDuplicateRecord(collectionNames, fieldName, value, excludedCollection = '', excludedId = '') {
    const normalizedValue = String(value || '').trim().toLowerCase();
    if (!normalizedValue) return null;

    for (const collectionName of collectionNames) {
      const list = Array.isArray(Raw[collectionName]) ? Raw[collectionName] : [];
      const duplicate = list.find(record => {
        if (collectionName === excludedCollection && record.id === excludedId) return false;
        return String(record[fieldName] || '').trim().toLowerCase() === normalizedValue;
      });
      if (duplicate) return { collectionName, record: duplicate };
    }
    return null;
  },

  // --- SEED DATA MASTER AWAL (HANYA KEBUN & JABATAN, HEMAT KUOTA DARI SNAPSHOT PERTAMA) ---
  // Koleksi operasional (karyawan, hardware, network, laporan_it) TIDAK di-auto-seed
  // agar data uji coba yang sudah dihapus tidak muncul kembali saat refresh.
  async seedMissingKebunFromSnapshot(docSnaps) {
    if (this._kebunSeedChecked || !this.canManageData()) return;
    this._kebunSeedChecked = true;
    try {
      const existingNames = new Set();
      const existingCodes = new Set();
      (docSnaps || []).forEach(docSnap => {
        const data = (docSnap && typeof docSnap.data === 'function' ? docSnap.data() : docSnap) || {};
        const name = this.normalizeLocationName(data.nama_kebun).toLowerCase();
        const code = String(data.kode_kebun || '').trim().toLowerCase();
        if (name) existingNames.add(name);
        if (code) existingCodes.add(code);
      });
      for (const item of DEFAULT_KEBUN) {
        const nameKey = this.normalizeLocationName(item.nama_kebun).toLowerCase();
        const codeKey = String(item.kode_kebun || '').trim().toLowerCase();
        if (!existingNames.has(nameKey) && !existingCodes.has(codeKey)) {
          await addDoc(collection(db, 'kebun'), { ...item, updatedAt: serverTimestamp() });
          existingNames.add(nameKey);
          existingCodes.add(codeKey);
        }
      }
    } catch (err) {
      this._kebunSeedChecked = false;
      console.error('Gagal menyinkronkan seed Master Kebun:', err);
    }
  },

  async seedMissingJabatanFromSnapshot(docSnaps) {
    if (this._jabatanSeedChecked || !this.isITUser()) return;
    this._jabatanSeedChecked = true;
    if (Array.isArray(docSnaps) && docSnaps.length > 0) return;
    try {
      for (const item of DEFAULT_JABATAN) {
        await addDoc(collection(db, 'jabatan'), { ...item, updatedAt: serverTimestamp() });
      }
    } catch (err) {
      this._jabatanSeedChecked = false;
      console.error('Gagal menyinkronkan seed Master Jabatan:', err);
    }
  },

  // --- REAL-TIME APPWRITE LISTENERS ---
  startRealtimeListeners(skipCleanup = false) {
    if (!skipCleanup) {
      this.stopRealtimeListeners({ keepAccess: true });
      if (this.realtimeCleanupAt) {
        const delay = Math.max(0, 350 - (Date.now() - this.realtimeCleanupAt));
        this.realtimeCleanupAt = 0;
        if (delay > 0) {
          const generation = this.realtimeGeneration;
          this.realtimeRestartTimer = setTimeout(() => {
            this.realtimeRestartTimer = null;
            if (generation === this.realtimeGeneration && State.user) {
              this.startRealtimeListeners(true);
            }
          }, delay);
          return;
        }
      }
    }
    if (this.realtimeRestartTimer) {
      clearTimeout(this.realtimeRestartTimer);
      this.realtimeRestartTimer = null;
    }
    this.realtimeGeneration += 1;
    const generation = this.realtimeGeneration;
    const isCurrentSession = () =>
      generation === this.realtimeGeneration && Boolean(State.user);
    const listenSnapshot = (target, onNext, onError) => onSnapshot(
      target,
      async snapshot => {
        if (!isCurrentSession()) return;
        if (this.isPrinting) {
          this.deferredPrintCallbacks.push(() => {
            if (isCurrentSession()) onNext(snapshot);
          });
          return;
        }
        await onNext(snapshot);
      },
      async error => {
        if (isCurrentSession() && onError) await onError(error);
      }
    );

    this.assetDeepLinkHandled = false;
    State.hardwareLoaded = false;
    State.networkLoaded = false;
    this.renderDashboard();

    const unsubAdminRoles = listenSnapshot(doc(db, 'settings', 'roles'), async (snapshot) => {
      const settings = snapshot.exists() ? snapshot.data() : {};
      const itList = this.normalizeAdminEmails(
        Array.isArray(settings.itEmails) ? settings.itEmails : settings.adminEmails
      );
      State.itEmails = itList;
      State.adminEmails = itList;
      State.editEmails = this.normalizeEditEmails(settings.editEmails);
      State.userRoles = this.normalizeUserRoles(settings.userRoles);
      const { normalized: cleanedKebunUsers, hasLegacyChanges } = this.sanitizeLegacyKebunUsers(settings.kebunUsers);
      State.kebunUsers = cleanedKebunUsers;
      State.kebunEditEmails = this.normalizeKebunEditEmails(settings.kebunEditEmails);
      await this.syncLegacyKebunUsersIfIT(cleanedKebunUsers, hasLegacyChanges);
      if (!isCurrentSession()) return;
      this.renderAdminEmailList();
      this.renderEditEmailList();
      this.renderKebunUserList();
      this.populateLaporanItLocationFilter();
      this.populateRekapLaporanStaffFilter();
      if (this.currentView === 'laporan-it') this.renderLaporanItTable();
      if (this.currentView === 'rekap-laporan-it') this.renderRekapLaporanItReport();
      if (State.user) {
        if (this.hasAuthorizedAccess(State.user)) this.updateRoleUI(State.user);
        else await this.denyUnauthorizedUser();
      }
    }, (error) => {
      console.error('Gagal menyinkronkan daftar akses pengelola:', error);
    });

    const unsubItSupportSettings = listenSnapshot(doc(db, 'settings', 'it_support'), (snapshot) => {
      this.applyItSupportPhone(
        snapshot.exists() ? snapshot.data().whatsappNumber : DEFAULT_IT_SUPPORT_PHONE
      );
    }, (error) => {
      console.error('Gagal menyinkronkan nomor WhatsApp IT Support:', error);
      this.setItSupportSettingsStatus('Nomor WhatsApp tidak dapat disinkronkan. Periksa koneksi atau izin sistem.', true);
    });

    const kebunScopeList = State.assignedKebuns.slice(0, 30);
    const scopedQuery = (colName, field = 'lokasi') => (
      kebunScopeList.length > 0
        ? query(collection(db, colName), where(field, 'in', kebunScopeList))
        : collection(db, colName)
    );

    const unsubKaryawan = listenSnapshot(scopedQuery('karyawan'), (snapshot) => {
      Raw.karyawan = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      this.applyDataScope();
      this.renderCurrentView();
      this.renderDataUpdateStamp();
    }, (error) => {
      console.error('Gagal menyinkronkan data karyawan:', error);
    });

    const unsubHardware = listenSnapshot(scopedQuery('hardware'), (snapshot) => {
      Raw.hardware = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      this.applyDataScope();
      State.hardwareLoaded = true;
      this.renderCurrentView();
      this.renderDataUpdateStamp();
      this.resolveAssetDeepLink();
    }, (error) => {
      console.error('Gagal menyinkronkan data hardware:', error);
    });

    const unsubNetwork = listenSnapshot(scopedQuery('network'), (snapshot) => {
      Raw.network = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      this.applyDataScope();
      State.networkLoaded = true;
      this.renderCurrentView();
      this.renderDataUpdateStamp();
      this.resolveAssetDeepLink();
    }, (error) => {
      console.error('Gagal menyinkronkan data network:', error);
    });

    const unsubLaporanIt = listenSnapshot(collection(db, 'laporan_it'), (snapshot) => {
      Raw.laporan_it = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const da = String(a.tanggal || '');
          const dbDate = String(b.tanggal || '');
          if (da !== dbDate) return dbDate.localeCompare(da);
          return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        });
      this.applyDataScope();
      this.renderCurrentView();
      if (this.currentView !== 'dashboard') this.renderDashboard();
      if (this.currentView !== 'rekap-laporan-it') this.renderRekapLaporanItReport();
      this.renderDataUpdateStamp();
    }, (error) => {
      console.error('Gagal menyinkronkan data laporan kerja IT Support:', error);
    });

    const unsubKebun = listenSnapshot(collection(db, 'kebun'), (snapshot) => {
      Raw.kebun = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.nama_kebun || '').localeCompare(String(b.nama_kebun || ''), 'id', { numeric: true }));
      this.applyDataScope();
      this.populateKebunUserSelect();
      const modalLaporan = document.getElementById('modal-laporan-it');
      if (modalLaporan && modalLaporan.classList.contains('active')) {
        const lokasiSelect = document.getElementById('laporan-it-lokasi');
        this.populateLaporanItLokasiDropdown(lokasiSelect ? lokasiSelect.value : '');
      }
      this.renderCurrentView();
      this.renderDataUpdateStamp();
      this.seedMissingKebunFromSnapshot(snapshot.docs);
    }, (error) => {
      console.error('Gagal menyinkronkan data kebun:', error);
    });

    const unsubJabatan = listenSnapshot(collection(db, 'jabatan'), (snapshot) => {
      Raw.jabatan = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.nama_jabatan || '').localeCompare(String(b.nama_jabatan || ''), 'id', { numeric: true }));
      this.applyDataScope();
      this.renderCurrentView();
      this.renderDataUpdateStamp();
      this.seedMissingJabatanFromSnapshot(snapshot.docs);
    }, (error) => {
      console.error('Gagal menyinkronkan data jabatan:', error);
    });

    const activityQuery = query(
      collection(db, 'activity_logs'),
      orderBy('timestamp', 'desc'),
      limit(8)
    );
    const unsubActivityLogs = State.assignedKebun ? null : listenSnapshot(activityQuery, (snapshot) => {
      State.activityLogs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      this.renderDashboard();
      this.renderDataUpdateStamp();
    }, (error) => {
      console.error('Gagal menyinkronkan riwayat aktivitas:', error);
    });

    State.unsubscribers = [
      unsubAdminRoles,
      unsubItSupportSettings,
      unsubKaryawan,
      unsubHardware,
      unsubNetwork,
      unsubLaporanIt,
      unsubKebun,
      unsubJabatan,
      unsubActivityLogs
    ].filter(Boolean);
  },

  restartRealtimeListeners() {
    const hadSubscriptions = State.unsubscribers.length > 0;
    this.stopRealtimeListeners({ keepAccess: true });
    if (!hadSubscriptions || !State.user) {
      this.startRealtimeListeners(true);
      return;
    }

    const generation = this.realtimeGeneration;
    this.realtimeRestartTimer = setTimeout(() => {
      this.realtimeRestartTimer = null;
      if (generation === this.realtimeGeneration && State.user) {
        this.startRealtimeListeners(true);
      }
    }, 350);
  },

  stopRealtimeListeners(options = {}) {
    this.realtimeGeneration += 1;
    if (this.realtimeRestartTimer) {
      clearTimeout(this.realtimeRestartTimer);
      this.realtimeRestartTimer = null;
    }
    const unsubscribers = State.unsubscribers;
    State.unsubscribers = [];
    if (unsubscribers.length > 0) this.realtimeCleanupAt = Date.now();
    unsubscribers.forEach(unsubscribe => {
      try {
        unsubscribe();
      } catch (error) {
        console.warn('Gagal menghentikan listener realtime:', error);
      }
    });
    this.resetSessionData(options);
  },

  // Bersihkan seluruh data sesi (State, pencarian, baris yang terbuka).
  // keepAccess=true dipakai saat memulai listener setelah login agar role/kebun aktif tidak terhapus.
  resetSessionData(options = {}) {
    Raw.karyawan = [];
    Raw.hardware = [];
    Raw.network = [];
    Raw.laporan_it = [];
    Raw.kebun = [];
    Raw.jabatan = [];
    if (!options.keepAccess) {
      State.assignedKebun = '';
      State.assignedKebuns = [];
      State.selectedUserUnit = '';
      State.itSelectedUnit = '';
      State.activeRole = '';
      State.userPhotoData = '';
      State.userAvatarInitial = 'A';
      this.pendingAvatarData = '';
      this.pendingExcelImport = null;
      State.itEmails = [...DEFAULT_IT_EMAILS];
      State.adminEmails = [...DEFAULT_IT_EMAILS];
      State.editEmails = [...DEFAULT_EDIT_EMAILS];
      State.userRoles = { ...DEFAULT_USER_ROLES };
      State.kebunUsers = { ...DEFAULT_KEBUN_USERS };
      State.kebunEditEmails = [...DEFAULT_KEBUN_EDIT_EMAILS];
      this.itUnitPrompted = false;
      this._kebunSeedChecked = false;
      this._jabatanSeedChecked = false;
      this.hardwareFilter = 'all';
      this.networkFilter = 'all';
      this.hardwareStatusFilter = 'all';
      this.hardwareLocationFilter = 'all';
      this.networkStatusFilter = 'all';
      this.inventoryCategoryFilter = 'all';
      this.auditLocationFilter = 'all';
      this.auditLocationListOpen = false;
      this.laporanItTypeFilter = 'all';
      this.laporanItLocationFilter = 'all';
      this.laporanItStatusFilter = 'all';
      this.resetLaporanItPeriodToCurrentMonth();
      this.rekapLaporanStaffFilter = 'all';
      this.rekapLaporanUnitFilter = 'all';
      this.rekapLaporanTypeFilter = 'all';
      this.rekapLaporanStatusFilter = 'all';
      this.resetRekapLaporanItPeriodToCurrentMonth();
      document.body.classList.remove('role-user-kebun', 'role-unit-editor', 'role-non-it');
      this.updateHeaderUnitIndicator(false);
      this.closeModal('modal-select-unit');
    }
    State.karyawan = [];
    State.hardware = [];
    State.network = [];
    State.laporan_it = [];
    State.kebun = [];
    State.jabatan = [];
    State.activityLogs = [];
    State.hardwareLoaded = false;
    State.networkLoaded = false;
    this.inventorySearchQuery = '';
    const invSearchInput = document.getElementById('inventory-search-input');
    if (invSearchInput) invSearchInput.value = '';
    this.updateInventorySearchClearButton();
    this.inventoryLocationFilter = 'all';
    this.inventoryLocationListOpen = false;
    this.inventoryAllocationFilter = 'all';
    this.inventoryAllocationListOpen = false;
    this.jabatanSearchQuery = '';
    const jabatanSearchInput = document.getElementById('jabatan-search-input');
    if (jabatanSearchInput) jabatanSearchInput.value = '';
    this.laporanItSearchQuery = '';
    const laporanItSearchInput = document.getElementById('laporan-it-search-input');
    if (laporanItSearchInput) laporanItSearchInput.value = '';
    this.expandedInventoryEmployeeIds.clear();
    this.clearGlobalSearch();
    this.expandedHardwareIds.clear();
    this.expandedKaryawanIds.clear();
  },

  clearGlobalSearch() {
    this.globalKeyword = '';
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) searchInput.value = '';
    const searchPopup = document.getElementById('search-results-popup');
    if (searchPopup) searchPopup.classList.remove('show');
  },

  // --- SPA NAVIGATION ---
  navigateTo(viewId, options = {}) {
    viewId = this.resolveAllowedView(viewId);
    this.currentView = viewId;
    if (!options.keepSearch) this.clearGlobalSearch();
    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) {
      targetView.classList.remove('page-enter');
      void targetView.offsetWidth;
    }

    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.view === viewId);
    });

    document.querySelectorAll('.view-section').forEach(view => {
      view.classList.remove('active');
    });
    if (targetView) {
      targetView.classList.add('active', 'page-enter');
      document.body.classList.remove('navigation-progress');
      void document.body.offsetWidth;
      document.body.classList.add('navigation-progress');
    }

    const titles = {
      dashboard: { main: 'Dashboard Utama Aset', sub: 'RINGKASAN SISTEM & STATISTIK' },
      karyawan: { main: 'Master Karyawan', sub: 'DAFTAR PEGAWAI & PEMEGANG ASET' },
      hardware: { main: 'Master Barang', sub: 'DAFTAR BARANG & SPESIFIKASI TEKNIS' },
      kebun: { main: 'Master Kebun', sub: 'DAFTAR KEBUN, PKS & LOKASI KERJA' },
      jabatan: { main: 'Master Jabatan', sub: 'DAFTAR JABATAN & LEVEL AKSES SISTEM' },
      inventaris: { main: 'Data Inventaris', sub: 'REKAP BARANG & PEMEGANG INVENTARIS' },
      network: { main: 'Network & Server', sub: 'INFRASTRUKTUR JARINGAN & SERVER' },
      'laporan-it': { main: 'Laporan Kerja IT Support', sub: 'REKAP PEKERJAAN HARIAN & BULANAN IT SUPPORT' },
      audit: { main: 'Laporan Inventaris', sub: 'REKAPITULASI ASET IT & CETAK LAPORAN INVENTARIS' },
      'rekap-laporan-it': { main: 'Rekap Laporan Kerja', sub: 'PRATINJAU FORMAL & CETAK LAPORAN KERJA IT SUPPORT' },
      pengaturan: { main: 'Pengaturan Sistem', sub: 'PROFIL AKUN & PENGATURAN SISTEM' }
    };

    const titleInfo = titles[viewId] || { main: 'Inventaris', sub: 'PT AGRINAS PALMA NUSANTARA CRO 6' };
    document.getElementById('page-breadcrumb-main').textContent = titleInfo.main;
    document.getElementById('page-breadcrumb-sub').textContent = titleInfo.sub;

    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.renderCurrentView();
  },

  renderCurrentView() {
    switch (this.currentView) {
      case 'dashboard': this.renderDashboard(); break;
      case 'karyawan': this.renderKaryawanTable(); break;
      case 'hardware': this.renderHardwareTable(); break;
      case 'kebun': this.renderKebunTable(); break;
      case 'jabatan': this.renderJabatanTable(); break;
      case 'inventaris': this.renderDataInventarisTable(); break;
      case 'network': this.renderNetworkTable(); break;
      case 'laporan-it': this.renderLaporanItTable(); break;
      case 'audit': this.renderAuditReport(); break;
      case 'rekap-laporan-it': this.renderRekapLaporanItReport(); break;
      case 'pengaturan': this.renderSettingsView(); break;
    }
  },

  renderAll() {
    this.renderDashboard();
    this.renderKaryawanTable();
    this.renderHardwareTable();
    this.renderKebunTable();
    this.renderJabatanTable();
    this.renderDataInventarisTable();
    this.renderNetworkTable();
    this.renderLaporanItTable();
    this.renderAuditReport();
    this.renderRekapLaporanItReport();
    this.renderDataUpdateStamp();
  },

  // --- DASHBOARD RENDERER ---
  renderDashboard() {
    const { karyawan, hardware, network, laporan_it } = State;

    let servisCount = 0;
    hardware.forEach(h => {
      if (h.status === 'Perlu Servis' || h.status === 'Rusak') servisCount++;
    });
    network.forEach(n => {
      if (n.status === 'Maintenance' || n.status === 'Offline') servisCount++;
    });

    document.getElementById('stat-karyawan').textContent = karyawan.length;
    document.getElementById('stat-hardware').textContent = hardware.length;
    document.getElementById('stat-network').textContent = network.length;
    const statServis = document.getElementById('stat-servis');
    statServis.textContent = servisCount;
    statServis.classList.toggle('has-alert', servisCount > 0);

    const currentYm = this.getTodayDate().slice(0, 7);
    const monthReportCount = laporan_it.filter(item => String(item.tanggal || '').slice(0, 7) === currentYm).length;
    const onProgressCount = laporan_it.filter(item => String(item.status || '').trim().toLowerCase() === 'on progress').length;
    const statLaporanMonth = document.getElementById('stat-laporan-bulan-ini');
    if (statLaporanMonth) statLaporanMonth.textContent = monthReportCount;
    const statLaporanProgress = document.getElementById('stat-laporan-progress');
    if (statLaporanProgress) {
      statLaporanProgress.textContent = onProgressCount;
      statLaporanProgress.classList.toggle('has-alert', onProgressCount > 0);
    }

    const recentTbody = document.getElementById('dashboard-recent-hardware');
    const keyword = (this.globalKeyword || '').toLowerCase().trim();

    let recentItems = [...hardware].reverse();
    if (keyword) {
      recentItems = recentItems.filter(item =>
        (item.kode || '').toLowerCase().includes(keyword) ||
        (item.jenis || '').toLowerCase().includes(keyword) ||
        (item.merek || '').toLowerCase().includes(keyword) ||
        (item.pemegang || '').toLowerCase().includes(keyword) ||
        (item.sn || '').toLowerCase().includes(keyword)
      );
    } else {
      recentItems = recentItems.slice(0, 4);
    }

    if (recentItems.length === 0) {
      recentTbody.innerHTML = '<tr><td colspan="5" class="text-center" style="padding: 20px; color: var(--text-muted);">Belum ada data perangkat atau tidak ditemukan.</td></tr>';
    } else {
      recentTbody.innerHTML = recentItems.map(item => `
        <tr>
          <td><span class="asset-tag">${this.escape(item.kode)}</span></td>
          <td><strong>${this.escape(item.jenis)}</strong></td>
          <td>${this.escape(item.merek)}</td>
          <td>${this.escape(item.pemegang)}</td>
          <td>${this.getStatusBadge(item.status)}</td>
        </tr>
      `).join('');
    }

    const activityList = document.getElementById('dashboard-activity-list');
    const hardwareCriticals = hardware.filter(h => this.matchesAssetStatus(h.status, 'critical'));
    const networkCriticals = network.filter(n => n.status === 'Maintenance' || n.status === 'Offline');
    const criticalCount = hardwareCriticals.length + networkCriticals.length;

    let activitiesHtml = '';
    if (criticalCount > 0) {
      activitiesHtml += `
        <div class="activity-item" style="border-left-color: var(--warning);">
          <div>
            <div class="item-title">
              <svg class="activity-icon activity-icon--warning" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"></path>
                <path d="M12 9v4M12 17h.01"></path>
              </svg>
              <span>${criticalCount} Perangkat Membutuhkan Tindakan</span>
            </div>
            <div class="item-time">${hardwareCriticals.length} hardware dan ${networkCriticals.length} network perlu diperiksa</div>
          </div>
          <button class="btn btn-outline btn-sm" onclick="app.showCriticalAssets()">Cek</button>
        </div>
      `;
    }

    activitiesHtml += `
      <div class="activity-item">
        <div>
          <div class="item-title">
            <svg class="activity-icon activity-icon--sync" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 4 16.3"></path>
              <path d="M8 16v4l-2-2M16 20v-4l2 2"></path>
            </svg>
            <span>Sinkronisasi Data Aktif</span>
          </div>
          <div class="item-time">Data tersimpan secara real-time di server.</div>
        </div>
        <span class="badge badge-success">ONLINE</span>
      </div>
      <div class="activity-item">
        <div>
          <div class="item-title">
            <svg class="activity-icon activity-icon--organization" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"></path>
              <path d="M9 9h.01M15 9h.01M9 12h.01M15 12h.01"></path>
            </svg>
            <span>PT Agrinas Palma Nusantara CRO 6</span>
          </div>
          <div class="item-time">Laporan Inventaris Aset IT Siap Dicetak.</div>
        </div>
        <button class="btn btn-outline btn-sm" onclick="app.navigateTo('audit')">Laporan</button>
      </div>
    `;

    const collectionNames = {
      karyawan: 'Karyawan',
      hardware: 'Hardware',
      network: 'Network & Server',
      laporan_it: 'Laporan Kerja IT',
      kebun: 'Kebun',
      jabatan: 'Jabatan'
    };
    activitiesHtml += '<h3 class="activity-log-heading">Riwayat Perubahan Data</h3>';
    if (State.activityLogs.length === 0) {
      activitiesHtml += '<div class="activity-log-empty">Belum ada aktivitas perubahan data.</div>';
    } else {
      activitiesHtml += State.activityLogs.slice(0, 8).map(log => {
        const date = new Date(Number(log.timestamp));
        const timestamp = Number.isNaN(date.getTime())
          ? '-'
          : date.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
        const entityName = collectionNames[log.collection] || log.collection || 'Data';
        return `
          <div class="activity-item activity-log-item">
            <div>
              <div class="item-title">${this.escape(log.action)} · ${this.escape(entityName)}</div>
              <div class="item-time">${this.escape(log.item)} · ${this.escape(log.actor)}</div>
            </div>
            <time class="activity-log-timestamp">${this.escape(timestamp)}</time>
          </div>
        `;
      }).join('');
    }
    activityList.innerHTML = activitiesHtml;
  },

  // --- CRUD: KARYAWAN ---
  getKaryawanDepartemen(karyawan) {
    return karyawan.departemen || karyawan.divisi || '-';
  },

  getKaryawanInventoryBadge(status, karyawan = null) {
    if (status === 'Ada') {
      // Di detail baris Master Karyawan, badge "Ada" berupa tombol yang membuka modal aset
      if (karyawan && karyawan.id) {
        const label = this.escape(karyawan.nama || 'karyawan');
        return `<button type="button" class="badge-inventory-status has-inventory is-clickable" data-karyawan-action="view-assets" data-id="${this.escape(karyawan.id)}" title="Klik untuk melihat detail aset" aria-label="Lihat detail aset IT ${label}">Ada <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5M12 8h.01"></path></svg></button>`;
      }
      return '<span class="badge-inventory-status has-inventory">Ada</span>';
    }
    if (status === 'Tidak') {
      return '<span class="badge-inventory-status no-inventory">Tidak</span>';
    }
    return '<span class="badge-inventory-status inventory-unknown">Belum dilengkapi</span>';
  },

  getKaryawanStatus(status) {
    return status || 'Belum diatur';
  },

  getKaryawanStatusBadge(status) {
    const value = this.getKaryawanStatus(status);
    const statusClass = value === 'APN (HO)'
      ? 'employee-status-apn'
      : value === 'Ex-DPN (Agrinas)'
        ? 'employee-status-ex-dpn'
        : value === 'Karyawan Tetap'
          ? 'employee-status-permanent'
          : value === 'Karyawan Kontrak (PKWT)'
            ? 'employee-status-contract'
            : 'employee-status-unknown';
    return `<span class="employee-status-badge ${statusClass}">${this.escape(value)}</span>`;
  },

  renderKaryawanTenure(karyawan) {
    const startDate = karyawan.tanggal_mulai ? this.formatDate(karyawan.tanggal_mulai) : '-';
    const summary = this.getTenureSummary(karyawan);
    const escapedSummary = this.escape(summary);
    const endLine = karyawan.akhir_jabatan
      ? `Selesai / Pensiun: ${this.formatDate(karyawan.akhir_jabatan)}`
      : escapedSummary;
    const summaryLine = karyawan.akhir_jabatan
      ? `<div class="employee-tenure-summary${summary.includes('Peringatan:') ? ' is-warning' : ''}">${escapedSummary}</div>`
      : '';
    return `
      <div class="employee-tenure-start">Mulai: ${startDate}</div>
      <div class="employee-tenure-end">${endLine}</div>
      ${summaryLine}
      ${this.getEmploymentBadge(karyawan.status_jabatan)}
    `;
  },

  getKaryawanTenureExportValue(karyawan) {
    return this.getTenureSummary(karyawan);
  },

  renderKaryawanExpandedDetails(karyawan) {
    return `
      <div class="employee-expanded-grid">
        <div class="employee-expanded-item">
          <span>NIK / NIP</span>
          <strong>${this.escape(karyawan.nik || '-')}</strong>
        </div>
        <div class="employee-expanded-item">
          <span>Jabatan</span>
          <strong>${this.escape(karyawan.jabatan || '-')}</strong>
        </div>
        <div class="employee-expanded-item employee-expanded-item--tenure">
          <span>Masa Jabatan / Estimasi Pensiun</span>
          <div>${this.renderKaryawanTenure(karyawan)}</div>
        </div>
        <div class="employee-expanded-item">
          <span>Status Inventaris IT</span>
          <div>${this.getKaryawanInventoryBadge(karyawan.statusInventaris, karyawan)}</div>
        </div>
        <div class="employee-expanded-item employee-expanded-item--wide">
          <span>Penjelasan Inventaris IT</span>
          <p>${this.escape(karyawan.keteranganInventaris || '-')}</p>
        </div>
      </div>
    `;
  },

  getFilteredKaryawanItems() {
    const keyword = this.globalKeyword.toLowerCase().trim();
    return State.karyawan.filter(k =>
      [
        k.nama, k.nik, k.jabatan, k.departemen, k.divisi, this.normalizeLocationName(k.lokasi),
        k.status_karyawan, k.statusInventaris, k.keteranganInventaris,
        k.tanggal_mulai, k.akhir_jabatan, k.status_jabatan
      ].some(value => String(value || '').toLowerCase().includes(keyword))
    );
  },

  renderKaryawanTable() {
    const tbody = document.getElementById('table-karyawan-body');
    const filtered = this.getFilteredKaryawanItems();

    document.getElementById('showing-karyawan').textContent = `Menampilkan ${filtered.length} dari ${State.karyawan.length} karyawan`;

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center employee-table-empty">Tidak ada data karyawan yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((k, index) => {
      const id = this.escape(k.id);
      const expanded = this.expandedKaryawanIds.has(k.id);
      const detailsId = `employee-details-${id}`;
      return `
        <tr class="employee-summary-row${expanded ? ' is-expanded' : ''}">
          <td class="employee-expand-cell">
            <button type="button" class="employee-expand-button" data-karyawan-action="toggle"
              data-id="${id}" aria-expanded="${expanded}" aria-controls="${detailsId}"
              title="${expanded ? 'Tutup' : 'Buka'} detail ${this.escape(k.nama)}"
              aria-label="${expanded ? 'Tutup' : 'Buka'} detail ${this.escape(k.nama)}">
              ${this.actionIcon('chevron')}
            </button>
          </td>
          <td class="employee-number-cell">${index + 1}</td>
          <td class="employee-name-cell"><strong>${this.escape(k.nama || '-')}</strong></td>
          <td>${this.escape(this.normalizeLocationName(k.lokasi) || '-')}</td>
          <td>${this.escape(this.getKaryawanDepartemen(k))}</td>
          <td>${this.getKaryawanStatusBadge(k.status_karyawan)}</td>
          <td class="employee-actions-cell">
            <div class="employee-actions">
              <button type="button" class="btn-icon edit" title="Edit Karyawan" aria-label="Edit ${this.escape(k.nama)}" data-karyawan-action="edit" data-id="${id}">
                ${this.actionIcon('edit')}
              </button>
              ${this.canDeleteKaryawanItem(k) ? `
              <button type="button" class="btn-icon delete" title="Hapus Karyawan" aria-label="Hapus ${this.escape(k.nama)}" data-karyawan-action="delete" data-id="${id}">
                ${this.actionIcon('delete')}
              </button>` : ''}
            </div>
          </td>
        </tr>
        <tr class="employee-detail-row${expanded ? ' is-expanded' : ''}">
          <td colspan="7">
            <div class="employee-detail-clip" id="${detailsId}" aria-hidden="${!expanded}">
              <div class="employee-detail-inner">${this.renderKaryawanExpandedDetails(k)}</div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  openKaryawanModal(karyawan = null) {
    if (!this.requireOperationalMutate()) return;
    const title = document.getElementById('modal-karyawan-title');
    const form = document.getElementById('form-karyawan');
    form.reset();
    const defaultUnitLokasi = !karyawan && this.isUnitEditor()
      ? (State.selectedUserUnit || (State.assignedKebuns.length === 1 ? State.assignedKebuns[0] : ''))
      : '';
    this.populateKaryawanLokasiDropdown(karyawan ? karyawan.lokasi : defaultUnitLokasi);
    this.populateKaryawanJabatanDropdown(karyawan ? karyawan.jabatan : '');

    if (karyawan) {
      title.textContent = 'Edit Master Karyawan';
      document.getElementById('karyawan-id').value = karyawan.id;
      document.getElementById('karyawan-nik').value = karyawan.nik || '';
      document.getElementById('karyawan-nama').value = karyawan.nama || '';
      document.getElementById('karyawan-departemen').value = karyawan.departemen || karyawan.divisi || '';
      document.getElementById('karyawan-jabatan').value = String(karyawan.jabatan || '').trim();
      document.getElementById('karyawan-lokasi').value = this.normalizeLocationName(karyawan.lokasi) || '';
      document.getElementById('karyawan-status-karyawan').value =
        karyawan.status_karyawan || (karyawan.status_jabatan === 'Kontrak (PKWT)' ? 'Karyawan Kontrak (PKWT)' : '');
      document.getElementById('karyawan-status-inventaris').value = karyawan.statusInventaris || '';
      document.getElementById('karyawan-keterangan-inventaris').value = karyawan.keteranganInventaris || '';
      document.getElementById('karyawan-tanggal-mulai').value = karyawan.tanggal_mulai || '';
      document.getElementById('karyawan-akhir-jabatan').value = karyawan.akhir_jabatan || '';
      document.getElementById('karyawan-status-jabatan').value = karyawan.status_jabatan || 'Karyawan Tetap';
    } else {
      title.textContent = 'Tambah Master Karyawan';
      document.getElementById('karyawan-id').value = '';
      document.getElementById('karyawan-status-karyawan').value = '';
      document.getElementById('karyawan-status-jabatan').value = 'Karyawan Tetap';
    }
    this.updateKaryawanInventorySuggestion();
    this.openModal('modal-karyawan');
  },

  async saveKaryawan(e) {
    e.preventDefault();
    if (!this.requireOperationalMutate()) return;
    const id = document.getElementById('karyawan-id').value;
    const oldItem = id
      ? (State.karyawan.find(k => k.id === id) || Raw.karyawan.find(k => k.id === id) || null)
      : null;
    const selectedLokasi = this.normalizeLocationName(document.getElementById('karyawan-lokasi').value);
    const lokasi = selectedLokasi || (oldItem ? this.normalizeLocationName(oldItem.lokasi) : '');
    if (this.isUnitEditor()) {
      if (!lokasi) {
        this.showToast('Lokasi Kerja wajib dipilih sesuai unit wilayah Anda.', 'warning');
        return;
      }
      if (!this.validateUnitEditorLocation(lokasi)) return;
      if (oldItem && oldItem.lokasi && !this.validateUnitEditorLocation(oldItem.lokasi)) return;
    }
    const payload = {
      nik: document.getElementById('karyawan-nik').value.trim(),
      nama: document.getElementById('karyawan-nama').value.trim(),
      departemen: document.getElementById('karyawan-departemen').value.trim(),
      divisi: document.getElementById('karyawan-departemen').value.trim(),
      jabatan: document.getElementById('karyawan-jabatan').value.trim(),
      lokasi,
      status_karyawan: document.getElementById('karyawan-status-karyawan').value,
      statusInventaris: document.getElementById('karyawan-status-inventaris').value,
      keteranganInventaris: document.getElementById('karyawan-keterangan-inventaris').value.trim(),
      tanggal_mulai: document.getElementById('karyawan-tanggal-mulai').value,
      akhir_jabatan: document.getElementById('karyawan-akhir-jabatan').value,
      status_jabatan: document.getElementById('karyawan-status-jabatan').value,
      updatedAt: serverTimestamp()
    };

    try {
      const duplicate = await this.findDuplicateRecord(['karyawan'], 'nik', payload.nik, 'karyawan', id);
      if (duplicate) {
        this.showToast(`NIK/NIP "${payload.nik}" sudah digunakan. Gunakan nomor yang berbeda.`, 'warning');
        return;
      }

      if (id) {
        await updateDoc(doc(db, 'karyawan', id), payload);
        await this.logActivity('Edit', 'karyawan', `${payload.nama} (${payload.nik})`);

        const oldNamaTrim = oldItem ? String(oldItem.nama || '').trim() : '';
        if (oldNamaTrim && oldNamaTrim !== payload.nama) {
          const isUnitEd = this.isUnitEditor();
          const assignedSet = isUnitEd
            ? new Set(this.getAssignedKebuns().map(u => this.normalizeLocationName(u).toLowerCase()))
            : null;
          const canCascadeDoc = record => {
            if (!isUnitEd) return true;
            const recLoc = this.normalizeLocationName(record && record.lokasi).toLowerCase();
            return Boolean(recLoc && assignedSet.has(recLoc));
          };
          const oldNamaLower = oldNamaTrim.toLowerCase();

          const affectedHw = State.hardware.filter(h =>
            String(h.pemegang || '').trim().toLowerCase() === oldNamaLower && canCascadeDoc(h)
          );
          for (const hw of affectedHw) {
            try {
              await updateDoc(doc(db, 'hardware', hw.id), {
                pemegang: payload.nama,
                updatedAt: serverTimestamp()
              });
            } catch (cascadeErr) {
              console.warn('Lewati sinkronisasi nama pemegang hardware:', hw.id, cascadeErr);
            }
          }
        }
      } else {
        await addDoc(collection(db, 'karyawan'), payload);
        await this.logActivity('Tambah', 'karyawan', `${payload.nama} (${payload.nik})`);
      }
      this.closeModal('modal-karyawan');
      this.showToast(id ? 'Data karyawan berhasil diperbarui.' : 'Data karyawan berhasil disimpan.');
    } catch (err) {
      this.showToast('Gagal menyimpan data karyawan: ' + getUserFacingError(err), 'error');
    }
  },

  editKaryawan(id) {
    const item = State.karyawan.find(k => k.id === id);
    if (!item) return;
    
    // Validasi RBAC: Admin Unit hanya bisa edit karyawan di unitnya sendiri
    const itemLoc = this.normalizeLocationName(item.lokasi);
    if (this.isUnitEditor()) {
      const assignedUnits = this.getAssignedKebuns();
      const hasAccess = assignedUnits.some(u => this.normalizeLocationName(u) === itemLoc);
      if (!hasAccess) {
        this.showToast('Anda tidak memiliki akses untuk mengedit karyawan di unit lain.', 'error');
        return;
      }
    }
    
    this.openKaryawanModal(item);
  },

  toggleKaryawanRow(id) {
    if (this.expandedKaryawanIds.has(id)) {
      this.expandedKaryawanIds.delete(id);
    } else {
      this.expandedKaryawanIds.add(id);
    }
    this.renderKaryawanTable();
  },

  showKaryawanAssets(id) {
    const karyawan = State.karyawan.find(item => item.id === id);
    if (!karyawan) {
      this.showToast('Data karyawan tidak ditemukan.', 'warning');
      return;
    }

    const norm = value => String(value || '').trim().toLowerCase();
    const holder = norm(karyawan.nama);
    const hardwareAssets = State.hardware
      .filter(item => norm(item.pemegang) === holder)
      .map(item => ({
        kode: item.kode,
        jenis: this.getHardwareCategory(item),
        merek: item.merek,
        status: item.status,
        catatan: [item.prosesor, item.ram, item.penyimpanan, item.keterangan_teknis]
          .map(value => String(value || '').trim()).filter(Boolean).join(' • ')
      }));
    const networkAssets = State.network
      .filter(item => norm(item.pemegang) === holder)
      .map(item => ({
        kode: item.kode,
        jenis: item.kategori,
        merek: item.nama,
        status: item.status,
        catatan: [item.ip && item.ip !== '-' ? `IP ${item.ip}` : '', item.lokasi]
          .filter(Boolean).join(' • ')
      }));
    const assets = [...hardwareAssets, ...networkAssets];

    document.getElementById('karyawan-assets-name').textContent = karyawan.nama || '-';
    document.getElementById('karyawan-assets-nik').textContent = karyawan.nik || '-';
    document.getElementById('karyawan-assets-jabatan').textContent = karyawan.jabatan || '-';
    document.getElementById('karyawan-assets-lokasi').textContent = this.normalizeLocationName(karyawan.lokasi) || '-';
    document.getElementById('karyawan-assets-count').textContent = `${assets.length} perangkat tercatat`;

    const tbody = document.getElementById('karyawan-assets-body');
    if (assets.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center" style="padding: 20px; color: var(--text-muted);">Belum ada perangkat IT yang tercatat atas nama karyawan ini di Master Barang.</td></tr>';
    } else {
      tbody.innerHTML = assets.map(asset => `
        <tr>
          <td><span class="asset-tag">${this.escape(asset.kode || '-')}</span></td>
          <td><strong>${this.escape(asset.jenis || '-')}</strong></td>
          <td>${this.escape(asset.merek || '-')}</td>
          <td>${this.getStatusBadge(asset.status || '-')}</td>
          <td class="karyawan-assets-note">${this.escape(asset.catatan || '-')}</td>
        </tr>
      `).join('');
    }
    this.openModal('modal-karyawan-assets');
  },

  showKaryawanDetail(id) {
    const karyawan = State.karyawan.find(item => item.id === id);
    if (!karyawan) return;

    document.getElementById('detail-karyawan-nik').textContent = karyawan.nik || '-';
    document.getElementById('detail-karyawan-nama').textContent = karyawan.nama || '-';
    document.getElementById('detail-karyawan-jabatan').textContent = karyawan.jabatan || '-';
    document.getElementById('detail-karyawan-departemen').textContent = this.getKaryawanDepartemen(karyawan);
    document.getElementById('detail-karyawan-lokasi').textContent = this.normalizeLocationName(karyawan.lokasi) || '-';
    document.getElementById('detail-karyawan-status-inventaris').innerHTML =
      this.getKaryawanInventoryBadge(karyawan.statusInventaris);
    document.getElementById('detail-karyawan-keterangan-inventaris').textContent =
      karyawan.keteranganInventaris || '-';
    document.getElementById('detail-karyawan-status-jabatan').innerHTML =
      this.getEmploymentBadge(karyawan.status_jabatan);
    document.getElementById('detail-karyawan-tanggal-mulai').textContent =
      karyawan.tanggal_mulai ? this.formatDate(karyawan.tanggal_mulai) : 'Belum diisi';
    document.getElementById('detail-karyawan-akhir-jabatan').textContent =
      karyawan.akhir_jabatan ? this.formatDate(karyawan.akhir_jabatan) : 'Belum diatur';
    document.getElementById('detail-karyawan-masa-jabatan').textContent =
      this.getTenureSummary(karyawan);
    this.openModal('modal-karyawan-detail');
  },

  updateKaryawanInventorySuggestion() {
    const suggestionBox = document.getElementById('karyawan-inventory-suggestion');
    const status = document.getElementById('karyawan-status-inventaris').value;
    const employeeName = document.getElementById('karyawan-nama').value.trim();
    suggestionBox.hidden = true;
    delete suggestionBox.dataset.suggestion;
    if (status !== 'Ada' || !employeeName) return;

    const normalizedName = employeeName.toLowerCase();
    const devices = State.hardware.filter(item =>
      String(item.pemegang || '').trim().toLowerCase() === normalizedName
    );
    if (devices.length === 0) return;

    const details = devices.map(item =>
      `${item.jenis || 'Perangkat'} ${item.merek || ''} (${item.kode || 'tanpa kode'})`.trim()
    );
    const suggestion = `Memegang ${devices.length} unit: ${details.join('; ')}.`;
    suggestionBox.dataset.suggestion = suggestion;
    document.getElementById('karyawan-inventory-suggestion-text').textContent =
      `Saran berdasarkan data Hardware: ${suggestion}`;
    suggestionBox.hidden = false;
  },

  async deleteKaryawan(id) {
    if (!this.requireOperationalDelete()) return;
    const karyawan = State.karyawan.find(item => item.id === id);
    if (!karyawan) {
      this.showToast('Data karyawan tidak ditemukan. Muat ulang daftar sebelum mencoba lagi.', 'warning');
      return;
    }
    
    // Validasi RBAC sama dengan kondisi tombol pada setiap baris.
    if (!this.canDeleteKaryawanItem(karyawan)) {
      this.showToast('Anda tidak memiliki akses untuk menghapus karyawan di unit lain.', 'error');
      return;
    }
    
    // Validasi: Cek apakah karyawan masih memiliki aset di Data Inventaris
    const employeeName = String(karyawan.nama || '').trim().toLowerCase();
    const stillHasAssets = employeeName && Raw.hardware.some(h =>
      this.getHardwareAllocationType(h) === 'individu' &&
      String(h.pemegang || '').trim().toLowerCase() === employeeName
    );
    
    if (stillHasAssets) {
      this.showToast(
        `Tidak dapat menghapus karyawan "${karyawan.nama}" karena masih terikat sebagai pemegang aset.\n` +
        `Silakan pindahkan/dialihkan aset ke karyawan lain terlebih dahulu.`,
        'warning'
      );
      return;
    }
    
    if (confirm(`Yakin ingin menghapus data karyawan "${karyawan.nama}"?\n\nJabatan: ${karyawan.jabatan || '-'}\nLokasi: ${this.normalizeLocationName(karyawan.lokasi) || '-'}\n\nAset karyawan akan terlihat sebagai "belum dipetakan".`)) {
      try {
        await deleteDoc(doc(db, 'karyawan', id));
        await this.logActivity('Hapus', 'karyawan', `${karyawan.nama} (${karyawan.nik || '-'})`);
        this.showToast('Data karyawan berhasil dihapus.');
      } catch (err) {
        this.showToast('Gagal menghapus karyawan: ' + getUserFacingError(err), 'error');
      }
    }
  },

  // --- CRUD: MASTER JABATAN (KHUSUS IT) ---
  getJabatanLevelBadge(level) {
    if (level === 'it') return '<span class="badge badge-danger">Khusus IT</span>';
    if (level === 'edit') return '<span class="badge badge-success">Level Edit</span>';
    return '<span class="badge badge-info">Lihat Saja</span>';
  },

  countKaryawanByJabatan(namaJabatan) {
    const target = String(namaJabatan || '').trim().toLowerCase();
    if (!target) return 0;
    return Raw.karyawan.filter(k => String(k.jabatan || '').trim().toLowerCase() === target).length;
  },

  populateKaryawanJabatanDropdown(selectedJabatan = '') {
    const select = document.getElementById('karyawan-jabatan');
    if (!select) return;
    const source = State.jabatan.length ? State.jabatan : DEFAULT_JABATAN;
    let options = '<option value="">Pilih jabatan...</option>';
    options += source.map(j =>
      `<option value="${this.escape(j.nama_jabatan)}">${this.escape(j.nama_jabatan)}</option>`
    ).join('');
    const selected = String(selectedJabatan || '').trim();
    if (selected && !source.some(j => String(j.nama_jabatan || '').trim().toLowerCase() === selected.toLowerCase())) {
      options += `<option value="${this.escape(selected)}">${this.escape(selected)} (data lama)</option>`;
    }
    select.innerHTML = options;
    if (selected) select.value = selected;
  },

  renderJabatanTable() {
    const tbody = document.getElementById('table-jabatan-body');
    if (!tbody) return;
    const keyword = (this.jabatanSearchQuery || this.globalKeyword || '').toLowerCase().trim();
    const levelLabels = { it: 'khusus it', edit: 'level edit', view: 'lihat saja view-only' };
    const filtered = State.jabatan.filter(item =>
      [item.kode_jabatan, item.nama_jabatan, item.level_akses, levelLabels[item.level_akses], item.keterangan]
        .some(value => String(value || '').toLowerCase().includes(keyword))
    );

    const showingEl = document.getElementById('showing-jabatan');
    if (showingEl) {
      showingEl.textContent = `Menampilkan ${filtered.length} dari ${State.jabatan.length} jabatan`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="padding: 24px; color: var(--text-muted);">Tidak ada data jabatan yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td><span class="asset-tag">${this.escape(item.kode_jabatan || '-')}</span></td>
        <td><strong>${this.escape(item.nama_jabatan || '-')}</strong></td>
        <td>${this.getJabatanLevelBadge(item.level_akses)}</td>
        <td>${this.countKaryawanByJabatan(item.nama_jabatan)}</td>
        <td style="font-size: 0.8rem; color: var(--text-muted);">${this.escape(item.keterangan || '-')}</td>
        <td style="text-align: center;">
          <div class="action-buttons" style="justify-content: center;">
            <button type="button" class="btn-icon edit" title="Edit Jabatan" aria-label="Edit ${this.escape(item.nama_jabatan)}" data-jabatan-action="edit" data-id="${this.escape(item.id)}">${this.actionIcon('edit')}</button>
            <button type="button" class="btn-icon delete" title="Hapus Jabatan" aria-label="Hapus ${this.escape(item.nama_jabatan)}" data-jabatan-action="delete" data-id="${this.escape(item.id)}">${this.actionIcon('delete')}</button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  openJabatanModal(jabatan = null) {
    if (!this.requireIT()) return;
    document.getElementById('form-jabatan').reset();
    document.getElementById('modal-jabatan-title').textContent = jabatan ? 'Edit Master Jabatan' : 'Tambah Master Jabatan';
    document.getElementById('jabatan-id').value = jabatan ? jabatan.id : '';
    document.getElementById('jabatan-kode').value = jabatan ? jabatan.kode_jabatan || '' : '';
    document.getElementById('jabatan-nama').value = jabatan ? jabatan.nama_jabatan || '' : '';
    document.getElementById('jabatan-level').value = jabatan ? jabatan.level_akses || 'edit' : 'edit';
    document.getElementById('jabatan-keterangan').value = jabatan ? jabatan.keterangan || '' : '';
    this.openModal('modal-jabatan');
  },

  async saveJabatan(e) {
    e.preventDefault();
    if (!this.requireIT()) return;
    const id = document.getElementById('jabatan-id').value;
    const payload = {
      kode_jabatan: document.getElementById('jabatan-kode').value.trim().toUpperCase(),
      nama_jabatan: document.getElementById('jabatan-nama').value.trim(),
      level_akses: document.getElementById('jabatan-level').value,
      keterangan: document.getElementById('jabatan-keterangan').value.trim(),
      updatedAt: serverTimestamp()
    };
    if (!payload.kode_jabatan || !payload.nama_jabatan || !payload.level_akses) {
      this.showToast('Kode, nama jabatan, dan level akses wajib diisi.', 'warning');
      return;
    }

    const norm = value => String(value || '').trim().toLowerCase();
    const others = Raw.jabatan.filter(item => item.id !== id);
    if (others.some(item => norm(item.kode_jabatan) === norm(payload.kode_jabatan))) {
      this.showToast(`Kode jabatan "${payload.kode_jabatan}" sudah digunakan.`, 'warning');
      return;
    }
    if (others.some(item => norm(item.nama_jabatan) === norm(payload.nama_jabatan))) {
      this.showToast(`Nama jabatan "${payload.nama_jabatan}" sudah terdaftar.`, 'warning');
      return;
    }

    try {
      if (id) {
        const oldItem = Raw.jabatan.find(item => item.id === id);
        await updateDoc(doc(db, 'jabatan', id), payload);
        if (oldItem && norm(oldItem.nama_jabatan) !== norm(payload.nama_jabatan)) {
          const affected = Raw.karyawan.filter(k => norm(k.jabatan) === norm(oldItem.nama_jabatan));
          for (const emp of affected) {
            await updateDoc(doc(db, 'karyawan', emp.id), {
              jabatan: payload.nama_jabatan,
              updatedAt: serverTimestamp()
            });
          }
        }
      } else {
        await addDoc(collection(db, 'jabatan'), payload);
      }
      await this.logActivity(id ? 'Edit' : 'Tambah', 'jabatan', `${payload.kode_jabatan} - ${payload.nama_jabatan}`);
      this.closeModal('modal-jabatan');
      this.showToast(id ? 'Data jabatan berhasil diperbarui.' : 'Data jabatan berhasil disimpan.');
    } catch (err) {
      this.showToast('Gagal menyimpan data jabatan: ' + getUserFacingError(err), 'error');
    }
  },

  editJabatan(id) {
    const item = State.jabatan.find(j => j.id === id);
    if (item) this.openJabatanModal(item);
  },

  async deleteJabatan(id) {
    if (!this.requireIT()) return;
    const item = State.jabatan.find(j => j.id === id);
    if (!item) {
      this.showToast('Data jabatan tidak ditemukan.', 'warning');
      return;
    }
    const used = this.countKaryawanByJabatan(item.nama_jabatan);
    const warning = used > 0
      ? `\n\n${used} karyawan masih memakai jabatan ini. Nama jabatan pada data karyawan tetap tersimpan sebagai data lama.`
      : '';
    if (!confirm(`Yakin ingin menghapus jabatan "${item.nama_jabatan}"?${warning}`)) return;
    try {
      await deleteDoc(doc(db, 'jabatan', id));
      await this.logActivity('Hapus', 'jabatan', `${item.kode_jabatan || '-'} - ${item.nama_jabatan}`);
      this.showToast('Data jabatan berhasil dihapus.');
    } catch (err) {
      this.showToast('Gagal menghapus data jabatan: ' + getUserFacingError(err), 'error');
    }
  },

  // --- CRUD: MASTER KEBUN ---
  getKebunCategoryBadge(kategori) {
    let style = 'badge-info';
    if (kategori === 'Kebun') style = 'badge-success';
    if (kategori === 'PKS') style = 'badge-warning';
    return `<span class="badge ${style}">${this.escape(kategori || '-')}</span>`;
  },

  normalizeLocationName(locationName) {
    const location = String(locationName || '').trim().replace(/\s+/g, ' ');
    if (!location) return '';
    const key = location.toLowerCase();
    if (LOCATION_ALIASES.has(key)) return LOCATION_ALIASES.get(key);
    if (/^distrik(?:\s+(?:[ivxlcdm]+|\d+))?$/i.test(location)) return 'KBL';
    if (BUILT_IN_LOCATION_NAMES.has(key)) return BUILT_IN_LOCATION_NAMES.get(key);

    const findDynamicLocation = locations => Array.isArray(locations)
      ? locations.find(item =>
          String(item && item.nama_kebun || '').trim().replace(/\s+/g, ' ').toLowerCase() === key
        )
      : null;
    const match = findDynamicLocation(Raw.kebun) || findDynamicLocation(State.kebun);
    return match ? String(match.nama_kebun).trim().replace(/\s+/g, ' ') : location;
  },

  getDynamicMasterKebunLocations() {
    const liveSource = Raw.kebun.length ? Raw.kebun : State.kebun;
    const source = liveSource.length ? [...liveSource] : [...DEFAULT_KEBUN];
    const locations = new Map();
    source.forEach(item => {
      const nama_kebun = this.normalizeLocationName(item && item.nama_kebun);
      if (!nama_kebun) return;
      const key = nama_kebun.toLowerCase();
      const kategori = ['CRO', 'KBL', 'HO', 'Aset'].includes(nama_kebun)
        ? 'Kantor'
        : String((item && item.kategori) || '').trim();
      if (!locations.has(key)) {
        locations.set(key, { ...item, nama_kebun, kategori });
      }
    });
    const orderByName = new Map(
      DEFAULT_KEBUN.map((item, idx) => [this.normalizeLocationName(item.nama_kebun).toLowerCase(), idx])
    );
    return [...locations.values()].sort((a, b) => {
      const ia = orderByName.has(a.nama_kebun.toLowerCase()) ? orderByName.get(a.nama_kebun.toLowerCase()) : 9999;
      const ib = orderByName.has(b.nama_kebun.toLowerCase()) ? orderByName.get(b.nama_kebun.toLowerCase()) : 9999;
      if (ia !== ib) return ia - ib;
      return a.nama_kebun.localeCompare(b.nama_kebun, 'id', { numeric: true });
    });
  },

  getSelectableLocations() {
    const liveSource = State.assignedKebun
      ? State.kebun
      : (Raw.kebun.length ? Raw.kebun : State.kebun);
    const source = liveSource.length ? [...liveSource] : [...DEFAULT_KEBUN];
    const locations = new Map();
    source.forEach(item => {
      const nama_kebun = this.normalizeLocationName(item.nama_kebun);
      if (!nama_kebun) return;
      const key = nama_kebun.toLowerCase();
      const kategori = ['CRO', 'KBL', 'HO', 'Aset'].includes(nama_kebun)
        ? 'Kantor'
        : (item.kategori || '');
      if (!locations.has(key)) locations.set(key, { ...item, nama_kebun, kategori });
    });
    // Urutan referensi hanya untuk menyusun posisi tombol/opsi yang ada di Master Kebun
    const orderByName = new Map(
      DEFAULT_KEBUN.map((item, idx) => [this.normalizeLocationName(item.nama_kebun).toLowerCase(), idx])
    );
    const orderByCode = new Map(
      DEFAULT_KEBUN.map((item, idx) => [String(item.kode_kebun || '').trim().toLowerCase(), idx])
    );
    const getOrder = item => {
      const nameKey = item.nama_kebun.toLowerCase();
      if (orderByName.has(nameKey)) return orderByName.get(nameKey);
      const codeKey = String(item.kode_kebun || '').trim().toLowerCase();
      if (codeKey && orderByCode.has(codeKey)) return orderByCode.get(codeKey);
      return 9999;
    };
    return [...locations.values()].sort((a, b) => {
      const ia = getOrder(a);
      const ib = getOrder(b);
      if (ia !== ib) return ia - ib;
      return a.nama_kebun.localeCompare(b.nama_kebun, 'id', { numeric: true });
    });
  },

  countKaryawanAtLocation(namaKebun) {
    const target = this.normalizeLocationName(namaKebun).toLowerCase();
    if (!target) return 0;
    return State.karyawan.filter(k => this.normalizeLocationName(k.lokasi).toLowerCase() === target).length;
  },

  getLocationCategoryGroup(item) {
    const nama = this.normalizeLocationName(item && item.nama_kebun);
    const rawKat = String((item && item.kategori) || '').trim();
    const kat = rawKat.toLowerCase();
    if (['KBL', 'HO', 'CRO', 'Aset'].includes(nama) || kat === 'kantor') return 'Kantor';
    if (kat === 'kebun') return 'Kebun';
    if (kat === 'pks') return 'PKS';
    if (kat === 'fasilitas') return 'Fasilitas';
    return rawKat || 'Lokasi lainnya';
  },

  groupLocationsByCategory(locations) {
    const baseOrder = ['Kantor', 'Kebun', 'PKS', 'Fasilitas'];
    const dynamicGroups = [];
    locations.forEach(item => {
      const g = this.getLocationCategoryGroup(item);
      if (!baseOrder.includes(g) && !dynamicGroups.includes(g)) {
        dynamicGroups.push(g);
      }
    });
    const groupOrder = [...baseOrder, ...dynamicGroups];
    return groupOrder.map(group => ({
      group,
      items: locations.filter(item => this.getLocationCategoryGroup(item) === group)
    })).filter(entry => entry.items.length > 0);
  },

  buildGroupedLocationOptionsHtml(locations, defaultOptionHtml, selectedLokasi = '', appendMissingLabel = true) {
    let options = defaultOptionHtml;
    const groups = this.groupLocationsByCategory(locations);
    options += groups.map(({ group, items }) => `
      <optgroup label="${this.escape(group)}">
        ${items.map(k => `<option value="${this.escape(k.nama_kebun)}">${this.escape(k.nama_kebun)}</option>`).join('')}
      </optgroup>
    `).join('');
    const selected = String(selectedLokasi || '').trim();
    const normalizedSelected = this.normalizeLocationName(selected);
    if (appendMissingLabel && normalizedSelected && normalizedSelected !== 'all' &&
        !locations.some(k => k.nama_kebun.toLowerCase() === normalizedSelected.toLowerCase())) {
      options += `<option value="${this.escape(normalizedSelected)}">${this.escape(normalizedSelected)} (belum ada di Master Kebun)</option>`;
    }
    return options;
  },

  populateKaryawanLokasiDropdown(selectedLokasi = '') {
    const select = document.getElementById('karyawan-lokasi');
    if (!select) return;
    const locations = this.getUnitScopedFormLocations();
    const normalizedSelected = this.normalizeLocationName(String(selectedLokasi || '').trim());
    select.required = this.isUnitEditor();
    select.innerHTML = this.buildGroupedLocationOptionsHtml(
      locations,
      '<option value="">Pilih lokasi kerja...</option>',
      normalizedSelected,
      !this.isUnitEditor()
    );
    if (normalizedSelected && (!this.isUnitEditor() || locations.some(l => l.nama_kebun.toLowerCase() === normalizedSelected.toLowerCase()))) {
      select.value = normalizedSelected;
    }
  },

  renderKebunTable() {
    const tbody = document.getElementById('table-kebun-body');
    if (!tbody) return;
    this.populateKebunUserSelect();
    const keyword = this.globalKeyword.toLowerCase().trim();
    const filtered = State.kebun.filter(item =>
      [item.kode_kebun, this.normalizeLocationName(item.nama_kebun), item.kategori]
        .some(value => String(value || '').toLowerCase().includes(keyword))
    );

    document.getElementById('showing-kebun').textContent =
      `Menampilkan ${filtered.length} dari ${State.kebun.length} kebun / lokasi`;

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding: 24px; color: var(--text-muted);">Tidak ada data kebun / lokasi yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((item, index) => {
      const locationName = this.normalizeLocationName(item.nama_kebun);
      return `
      <tr class="kebun-clickable-row" data-kebun-nama="${this.escape(locationName || '')}">
        <td>${index + 1}</td>
        <td><span class="asset-tag">${this.escape(item.kode_kebun || '-')}</span></td>
        <td>
          <button type="button" class="kebun-name-link" data-kebun-action="open-inventaris"
            data-kebun-nama="${this.escape(locationName || '')}"
            title="Lihat Data Inventaris di ${this.escape(locationName || '')}">
            ${this.escape(locationName || '-')}
          </button>
        </td>
        <td>${this.getKebunCategoryBadge(item.kategori)}</td>
        <td>${this.countKaryawanAtLocation(item.nama_kebun)}</td>
        <td style="text-align: center;">
          <div class="action-buttons" style="justify-content: center;">
            <button type="button" class="btn-icon edit" title="Edit Kebun" aria-label="Edit ${this.escape(locationName)}" data-kebun-action="edit" data-id="${this.escape(item.id)}">${this.actionIcon('edit')}</button>
            <button type="button" class="btn-icon delete" title="Hapus Kebun" aria-label="Hapus ${this.escape(locationName)}" data-kebun-action="delete" data-id="${this.escape(item.id)}">${this.actionIcon('delete')}</button>
          </div>
        </td>
      </tr>
    `;
    }).join('');
  },

  openKebunModal(kebun = null) {
    if (!this.requireManager()) return;
    document.getElementById('form-kebun').reset();
    document.getElementById('modal-kebun-title').textContent = kebun ? 'Edit Kebun / Lokasi' : 'Tambah Kebun / Lokasi';
    document.getElementById('kebun-id').value = kebun ? kebun.id : '';
    document.getElementById('kebun-kode').value = kebun ? kebun.kode_kebun || '' : '';
    document.getElementById('kebun-nama').value = kebun ? this.normalizeLocationName(kebun.nama_kebun) || '' : '';
    document.getElementById('kebun-kategori').value = kebun ? kebun.kategori || '' : '';
    this.openModal('modal-kebun');
  },

  async cascadeRenameUnitLocation(oldName, newName) {
    const cleanOld = this.normalizeLocationName(oldName);
    const cleanNew = this.normalizeLocationName(newName);
    const norm = value => this.normalizeLocationName(value).toLowerCase();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) {
      return { updatedDocsCount: 0, updatedUsersCount: 0 };
    }

    // 1. Update seluruh data operasional di Appwrite memakai writeBatch (aman untuk jumlah dokumen banyak)
    const operationalCollections = ['karyawan', 'hardware', 'network', 'laporan_it'].filter(col => isTableConfigured(col));
    const refsToUpdate = [];
    const seenPaths = new Set();

    for (const colName of operationalCollections) {
      const snap = await getDocs(query(collection(db, colName), where('lokasi', '==', cleanOld)));
      snap.docs.forEach(docSnap => {
        if (!seenPaths.has(docSnap.ref.path)) {
          seenPaths.add(docSnap.ref.path);
          refsToUpdate.push(docSnap.ref);
        }
      });
      // Tangkap variasi huruf besar/kecil yang mungkin sudah ada di cache Raw
      const rawItems = Array.isArray(Raw[colName]) ? Raw[colName] : [];
      rawItems.forEach(item => {
        if (item && item.id && norm(item.lokasi) === norm(cleanOld)) {
          const ref = doc(db, colName, item.id);
          if (!seenPaths.has(ref.path)) {
            seenPaths.add(ref.path);
            refsToUpdate.push(ref);
          }
        }
      });
    }

    const BATCH_LIMIT = 450;
    for (let i = 0; i < refsToUpdate.length; i += BATCH_LIMIT) {
      const batch = writeBatch(db);
      refsToUpdate.slice(i, i + BATCH_LIMIT).forEach(ref => {
        batch.update(ref, {
          lokasi: cleanNew,
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
    }

    // 2. Sinkronkan hak akses User Kebun/Wilayah di settings/roles (khusus IT agar tidak permission-denied di role Pengelola)
    let updatedUsersCount = 0;
    if (this.isITUser()) {
      let rawMap = { ...State.kebunUsers };
      try {
        const rolesSnap = await getDoc(doc(db, 'settings', 'roles'));
        if (rolesSnap.exists() && rolesSnap.data().kebunUsers) {
          rawMap = rolesSnap.data().kebunUsers;
        }
      } catch (err) {
        console.warn('Gagal membaca settings/roles sebelum sinkronisasi rename unit:', err);
      }
      const mergedMap = this.normalizeKebunUsers(rawMap);
      const nextMap = {};
      Object.entries(mergedMap).forEach(([email, units]) => {
        const list = this.normalizeKebunList(units);
        let changed = false;
        const replaced = list.map(u => {
          if (norm(u) === norm(cleanOld)) {
            changed = true;
            return cleanNew;
          }
          return u;
        });
        if (changed) updatedUsersCount++;
        nextMap[email] = this.normalizeKebunList(replaced);
      });

      if (updatedUsersCount > 0) {
        await setDoc(doc(db, 'settings', 'roles'), { kebunUsers: nextMap }, { merge: true });
        State.kebunUsers = nextMap;
        this.renderKebunUserList();
      }
    }

    // 3. Perbarui state filter aktif di layar bila sedang memfilter unit lama
    if (State.itSelectedUnit && norm(State.itSelectedUnit) === norm(cleanOld)) {
      State.itSelectedUnit = cleanNew;
      this.updateHeaderUnitIndicator(true);
    }
    if (State.selectedUserUnit && norm(State.selectedUserUnit) === norm(cleanOld)) {
      State.selectedUserUnit = cleanNew;
      this.updateHeaderUnitIndicator(false);
    }
    if (this.inventoryLocationFilter !== 'all' && norm(this.inventoryLocationFilter) === norm(cleanOld)) {
      this.inventoryLocationFilter = cleanNew;
    }
    if (this.hardwareLocationFilter !== 'all' && norm(this.hardwareLocationFilter) === norm(cleanOld)) {
      this.hardwareLocationFilter = cleanNew;
    }
    if (this.auditLocationFilter !== 'all' && norm(this.auditLocationFilter) === norm(cleanOld)) {
      this.auditLocationFilter = cleanNew;
    }

    // Pastikan cache lokal ikut mencerminkan perubahan sebelum snapshot selesai
    Raw.kebun = Raw.kebun.map(k => (norm(k.nama_kebun) === norm(cleanOld) ? { ...k, nama_kebun: cleanNew } : k));
    this.applyDataScope();
    this.populateKebunUserSelect();
    this.renderAll();

    return {
      updatedDocsCount: refsToUpdate.length,
      updatedUsersCount
    };
  },

  async saveKebun(e) {
    e.preventDefault();
    if (!this.requireManager()) return;
    const id = document.getElementById('kebun-id').value;
    const payload = {
      kode_kebun: document.getElementById('kebun-kode').value.trim().toUpperCase(),
      nama_kebun: document.getElementById('kebun-nama').value.trim(),
      kategori: document.getElementById('kebun-kategori').value,
      updatedAt: serverTimestamp()
    };
    if (!payload.kode_kebun || !payload.nama_kebun || !payload.kategori) {
      this.showToast('Kode, nama, dan kategori wajib diisi.', 'warning');
      return;
    }

    const norm = value => String(value || '').trim().toLowerCase();
    const others = State.kebun.filter(item => item.id !== id);
    if (others.some(item => norm(item.kode_kebun) === norm(payload.kode_kebun))) {
      this.showToast(`Kode "${payload.kode_kebun}" sudah digunakan. Gunakan kode yang berbeda.`, 'warning');
      return;
    }
    if (others.some(item => norm(item.nama_kebun) === norm(payload.nama_kebun))) {
      this.showToast(`Nama "${payload.nama_kebun}" sudah terdaftar di Master Kebun.`, 'warning');
      return;
    }

    try {
      let cascadeSummary = null;
      if (id) {
        const oldItem = State.kebun.find(item => item.id === id);
        await updateDoc(doc(db, 'kebun', id), payload);
        if (oldItem && String(oldItem.nama_kebun || '').trim() !== payload.nama_kebun) {
          cascadeSummary = await this.cascadeRenameUnitLocation(oldItem.nama_kebun, payload.nama_kebun);
        }
      } else {
        await addDoc(collection(db, 'kebun'), payload);
      }
      await this.syncKebunCollection();
      await this.logActivity(id ? 'Edit' : 'Tambah', 'kebun', `${payload.kode_kebun} - ${payload.nama_kebun}`);
      this.closeModal('modal-kebun');
      if (cascadeSummary) {
        const parts = [`Nama unit diubah ke "${payload.nama_kebun}"`];
        if (cascadeSummary.updatedDocsCount > 0) {
          parts.push(`${cascadeSummary.updatedDocsCount} data operasional disinkronkan`);
        }
        if (cascadeSummary.updatedUsersCount > 0) {
          parts.push(`${cascadeSummary.updatedUsersCount} hak akses user diperbarui`);
        }
        this.showToast(`${parts.join(', ')}.`);
      } else {
        this.showToast(id ? 'Data kebun berhasil diperbarui.' : 'Data kebun berhasil disimpan.');
      }
    } catch (err) {
      this.showToast('Gagal menyimpan data kebun: ' + getUserFacingError(err), 'error');
    }
  },

  editKebun(id) {
    const item = State.kebun.find(kebun => kebun.id === id);
    if (item) this.openKebunModal(item);
  },

  openInventarisForKebun(namaKebun) {
    if (!namaKebun || State.assignedKebun) return;
    this.inventoryLocationFilter = this.normalizeLocationName(namaKebun);
    this.inventoryLocationListOpen = false;
    this.inventoryAllocationListOpen = false;
    this.navigateTo('inventaris');
  },

  async deleteKebun(id) {
    if (!this.requireManager()) return;
    const item = State.kebun.find(kebun => kebun.id === id);
    if (!item) {
      this.showToast('Data kebun tidak ditemukan.', 'warning');
      return;
    }
    const used = this.countKaryawanAtLocation(item.nama_kebun);
    const warning = used > 0
      ? `\n\n${used} karyawan masih memakai lokasi ini. Nama lokasi pada data karyawan tetap tersimpan, tetapi tidak lagi muncul di pilihan.`
      : '';
    if (!confirm(`Yakin ingin menghapus kebun / lokasi "${item.nama_kebun}"?${warning}`)) return;
    try {
      await deleteDoc(doc(db, 'kebun', id));
      await this.syncKebunCollection();
      await this.logActivity('Hapus', 'kebun', `${item.kode_kebun || '-'} - ${item.nama_kebun}`);
      this.showToast('Data kebun berhasil dihapus.');
    } catch (err) {
      this.showToast('Gagal menghapus data kebun: ' + getUserFacingError(err), 'error');
    }
  },

  // --- CRUD: END-USER HARDWARE ---
  populatePemegangDropdown(selectedPemegang = '') {
    const select = document.getElementById('hardware-pemegang');
    let options = '<option value="">Pilih Karyawan / Pemegang...</option>';
    options += '<optgroup label="Karyawan Terdaftar">';
    options += State.karyawan.map(k => {
      const isSelected = k.nama === selectedPemegang ? 'selected' : '';
      return `<option value="${this.escape(k.nama)}" ${isSelected}>${this.escape(k.nama)} (${this.escape(this.getKaryawanDepartemen(k))})</option>`;
    }).join('');
    options += '</optgroup>';

    if (selectedPemegang && !State.karyawan.some(k => k.nama === selectedPemegang)) {
      options += `<option value="${this.escape(selectedPemegang)}" selected>${this.escape(selectedPemegang)} (data lama)</option>`;
    }

    select.innerHTML = options;
  },

  populateJabatanDropdown(selectedJabatan = '') {
    const select = document.getElementById('hardware-jabatan');
    if (!select) return;

    let options = '<option value="">Pilih Jabatan...</option>';
    options += State.jabatan.map(j => {
      const isSelected = j.nama_jabatan === selectedJabatan ? 'selected' : '';
      return `<option value="${this.escape(j.nama_jabatan)}" ${isSelected}>${this.escape(j.nama_jabatan)}</option>`;
    }).join('');
    if (selectedJabatan && !State.jabatan.some(j => j.nama_jabatan === selectedJabatan)) {
      options += `<option value="${this.escape(selectedJabatan)}" selected>${this.escape(selectedJabatan)} (data lama)</option>`;
    }

    select.innerHTML = options;
  },

  populateHardwareLokasiDropdown(selectedLokasi = '') {
    const select = document.getElementById('hardware-lokasi');
    if (!select) return;
    const locations = this.getUnitScopedFormLocations();
    const normalizedSelected = this.normalizeLocationName(String(selectedLokasi || '').trim());
    select.innerHTML = this.buildGroupedLocationOptionsHtml(
      locations,
      '<option value="">Pilih Lokasi / Kebun...</option>',
      normalizedSelected,
      !this.isUnitEditor()
    );
    if (normalizedSelected && (!this.isUnitEditor() || locations.some(l => l.nama_kebun.toLowerCase() === normalizedSelected.toLowerCase()))) {
      select.value = normalizedSelected;
    }
  },

  populateNetworkLokasiDropdown(selectedLokasi = '') {
    const select = document.getElementById('network-lokasi');
    if (!select) return;
    const locations = this.getUnitScopedFormLocations();
    const normalizedSelected = this.normalizeLocationName(String(selectedLokasi || '').trim());
    select.innerHTML = this.buildGroupedLocationOptionsHtml(
      locations,
      '<option value="">Pilih Lokasi / Kebun...</option>',
      normalizedSelected,
      !this.isUnitEditor()
    );
    if (normalizedSelected && (!this.isUnitEditor() || locations.some(l => l.nama_kebun.toLowerCase() === normalizedSelected.toLowerCase()))) {
      select.value = normalizedSelected;
    }
  },

  getHardwareAllocationType(item) {
    if (!item) return 'individu';
    if (item.tipe_alokasi === 'kantor' || item.tipe_alokasi === 'individu' || item.tipe_alokasi === 'jabatan') {
      return item.tipe_alokasi;
    }
    const holder = String(item.pemegang || '').trim().toLowerCase();
    // Data gabungan lama tetap mengikuti pemegang agar relasi karyawan terjaga.
    if (item.tipe_alokasi === 'jabatan_orang' && (!holder || holder === 'kantor' || holder.startsWith('shared')) && item.jabatan_pemegang) {
      return 'jabatan';
    }
    if (!holder || holder === 'kantor' || holder.startsWith('shared')) {
      return 'kantor';
    }
    return 'individu';
  },

  getHardwareLocation(item) {
    if (!item) return '';
    if (this.getHardwareAllocationType(item) === 'kantor') {
      return this.normalizeLocationName(item.lokasi);
    }
    const employee = this.findHardwareEmployee(item);
    return this.normalizeLocationName((employee && employee.lokasi) || item.lokasi);
  },

  updateHardwareAllocationUI(tipe) {
    const isJabatanOnly = tipe === 'jabatan';
    const hasPemegang = tipe === 'individu';
    
    const pemegangGroup = document.getElementById('hardware-pemegang-group');
    const pemegangSelect = document.getElementById('hardware-pemegang');
    const jabatanGroup = document.getElementById('hardware-jabatan-group');
    const jabatanSelect = document.getElementById('hardware-jabatan');
    const lokasiGroup = document.getElementById('hardware-lokasi-group');
    const lokasiSelect = document.getElementById('hardware-lokasi');

    // Tampilkan/sembunyikan field jabatan
    if (jabatanGroup) jabatanGroup.hidden = !isJabatanOnly;
    if (jabatanSelect) {
      jabatanSelect.disabled = !isJabatanOnly;
      jabatanSelect.required = isJabatanOnly;
    }

    // Tampilkan/sembunyikan field pemegang (karyawan)
    if (pemegangGroup) pemegangGroup.hidden = !hasPemegang;
    if (pemegangSelect) {
      pemegangSelect.disabled = !hasPemegang;
      pemegangSelect.required = hasPemegang;
    }

    // Lokasi selalu ditampilkan
    if (lokasiGroup) lokasiGroup.hidden = false;
    if (lokasiSelect) {
      lokasiSelect.disabled = false;
      lokasiSelect.required = true;
    }
  },

  getItSupportAreaById(value) {
    const key = String(value || '').trim().toLowerCase();
    if (!key.startsWith('area:')) return null;
    return IT_SUPPORT_AREAS.find(area => area.id.toLowerCase() === key) || null;
  },

  matchesLocationFilter(locationValue, filterValue) {
    const filterKey = String(filterValue || '').trim();
    if (!filterKey || filterKey.toLowerCase() === 'all') return true;
    const target = this.normalizeLocationName(locationValue).toLowerCase();
    if (!target) return false;
    const area = this.getItSupportAreaById(filterKey);
    if (area) {
      return area.units.some(u => this.normalizeLocationName(u).toLowerCase() === target);
    }
    return target === this.normalizeLocationName(filterKey).toLowerCase();
  },

  getLocationFilterDisplayLabel(filterValue) {
    const area = this.getItSupportAreaById(filterValue);
    return area ? area.shortLabel : filterValue;
  },

  populateHardwareLocationFilter() {
    const select = document.getElementById('hardware-location-filter');
    if (!select) return;

    const allKnown = this.getSelectableLocations();
    const findLocationObj = name => {
      const cleaned = this.normalizeLocationName(name);
      return allKnown.find(l => l.nama_kebun.toLowerCase() === cleaned.toLowerCase()) || { nama_kebun: cleaned, kategori: '' };
    };

    const canShowAreaGroups = State.assignedKebuns.length === 0 && !(this.isITUser() && State.itSelectedUnit);
    let rawLocations = [];
    if (State.assignedKebuns.length > 0) {
      const scopeNames = State.selectedUserUnit ? [State.selectedUserUnit] : State.assignedKebuns;
      rawLocations = scopeNames.map(findLocationObj);
    } else if (this.isITUser() && State.itSelectedUnit) {
      rawLocations = [findLocationObj(State.itSelectedUnit)];
    } else {
      rawLocations = allKnown;
    }

    const seen = new Set();
    const uniqueLocations = [];
    rawLocations.forEach(item => {
      const cleaned = this.normalizeLocationName(item && item.nama_kebun);
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueLocations.push({ ...item, nama_kebun: cleaned });
      }
    });

    const isSelectedArea = Boolean(canShowAreaGroups && this.getItSupportAreaById(this.hardwareLocationFilter));
    if (this.hardwareLocationFilter !== 'all' && !isSelectedArea && !seen.has(this.hardwareLocationFilter.toLowerCase())) {
      this.hardwareLocationFilter = 'all';
    }

    const areaOptgroupHtml = canShowAreaGroups
      ? `<optgroup label="AREA IT SUPPORT">${IT_SUPPORT_AREAS.map(area =>
          `<option value="${this.escape(area.id)}">${this.escape(area.label)}</option>`
        ).join('')}</optgroup>`
      : '';

    select.innerHTML = this.buildGroupedLocationOptionsHtml(
      uniqueLocations,
      `<option value="all">Semua Lokasi</option>${areaOptgroupHtml}`,
      this.hardwareLocationFilter,
      false
    );
    select.value = this.hardwareLocationFilter;
  },

  isNonComputerHardwareCategory(jenis) {
    const text = String(jenis || '').trim().toLowerCase();
    if (!text) return false;
    // Hanya kategori komputer (PC/Desktop, Laptop, Server, All-in-One) yang menampilkan Prosesor, RAM, dan Penyimpanan
    return !/(pc|desktop|laptop|server|all[\s-]?in[\s-]?one|\baio\b)/i.test(text);
  },

  updateHardwareSpecsVisibility(jenis) {
    const hideSpecs = this.isNonComputerHardwareCategory(jenis);
    ['hardware-prosesor-group', 'hardware-ram-group', 'hardware-penyimpanan-group'].forEach(groupId => {
      const el = document.getElementById(groupId);
      if (el) el.style.display = hideSpecs ? 'none' : '';
    });
  },

  getStatusBarangBadge(statusBarang) {
    const val = this.normalizeImportedStatusBarang(statusBarang);
    if (!val) return '<span style="color: var(--text-muted);">-</span>';
    const lower = val.toLowerCase();
    const cls = lower === 'apn'
      ? 'status-barang-badge--apn'
      : (lower === 'ex dpn'
          ? 'status-barang-badge--ex-dpn'
          : (lower === 'sewa' ? 'status-barang-badge--sewa' : ''));
    return `<span class="status-barang-badge ${cls}">${this.escape(val)}</span>`;
  },

  updateMacPlaceholder(jenis) {
    const macInput = document.getElementById('hardware-mac');
    if (jenis === 'Printer') {
      macInput.placeholder = 'Opsional (Kosongkan jika printer USB)';
    } else {
      macInput.placeholder = 'Contoh: AA:BB:CC:11:22:33';
    }
  },

  matchesAssetStatus(status, filter) {
    if (filter === 'all') return true;
    const normalizedStatus = (status || '').toLowerCase();
    const isActive = normalizedStatus === 'aktif' || normalizedStatus === 'online' || normalizedStatus === 'baik';
    const isService = normalizedStatus === 'perlu servis' || normalizedStatus === 'maintenance' || normalizedStatus === 'sedang diperbaiki';
    const isBroken = normalizedStatus === 'rusak' || normalizedStatus === 'offline';
    if (filter === 'Aktif') return isActive;
    if (filter === 'Perlu Servis') return isService;
    if (filter === 'Rusak') return isBroken;
    if (filter === 'critical') return isService || isBroken;
    return true;
  },

  getHardwareCategory(item) {
    const category = String(item.jenis || '').trim().toLowerCase();
    if (category === 'pc desktop') return 'PC';
    if (category === 'pc server') return 'PC Server';
    return item.jenis || '';
  },

  findHardwareEmployee(item) {
    const holder = String(item.pemegang || '').trim().toLowerCase();
    if (!holder) return null;
    return State.karyawan.find(employee =>
      String(employee.nama || '').trim().toLowerCase() === holder
    ) || null;
  },

  renderHardwareExpandedDetails(item) {
    return `
      <div class="barang-expanded-grid">
        <div class="barang-expanded-item">
          <span>Prosesor</span>
          <strong>${this.escape(item.prosesor || '-')}</strong>
        </div>
        <div class="barang-expanded-item">
          <span>RAM</span>
          <strong>${this.escape(item.ram || '-')}</strong>
        </div>
        <div class="barang-expanded-item">
          <span>Penyimpanan (HDD / SSD)</span>
          <strong>${this.escape(item.penyimpanan || '-')}</strong>
        </div>
        <div class="barang-expanded-item">
          <span>Serial Number</span>
          <strong>${this.escape(item.sn || '-')}</strong>
        </div>
        <div class="barang-expanded-item">
          <span>Pemegang</span>
          <strong>${this.escape(item.pemegang || '-')}</strong>
        </div>
        <div class="barang-expanded-item">
          <span>MAC Address</span>
          <strong>${this.escape(item.mac || '-')}</strong>
        </div>
        <div class="barang-expanded-item">
          <span>Status Barang</span>
          <div>${this.getStatusBarangBadge(item.status_barang)}</div>
        </div>
        <div class="barang-expanded-item barang-expanded-item--wide">
          <span>Keterangan Teknis</span>
          <p>${this.escape(item.keterangan_teknis || '-')}</p>
        </div>
      </div>
    `;
  },

  getFilteredHardwareItems() {
    const keyword = this.globalKeyword.toLowerCase().trim();
    return State.hardware.filter(item => {
      const matchFilter = this.hardwareFilter === 'all' ||
        this.getHardwareCategory(item).toLowerCase() === this.hardwareFilter.toLowerCase() ||
        (this.hardwareFilter === 'PC Desktop' && this.getHardwareCategory(item) === 'PC');
      const matchStatus = this.matchesAssetStatus(item.status, this.hardwareStatusFilter);
      const itemLokasi = this.normalizeLocationName(item.lokasi);
      const matchLocation = this.matchesLocationFilter(itemLokasi, this.hardwareLocationFilter);
      const matchSearch = [
        item.kode, item.jenis, item.merek, itemLokasi, item.status_barang, item.sn, item.mac, item.pemegang,
        item.prosesor, item.ram, item.penyimpanan, item.keterangan_teknis
      ].some(value => String(value || '').toLowerCase().includes(keyword));
      return matchFilter && matchStatus && matchLocation && matchSearch;
    });
  },

  renderHardwareTable() {
    this.populateHardwareLocationFilter();
    const tbody = document.getElementById('table-hardware-body');
    const filtered = this.getFilteredHardwareItems();

    document.getElementById('showing-hardware').textContent = `Menampilkan ${filtered.length} dari ${State.hardware.length} barang`;

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="text-center" style="padding: 24px; color: var(--text-muted);">Tidak ada barang yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(item => {
      const id = this.escape(item.id);
      const expanded = this.expandedHardwareIds.has(item.id);
      const detailsId = `barang-details-${id}`;
      const year = item.tahun || item.tahun_perolehan || '-';
      const lokasiDisplay = this.normalizeLocationName(item.lokasi) || '-';
      const namaBarang = [this.getHardwareCategory(item), String(item.merek || '').trim()].filter(Boolean).join(' ') || 'Barang';
      const tooltipTarget = `${item.kode || '-'} (${namaBarang})`;
      const canDeleteThis = this.canDeleteHardwareItem(item);
      const deleteBtnHtml = canDeleteThis
        ? `
              <button type="button" class="btn-icon delete" title="Hapus Barang: ${this.escape(tooltipTarget)}" aria-label="Hapus barang ${this.escape(tooltipTarget)}" data-hardware-action="delete" data-id="${id}">
                ${this.actionIcon('delete')}
              </button>`
        : '';
      return `
        <tr class="barang-summary-row${expanded ? ' is-expanded' : ''}">
          <td class="barang-expand-cell">
            <button type="button" class="barang-expand-button" data-hardware-action="toggle"
              data-id="${id}" aria-expanded="${expanded}" aria-controls="${detailsId}"
              title="${expanded ? 'Tutup' : 'Buka'} spesifikasi ${this.escape(item.kode)}"
              aria-label="${expanded ? 'Tutup' : 'Buka'} spesifikasi ${this.escape(item.kode)}">
              ${this.actionIcon('chevron')}
            </button>
          </td>
          <td><span class="asset-tag">${this.escape(item.kode || '-')}</span></td>
          <td><strong>${this.escape(this.getHardwareCategory(item) || '-')}</strong></td>
          <td class="barang-model-cell">${this.escape(item.merek || '-')}</td>
          <td>${this.escape(lokasiDisplay)}</td>
          <td>${this.escape(year)}</td>
          <td>${this.getStatusBarangBadge(item.status_barang)}</td>
          <td>${this.getStatusBadge(item.status)}</td>
          <td class="barang-actions-cell">
            <div class="barang-actions">
              <button type="button" class="btn-icon edit" title="Edit Barang: ${this.escape(tooltipTarget)}" aria-label="Edit barang ${this.escape(tooltipTarget)}" data-hardware-action="edit" data-id="${id}">
                ${this.actionIcon('edit')}
              </button>${deleteBtnHtml}
              <button type="button" class="btn-icon qr" title="Lihat / Cetak QR: ${this.escape(item.kode || '-')}" aria-label="Lihat atau cetak QR ${this.escape(item.kode)}" data-hardware-action="qr" data-id="${id}">
                ${this.actionIcon('qr')}
              </button>
            </div>
          </td>
        </tr>
        <tr class="barang-detail-row${expanded ? ' is-expanded' : ''}">
          <td colspan="9">
            <div class="barang-detail-clip" id="${detailsId}" aria-hidden="${!expanded}">
              <div class="barang-detail-inner">${this.renderHardwareExpandedDetails(item)}</div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  openHardwareModal(hardware = null) {
    if (!this.requireOperationalMutate()) return;
    const title = document.getElementById('modal-hardware-title');
    const form = document.getElementById('form-hardware');
    form.reset();

    this.populatePemegangDropdown(hardware ? hardware.pemegang : '');
    this.populateJabatanDropdown(hardware ? (hardware.jabatan_pemegang || '') : '');
    const allocationType = hardware ? this.getHardwareAllocationType(hardware) : 'individu';
    const defaultNewLokasi = this.isUnitEditor()
      ? (State.selectedUserUnit || (State.assignedKebuns.length === 1 ? State.assignedKebuns[0] : ''))
      : (this.isITUser() && State.itSelectedUnit ? this.normalizeLocationName(State.itSelectedUnit) : '');
    const existingLokasi = hardware
      ? this.getHardwareLocation(hardware)
      : defaultNewLokasi;
    this.populateHardwareLokasiDropdown(existingLokasi);
    document.getElementById('hardware-tipe-alokasi').value = allocationType;
    this.updateHardwareAllocationUI(allocationType);

    if (hardware) {
      title.textContent = 'Edit Master Barang';
      document.getElementById('hardware-id').value = hardware.id;
      document.getElementById('hardware-kode').value = hardware.kode;
      document.getElementById('hardware-jenis').value = hardware.jenis;
      document.getElementById('hardware-merek').value = hardware.merek;
      document.getElementById('hardware-sn').value = hardware.sn;
      document.getElementById('hardware-mac').value = hardware.mac === '-' ? '' : (hardware.mac || '');
      document.getElementById('hardware-ip').value = hardware.ip === '-' ? '' : (hardware.ip || '');
      if (allocationType === 'individu') {
        document.getElementById('hardware-pemegang').value = hardware.pemegang || '';
      }
      document.getElementById('hardware-lokasi').value = existingLokasi;
      document.getElementById('hardware-status').value = hardware.status;
      document.getElementById('hardware-status-barang').value = this.normalizeImportedStatusBarang(hardware.status_barang) || '';
      document.getElementById('hardware-tahun').value = hardware.tahun || '';
      document.getElementById('hardware-prosesor').value = hardware.prosesor || '';
      document.getElementById('hardware-ram').value = hardware.ram || '';
      document.getElementById('hardware-penyimpanan').value = hardware.penyimpanan || '';
      document.getElementById('hardware-keterangan-teknis').value = hardware.keterangan_teknis || '';
      this.updateMacPlaceholder(hardware.jenis);
      this.updateHardwareSpecsVisibility(hardware.jenis);
    } else {
      title.textContent = 'Tambah Master Barang';
      document.getElementById('hardware-id').value = '';
      document.getElementById('hardware-ip').value = '';
      document.getElementById('hardware-status-barang').value = '';
      if (existingLokasi) {
        document.getElementById('hardware-lokasi').value = existingLokasi;
      }
      this.updateMacPlaceholder('');
      this.updateHardwareSpecsVisibility('');
    }
    this.openModal('modal-hardware');
  },

  async saveHardware(e) {
    e.preventDefault();
    if (!this.requireOperationalMutate()) return;
    const id = document.getElementById('hardware-id').value;
    const rawMac = document.getElementById('hardware-mac').value.trim();
    const rawIp = document.getElementById('hardware-ip').value.trim();
    const tipeAlokasi = document.getElementById('hardware-tipe-alokasi').value;
    const lokasi = this.normalizeLocationName(document.getElementById('hardware-lokasi').value);
    if (!lokasi) {
      this.showToast('Lokasi / Kebun wajib dipilih.', 'warning');
      return;
    }
    if (!this.validateUnitEditorLocation(lokasi)) return;
    if (id) {
      const existing = Raw.hardware.find(item => item.id === id);
      if (!existing) {
        this.showToast('Data barang tidak ditemukan. Muat ulang daftar sebelum mencoba lagi.', 'warning');
        return;
      }
      if (this.isUnitEditor() && !this.validateUnitEditorLocation(existing.lokasi || this.getHardwareLocation(existing))) return;
    }
    const jenis = document.getElementById('hardware-jenis').value;
    const hideSpecs = this.isNonComputerHardwareCategory(jenis);
    
    if (!['individu', 'jabatan', 'kantor'].includes(tipeAlokasi)) {
      this.showToast('Tipe alokasi tidak valid.', 'warning');
      return;
    }
    if (tipeAlokasi === 'jabatan' && !document.getElementById('hardware-jabatan').value) {
      this.showToast('Jabatan wajib dipilih untuk tipe "Per Jabatan".', 'warning');
      return;
    }

    const pemegang = tipeAlokasi === 'individu' ? document.getElementById('hardware-pemegang').value : '';
    const jabatanPemegang = tipeAlokasi === 'jabatan' ? document.getElementById('hardware-jabatan').value : '';
    
    const payload = {
      kode: document.getElementById('hardware-kode').value.trim(),
      jenis,
      merek: document.getElementById('hardware-merek').value.trim(),
      sn: document.getElementById('hardware-sn').value.trim(),
      mac: rawMac === '' ? '-' : rawMac,
      ip: rawIp,
      tipe_alokasi: tipeAlokasi,
      pemegang,
      jabatan_pemegang: jabatanPemegang,
      lokasi,
      status: document.getElementById('hardware-status').value,
      status_barang: this.normalizeImportedStatusBarang(document.getElementById('hardware-status-barang').value) || '',
      tahun: parseInt(document.getElementById('hardware-tahun').value, 10) || new Date().getFullYear(),
      prosesor: hideSpecs ? '' : document.getElementById('hardware-prosesor').value.trim(),
      ram: hideSpecs ? '' : document.getElementById('hardware-ram').value.trim(),
      penyimpanan: hideSpecs ? '' : document.getElementById('hardware-penyimpanan').value.trim(),
      keterangan_teknis: document.getElementById('hardware-keterangan-teknis').value.trim(),
      updatedAt: serverTimestamp()
    };

    try {
      const duplicate = await this.findDuplicateRecord(
        ['hardware', 'network'],
        'kode',
        payload.kode,
        id ? 'hardware' : '',
        id
      );
      if (duplicate) {
        this.showToast(`Kode aset "${payload.kode}" sudah digunakan. Gunakan kode yang berbeda.`, 'warning');
        return;
      }

      if (id) {
        await updateDoc(doc(db, 'hardware', id), payload);
      } else {
        await addDoc(collection(db, 'hardware'), payload);
      }
      await this.logActivity(id ? 'Edit' : 'Tambah', 'hardware', `${payload.kode} - ${payload.jenis}`);
      this.closeModal('modal-hardware');
      this.showToast(id ? 'Data Master Barang berhasil diperbarui.' : 'Data Master Barang berhasil disimpan.');
    } catch (err) {
      this.showToast('Gagal menyimpan Master Barang: ' + getUserFacingError(err), 'error');
    }
  },

  editHardware(id) {
    const item = State.hardware.find(h => h.id === id);
    if (item) this.openHardwareModal(item);
  },

  async deleteHardware(id, fallbackKode = '') {
    if (!this.canManageData() && !this.isUnitEditor()) {
      alert('Aksi hapus barang hanya tersedia untuk akun IT, Pengelola, atau Editor Unit.');
      return;
    }
    const item = State.hardware.find(h => h.id === id) || Raw.hardware.find(h => h.id === id);
    if (!item) {
      this.showToast('Data barang tidak ditemukan. Muat ulang daftar sebelum mencoba lagi.', 'warning');
      return;
    }
    const itemLokasi = this.normalizeLocationName(this.getHardwareLocation(item) || item.lokasi);
    if (this.isUnitEditor()) {
      if (!itemLokasi || !this.validateUnitEditorLocation(itemLokasi)) {
        return;
      }
    }
    const kodeAset = String(item.kode || fallbackKode || '-').trim() || '-';
    const namaBarang = [this.getHardwareCategory(item), String(item.merek || '').trim()].filter(Boolean).join(' ') || 'Tanpa Nama';
    const confirmMsg = `Yakin ingin menghapus data barang berikut?\n\nKode Aset: ${kodeAset}\nNama Barang: ${namaBarang}${itemLokasi ? `\nLokasi: ${itemLokasi}` : ''}`;
    if (confirm(confirmMsg)) {
      try {
        await deleteDoc(doc(db, 'hardware', id));
        Raw.hardware = Raw.hardware.filter(h => h.id !== id);
        this.expandedHardwareIds.delete(id);
        this.applyDataScope();
        this.renderCurrentView();
        await this.logActivity(
          'Hapus',
          'hardware',
          `${kodeAset} - ${namaBarang}${itemLokasi ? ` (${itemLokasi})` : ''}`
        );
        this.showToast(`Barang ${kodeAset} (${namaBarang}) berhasil dihapus.`);
      } catch (err) {
        this.showToast('Gagal menghapus barang: ' + getUserFacingError(err), 'error');
      }
    }
  },

  renderInventoryLocationTabs() {
    const container = document.getElementById('inventory-location-tabs');
    if (!container) return;
    if (State.assignedKebuns.length === 1) {
      container.classList.remove('is-open');
      const lockedName = this.normalizeLocationName(State.assignedKebuns[0]);
      this.inventoryLocationFilter = lockedName;
      const escapedName = this.escape(lockedName);
      container.innerHTML = `<button type="button" class="inventory-dropdown-trigger" data-location="${escapedName}" aria-pressed="true" disabled><span class="inventory-dropdown-label">${escapedName}</span></button>`;
      return;
    }
    const isMultiUnitUser = State.assignedKebuns.length > 1;
    const canShowAreaGroups = State.assignedKebuns.length === 0 && !(this.isITUser() && State.itSelectedUnit);
    const locations = isMultiUnitUser
      ? State.assignedKebuns.map(name => {
          const found = this.getSelectableLocations().find(l => l.nama_kebun.toLowerCase() === name.toLowerCase());
          return found || { nama_kebun: name, kategori: '' };
        })
      : this.getSelectableLocations();
    const names = locations.map(item => item.nama_kebun);
    const isSelectedArea = Boolean(canShowAreaGroups && this.getItSupportAreaById(this.inventoryLocationFilter));
    if (!isSelectedArea) {
      this.inventoryLocationFilter = this.normalizeLocationName(this.inventoryLocationFilter);
      if (this.inventoryLocationFilter !== 'all' && !names.includes(this.inventoryLocationFilter)) {
        this.inventoryLocationFilter = 'all';
      }
    }
    const groups = this.groupLocationsByCategory(locations);
    const isExpanded = this.inventoryLocationListOpen;
    container.classList.toggle('is-open', isExpanded);
    const allLabel = isMultiUnitUser ? 'Semua Unit Saya' : 'All Unit';
    const activeLabel = this.inventoryLocationFilter === 'all'
      ? allLabel
      : this.getLocationFilterDisplayLabel(this.inventoryLocationFilter);
    const chevronSvg = '<svg class="inventory-dropdown-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"></path></svg>';
    const areaGroupHtml = canShowAreaGroups
      ? `
          <div class="inventory-unit-group">
            <span class="inventory-unit-group-label">AREA IT SUPPORT</span>
            <div class="inventory-unit-group-options">
              ${IT_SUPPORT_AREAS.map(area => {
                const active = this.inventoryLocationFilter.toLowerCase() === area.id.toLowerCase();
                return `<button type="button" class="inventory-dropdown-item${active ? ' active' : ''}"
                  data-location="${this.escape(area.id)}" aria-pressed="${active}">${this.escape(area.label)}</button>`;
              }).join('')}
            </div>
          </div>
        `
      : '';
    container.innerHTML = `
      <button type="button" class="inventory-dropdown-trigger" data-location-toggle aria-expanded="${isExpanded}" aria-controls="inventory-unit-options">
        <span class="inventory-dropdown-label">${this.escape(activeLabel)}</span>
        ${chevronSvg}
      </button>
      <div class="inventory-dropdown-menu" id="inventory-unit-options"${isExpanded ? '' : ' hidden'}>
        <button type="button" class="inventory-dropdown-item${this.inventoryLocationFilter === 'all' ? ' active' : ''}"
          data-location="all" aria-pressed="${this.inventoryLocationFilter === 'all'}">${allLabel}</button>
        ${areaGroupHtml}
        ${groups.map(({ group, items }) => `
          <div class="inventory-unit-group">
            <span class="inventory-unit-group-label">${this.escape(group)}</span>
            <div class="inventory-unit-group-options">
              ${items.map(item => {
                const active = this.inventoryLocationFilter === item.nama_kebun;
                return `<button type="button" class="inventory-dropdown-item${active ? ' active' : ''}"
                  data-location="${this.escape(item.nama_kebun)}" aria-pressed="${active}">${this.escape(item.nama_kebun)}</button>`;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderInventoryAllocationTabs() {
    const container = document.getElementById('inventory-allocation-tabs');
    if (!container) return;
    const options = [
      { value: 'all', label: 'Semua Data' },
      { value: 'individu', label: 'Berdasarkan PIC' },
      { value: 'kantor', label: 'INV Kantor' }
    ];
    const current = options.find(opt => opt.value === this.inventoryAllocationFilter) || options[0];
    const isExpanded = this.inventoryAllocationListOpen;
    container.classList.toggle('is-open', isExpanded);
    const chevronSvg = '<svg class="inventory-dropdown-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"></path></svg>';
    container.innerHTML = `
      <button type="button" class="inventory-dropdown-trigger" data-allocation-toggle aria-expanded="${isExpanded}" aria-controls="inventory-allocation-options">
        <span class="inventory-dropdown-label">${this.escape(current.label)}</span>
        ${chevronSvg}
      </button>
      <div class="inventory-dropdown-menu" id="inventory-allocation-options"${isExpanded ? '' : ' hidden'}>
        ${options.map(opt => {
          const active = opt.value === current.value;
          return `<button type="button" class="inventory-dropdown-item${active ? ' active' : ''}"
            data-allocation="${opt.value}" aria-pressed="${active}">${this.escape(opt.label)}</button>`;
        }).join('')}
      </div>
    `;
  },

  updateInventorySearchClearButton() {
    const clearBtn = document.getElementById('btn-clear-inventory-search');
    if (clearBtn) {
      clearBtn.hidden = !String(this.inventorySearchQuery || '').trim();
    }
  },

  buildInventoryEmptyStateHtml(colspan, subject = 'data inventaris') {
    const keyword = this.inventorySearchQuery.trim();
    const unitLabel = State.assignedKebun
      ? this.normalizeLocationName(State.assignedKebun)
      : (this.inventoryLocationFilter !== 'all' ? this.getLocationFilterDisplayLabel(this.inventoryLocationFilter) : '');
    const catLabel = this.inventoryCategoryFilter !== 'all' ? this.inventoryCategoryFilter : '';
    const allocLabels = { individu: 'Berdasarkan PIC', kantor: 'INV Kantor' };
    const allocLabel = allocLabels[this.inventoryAllocationFilter] || '';

    const parts = [];
    if (keyword) parts.push(`pencarian "${this.escape(keyword)}"`);
    if (unitLabel) parts.push(`di unit ${this.escape(unitLabel)}`);
    if (catLabel) parts.push(`kategori ${this.escape(catLabel)}`);
    if (allocLabel) parts.push(`filter ${this.escape(allocLabel)}`);

    const message = parts.length
      ? `Tidak ada ${subject} yang cocok (${parts.join(' · ')}).`
      : `Belum ada ${subject} yang tercatat.`;
    return `<tr><td colspan="${colspan}" class="text-center inventory-table-empty"><div class="inventory-empty-state"><p>${message}</p></div></td></tr>`;
  },

  renderDataInventarisTable() {
    this.updateInventorySearchClearButton();
    this.renderInventoryLocationTabs();
    this.renderInventoryAllocationTabs();
    const assetWrapper = document.getElementById('inventory-asset-table-wrapper');
    const peopleWrapper = document.getElementById('inventory-people-wrapper');
    const keyword = this.inventorySearchQuery.trim().toLowerCase();
    const category = this.inventoryCategoryFilter;
    const locationFilter = State.assignedKebuns.length === 1
      ? this.normalizeLocationName(State.assignedKebuns[0]).toLowerCase()
      : this.normalizeLocationName(this.inventoryLocationFilter || 'all').toLowerCase();
    const allocationFilter = this.inventoryAllocationFilter || 'all';

    if (allocationFilter === 'individu') {
      if (assetWrapper) assetWrapper.hidden = true;
      if (peopleWrapper) peopleWrapper.hidden = false;
      this.renderInventoryPeopleTable(locationFilter, category, keyword);
      return;
    }

    if (assetWrapper) assetWrapper.hidden = false;
    if (peopleWrapper) peopleWrapper.hidden = true;

    const tbody = document.getElementById('table-inventaris-body');
    const filtered = State.hardware.filter(item => {
      const employee = this.findHardwareEmployee(item);
      const itemAllocation = this.getHardwareAllocationType(item);
      const itemLocation = this.getHardwareLocation(item);
      const matchAllocation = allocationFilter === 'all' || itemAllocation === allocationFilter;
      const matchLocation = this.matchesLocationFilter(itemLocation, locationFilter);
      const matchCategory = category === 'all' || this.getHardwareCategory(item).toLowerCase() === category.toLowerCase();
      const searchable = [
        item.kode, item.jenis, item.merek, item.sn, item.status_barang, item.pemegang, itemLocation,
        item.prosesor, item.ram, item.penyimpanan, item.ip, item.keterangan_teknis,
        employee && employee.nama, employee && this.normalizeLocationName(employee.lokasi),
        employee && this.getKaryawanDepartemen(employee),
        employee && employee.jabatan, item.jabatan_pemegang
      ];
      return matchAllocation && matchLocation && matchCategory && searchable.some(value => String(value || '').toLowerCase().includes(keyword));
    });

    document.getElementById('showing-inventaris').textContent =
      `Menampilkan ${filtered.length} dari ${State.hardware.length} inventaris`;

    if (filtered.length === 0) {
      tbody.innerHTML = this.buildInventoryEmptyStateHtml(7, 'data inventaris');
      return;
    }

    tbody.innerHTML = filtered.map(item => {
      const employee = this.findHardwareEmployee(item);
      const isKantor = this.getHardwareAllocationType(item) === 'kantor';
      const itemLocation = this.getHardwareLocation(item);
      const holderHtml = isKantor
        ? `<strong>${this.escape(item.pemegang || 'Kantor')}</strong><span class="badge-office-tag">Kantor</span>`
        : `<strong>${this.escape(item.pemegang || '-')}</strong>`;
      const jabatanText = isKantor
        ? 'Fasilitas Bersama'
        : (item.jabatan_pemegang || (employee && employee.jabatan) || '-');
      const namaBarang = [this.getHardwareCategory(item), String(item.merek || '').trim()].filter(Boolean).join(' ') || 'Barang';
      const tooltipTarget = `${item.kode || '-'} (${namaBarang})`;
      const invDeleteBtnHtml = this.canDeleteHardwareItem(item)
        ? `<button type="button" class="btn-icon delete" title="Hapus Barang: ${this.escape(tooltipTarget)}"
              aria-label="Hapus barang ${this.escape(tooltipTarget)}"
              data-inventory-action="delete" data-id="${this.escape(item.id)}">
              ${this.actionIcon('delete')}
            </button>`
        : '';
      return `
        <tr>
          <td><span class="asset-tag">${this.escape(item.kode || '-')}</span></td>
          <td>${holderHtml}</td>
          <td>${this.escape(itemLocation || '-')}</td>
          <td>${this.escape(jabatanText)}</td>
          <td class="inventory-item-name">${this.escape(this.getHardwareCategory(item))} ${this.escape(item.merek || '')}${item.status_barang ? ` ${this.getStatusBarangBadge(item.status_barang)}` : ''}</td>
          <td>${this.getInventoryConditionBadge(item.status)}</td>
          <td class="inventory-actions-cell">
            <div class="inventory-actions-group">
              <button type="button" class="inventory-view-button" title="Lihat detail aset ${this.escape(item.kode || '-')}"
                aria-label="Lihat detail ${this.escape(item.kode)}"
                data-inventory-action="view" data-id="${this.escape(item.id)}">
                ${this.actionIcon('eye')}
                <span>View</span>
              </button>
              ${invDeleteBtnHtml}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  renderInventoryPeopleTable(locationFilter, category, keyword) {
    const tbody = document.getElementById('table-inventaris-people-body');
    if (!tbody) return;
    const norm = value => String(value || '').trim().toLowerCase();

    const rows = State.karyawan
      .filter(emp => this.matchesLocationFilter(emp.lokasi, locationFilter))
      .map(emp => {
        const empName = norm(emp.nama);
        const empAssets = State.hardware.filter(item => {
          if (this.getHardwareAllocationType(item) !== 'individu') return false;
          if (!empName || norm(item.pemegang) !== empName) return false;
          return category === 'all' || this.getHardwareCategory(item).toLowerCase() === category.toLowerCase();
        });
        return { emp, assets: empAssets };
      })
      .filter(({ emp, assets }) => {
        if (category !== 'all' && assets.length === 0) return false;
        if (!keyword) return true;
        const matchEmp = [emp.nama, emp.nik, emp.jabatan, this.normalizeLocationName(emp.lokasi), this.getKaryawanDepartemen(emp)]
          .some(value => norm(value).includes(keyword));
        const matchAsset = assets.some(item =>
          [item.kode, item.jenis, item.merek, item.sn, item.status_barang, item.prosesor, item.ram, item.penyimpanan, item.ip, item.keterangan_teknis]
            .some(value => norm(value).includes(keyword))
        );
        return matchEmp || matchAsset;
      });

    const totalAssets = rows.reduce((sum, entry) => sum + entry.assets.length, 0);
    const showingEl = document.getElementById('showing-inventaris-people');
    if (showingEl) {
      showingEl.textContent = `Menampilkan ${rows.length} karyawan (${totalAssets} aset individu)`;
    }

    if (rows.length === 0) {
      tbody.innerHTML = this.buildInventoryEmptyStateHtml(5, 'data karyawan');
      return;
    }

    tbody.innerHTML = rows.map(({ emp, assets }) => {
      const id = this.escape(emp.id);
      const expanded = this.expandedInventoryEmployeeIds.has(emp.id);
      const detailId = `inventory-person-detail-${id}`;
      const assetSummaryNames = [...new Set(assets.map(item => this.getHardwareCategory(item)).filter(Boolean))].join(', ');
      const summaryHtml = assets.length > 0
        ? `<div class="inventory-person-summary"><span class="badge badge-success">${assets.length} unit</span><span class="inventory-person-summary-items">${this.escape(assetSummaryNames)}</span></div>`
        : '<span class="badge-inventory-status no-inventory">Belum ada aset</span>';

      const assetsTableHtml = assets.length === 0
        ? '<p style="margin: 0; font-size: 0.82rem; color: var(--text-muted);">Belum ada perangkat IT individu yang tercatat untuk karyawan ini.</p>'
        : `
          <table class="inventory-person-assets-table">
            <thead>
              <tr>
                <th>Kode Aset</th>
                <th>Inventaris IT</th>
                <th>Tahun</th>
                <th>Kondisi</th>
                <th style="text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${assets.map(asset => {
                const assetName = [this.getHardwareCategory(asset), String(asset.merek || '').trim()].filter(Boolean).join(' ') || 'Barang';
                const assetTooltip = `${asset.kode || '-'} (${assetName})`;
                const personDeleteBtnHtml = this.canDeleteHardwareItem(asset)
                  ? `<button type="button" class="btn-icon delete" title="Hapus Barang: ${this.escape(assetTooltip)}"
                        aria-label="Hapus barang ${this.escape(assetTooltip)}"
                        data-inventory-action="delete" data-id="${this.escape(asset.id)}">
                        ${this.actionIcon('delete')}
                      </button>`
                  : '';
                return `
                <tr>
                  <td><span class="asset-tag">${this.escape(asset.kode || '-')}</span></td>
                  <td><strong>${this.escape(this.getHardwareCategory(asset))}</strong> ${this.escape(asset.merek || '')}${asset.status_barang ? ` ${this.getStatusBarangBadge(asset.status_barang)}` : ''}</td>
                  <td>${this.escape(asset.tahun || asset.tahun_perolehan || '-')}</td>
                  <td>${this.getInventoryConditionBadge(asset.status)}</td>
                  <td style="text-align: center;">
                    <div class="inventory-actions-group">
                      <button type="button" class="inventory-view-button" title="Lihat detail aset ${this.escape(asset.kode || '-')}"
                        aria-label="Lihat detail ${this.escape(asset.kode)}"
                        data-inventory-action="view" data-id="${this.escape(asset.id)}">
                        ${this.actionIcon('eye')}
                        <span>View</span>
                      </button>
                      ${personDeleteBtnHtml}
                    </div>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        `;

      return `
        <tr class="employee-summary-row${expanded ? ' is-expanded' : ''}">
          <td class="employee-expand-cell">
            <button type="button" class="employee-expand-button" data-inventory-person-toggle="${id}"
              aria-expanded="${expanded}" aria-controls="${detailId}"
              title="${expanded ? 'Tutup' : 'Lihat'} daftar aset ${this.escape(emp.nama)}"
              aria-label="${expanded ? 'Tutup' : 'Lihat'} daftar aset ${this.escape(emp.nama)}">
              ${this.actionIcon('chevron')}
            </button>
          </td>
          <td>
            <button type="button" class="inventory-person-name-btn" data-inventory-person-toggle="${id}"
              aria-expanded="${expanded}" aria-controls="${detailId}">
              ${this.escape(emp.nama || '-')}
            </button>
          </td>
          <td>${this.escape(emp.jabatan || '-')}</td>
          <td>${this.escape(this.getKaryawanDepartemen(emp) || '-')}</td>
          <td>${summaryHtml}</td>
        </tr>
        <tr class="inventory-person-detail-row${expanded ? ' is-expanded' : ''}" id="${detailId}">
          <td colspan="5">${assetsTableHtml}</td>
        </tr>
      `;
    }).join('');
  },

  openInventoryDetail(id) {
    const item = State.hardware.find(asset => asset.id === id);
    if (!item) {
      this.showToast('Barang tidak ditemukan. Muat ulang Data Inventaris sebelum mencoba lagi.', 'warning');
      return;
    }
    const detailValues = {
      'inventory-detail-code': item.kode,
      'inventory-detail-type': this.getHardwareCategory(item),
      'inventory-detail-model': item.merek,
      'inventory-detail-year': item.tahun || item.tahun_perolehan,
      'inventory-detail-processor': item.prosesor,
      'inventory-detail-ram': item.ram,
      'inventory-detail-storage': item.penyimpanan,
      'inventory-detail-ip': item.ip,
      'inventory-detail-serial': item.sn,
      'inventory-detail-notes': item.keterangan_teknis
    };
    Object.entries(detailValues).forEach(([elementId, value]) => {
      const el = document.getElementById(elementId);
      if (el) el.textContent = value || '-';
    });
    const detailCondEl = document.getElementById('inventory-detail-condition');
    if (detailCondEl) detailCondEl.innerHTML = this.getInventoryConditionBadge(item.status);
    const detailStatusBarangEl = document.getElementById('inventory-detail-status-barang');
    if (detailStatusBarangEl) {
      detailStatusBarangEl.innerHTML = this.getStatusBarangBadge(item.status_barang);
    }
    const hideSpecs = this.isNonComputerHardwareCategory(item.jenis);
    [
      'inventory-detail-processor-group',
      'inventory-detail-ram-group',
      'inventory-detail-storage-group'
    ].forEach(groupId => {
      const el = document.getElementById(groupId);
      if (el) el.style.display = hideSpecs ? 'none' : '';
    });
    const qrBtn = document.getElementById('btn-inventory-detail-qr');
    if (qrBtn) qrBtn.dataset.assetId = item.id;
    this.openModal('modal-inventaris-detail');
  },

  // --- CRUD: NETWORK & SERVER ---
  renderNetworkTable() {
    const tbody = document.getElementById('table-network-body');
    const keyword = this.globalKeyword.toLowerCase().trim();

    const filtered = State.network.filter(item => {
      const matchFilter = this.networkFilter === 'all' || (item.kategori || '').toLowerCase() === this.networkFilter.toLowerCase();
      const matchStatus = this.matchesAssetStatus(item.status, this.networkStatusFilter);
      const matchSearch = (item.kode || '').toLowerCase().includes(keyword) ||
                          (item.nama || '').toLowerCase().includes(keyword) ||
                          (item.ip || '').toLowerCase().includes(keyword) ||
                          (item.mac || '').toLowerCase().includes(keyword) ||
                          (item.lokasi || '').toLowerCase().includes(keyword);
      return matchFilter && matchStatus && matchSearch;
    });

    document.getElementById('showing-network').textContent = `Menampilkan ${filtered.length} dari ${State.network.length} perangkat jaringan`;

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="padding: 24px; color: var(--text-muted);">Tidak ada perangkat network yang cocok.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(item => `
      <tr>
        <td><span class="asset-tag">${this.escape(item.kode)}</span></td>
        <td><strong>${this.escape(item.nama)}</strong></td>
        <td><span class="badge badge-info">${this.escape(item.kategori)}</span></td>
        <td><span class="ip-address">${this.escape(item.ip || '-')}</span></td>
        <td><span class="mac-address">${this.escape(item.mac || '-')}</span></td>
        <td>${this.escape(item.lokasi)}</td>
        <td>${this.getStatusBadge(item.status)}</td>
        <td style="text-align: center;">
          <div class="action-buttons" style="justify-content: center;">
            <button type="button" class="btn-icon edit" title="Edit Perangkat" aria-label="Edit ${this.escape(item.kode)}" data-network-action="edit" data-id="${this.escape(item.id)}">${this.actionIcon('edit')}</button>
            <button type="button" class="btn-icon delete" title="Hapus Perangkat" aria-label="Hapus ${this.escape(item.kode)}" data-network-action="delete" data-id="${this.escape(item.id)}">${this.actionIcon('delete')}</button>
            <button type="button" class="btn-icon qr" title="Lihat / Cetak QR" aria-label="Lihat atau cetak QR ${this.escape(item.kode)}" data-network-action="qr" data-id="${this.escape(item.id)}">${this.actionIcon('qr')}</button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  openNetworkModal(network = null) {
    if (!this.requireOperationalMutate()) return;
    const title = document.getElementById('modal-network-title');
    const form = document.getElementById('form-network');
    form.reset();

    const defaultUnitLokasi = !network
      ? (this.isUnitEditor()
          ? (State.selectedUserUnit || (State.assignedKebuns.length === 1 ? State.assignedKebuns[0] : ''))
          : (this.isITUser() && State.itSelectedUnit ? this.normalizeLocationName(State.itSelectedUnit) : ''))
      : network.lokasi;
    this.populateNetworkLokasiDropdown(defaultUnitLokasi);

    if (network) {
      title.textContent = 'Edit Network & Server';
      document.getElementById('network-id').value = network.id;
      document.getElementById('network-kode').value = network.kode;
      document.getElementById('network-nama').value = network.nama;
      document.getElementById('network-kategori').value = network.kategori;
      document.getElementById('network-ip').value = network.ip === '-' ? '' : (network.ip || '');
      document.getElementById('network-mac').value = network.mac === '-' ? '' : (network.mac || '');
      document.getElementById('network-lokasi').value = this.normalizeLocationName(network.lokasi);
      document.getElementById('network-status').value = network.status;
    } else {
      title.textContent = 'Tambah Network & Server';
      document.getElementById('network-id').value = '';
    }
    this.openModal('modal-network');
  },

  async saveNetwork(e) {
    e.preventDefault();
    if (!this.requireOperationalMutate()) return;
    const id = document.getElementById('network-id').value;
    const rawIp = document.getElementById('network-ip').value.trim();
    const rawMac = document.getElementById('network-mac').value.trim();
    const lokasi = this.normalizeLocationName(document.getElementById('network-lokasi').value);
    if (!lokasi) {
      this.showToast('Lokasi / Kebun wajib dipilih.', 'warning');
      return;
    }
    if (!this.validateUnitEditorLocation(lokasi)) return;

    const payload = {
      kode: document.getElementById('network-kode').value.trim(),
      nama: document.getElementById('network-nama').value.trim(),
      kategori: document.getElementById('network-kategori').value,
      ip: rawIp === '' ? '-' : rawIp,
      mac: rawMac === '' ? '-' : rawMac,
      lokasi,
      status: document.getElementById('network-status').value,
      updatedAt: serverTimestamp()
    };

    try {
      const duplicate = await this.findDuplicateRecord(
        ['hardware', 'network'],
        'kode',
        payload.kode,
        id ? 'network' : '',
        id
      );
      if (duplicate) {
        this.showToast(`Kode aset "${payload.kode}" sudah digunakan. Gunakan kode yang berbeda.`, 'warning');
        return;
      }

      if (id) {
        await updateDoc(doc(db, 'network', id), payload);
      } else {
        await addDoc(collection(db, 'network'), payload);
      }
      await this.logActivity(id ? 'Edit' : 'Tambah', 'network', `${payload.kode} - ${payload.nama}`);
      this.closeModal('modal-network');
      this.showToast(id ? 'Perangkat jaringan berhasil diperbarui.' : 'Perangkat jaringan berhasil disimpan.');
    } catch (err) {
      this.showToast('Gagal menyimpan perangkat jaringan: ' + getUserFacingError(err), 'error');
    }
  },

  editNetwork(id) {
    const item = State.network.find(n => n.id === id);
    if (item) this.openNetworkModal(item);
  },

  async deleteNetwork(id, kode) {
    if (!this.requireOperationalDelete()) return;
    if (!State.network.some(item => item.id === id)) {
      this.showToast('Perangkat jaringan tidak ditemukan. Muat ulang daftar sebelum mencoba lagi.', 'warning');
      return;
    }
    if (confirm(`Yakin ingin menghapus perangkat jaringan [${kode}]?`)) {
      try {
        await deleteDoc(doc(db, 'network', id));
        await this.logActivity('Hapus', 'network', kode);
        this.showToast(`Perangkat jaringan ${kode} berhasil dihapus.`);
      } catch (err) {
        this.showToast('Gagal menghapus perangkat jaringan: ' + getUserFacingError(err), 'error');
      }
    }
  },

  resolveAssetDeepLink() {
    if (this.assetDeepLinkHandled || !State.hardwareLoaded || !State.networkLoaded) return;
    const assetCode = new URLSearchParams(window.location.search).get('aset');
    if (!assetCode) {
      this.assetDeepLinkHandled = true;
      return;
    }

    const normalizedCode = assetCode.trim().toLowerCase();
    const hardware = State.hardware.find(item =>
      String(item.kode || '').trim().toLowerCase() === normalizedCode
    );
    const network = State.network.find(item =>
      String(item.kode || '').trim().toLowerCase() === normalizedCode
    );
    const type = hardware ? 'hardware' : network ? 'network' : '';
    const item = hardware || network;
    this.assetDeepLinkHandled = true;

    if (!item) {
      alert(`Aset dengan kode "${assetCode}" tidak ditemukan.`);
      return;
    }
    this.navigateTo(type);
    this.openAssetQr(type, item.id);
  },

  initializePublicQr() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('qr') !== '1') return;

    const publicData = {
      kode: (params.get('kode') || '').trim().slice(0, 80),
      jenis: (params.get('jenis') || '').trim().slice(0, 100),
      merk: (params.get('merk') || '').trim().slice(0, 140),
      pic: (params.get('pic') || '').trim().slice(0, 120),
      status: (params.get('status') || '').trim().slice(0, 80)
    };
    // Nomor WA tujuan dikunci ke nomor resmi IT Support; parameter ?wa= sengaja diabaikan.
    State.itSupportPhone = DEFAULT_IT_SUPPORT_PHONE;
    this.publicQrData = publicData;

    document.getElementById('public-qr-code').textContent = publicData.kode || '-';
    document.getElementById('public-qr-type').textContent = publicData.jenis || '-';
    document.getElementById('public-qr-model').textContent = publicData.merk || '-';
    document.getElementById('public-qr-pic').textContent = publicData.pic || '-';
    document.getElementById('public-qr-status').innerHTML = this.getStatusBadge(
      publicData.status || 'Status tidak tersedia'
    );

    this.updatePublicQrReportLink();

    const overlay = document.getElementById('public-qr-overlay');
    overlay.hidden = false;
    document.getElementById('btn-close-public-qr').focus();
  },

  updatePublicQrReportLink() {
    const reportLink = document.getElementById('public-qr-report');
    const error = document.getElementById('public-qr-error');
    const publicData = this.publicQrData;
    if (!publicData || !publicData.kode) {
      error.textContent = 'Kode aset tidak tersedia pada tautan QR ini. Silakan hubungi Admin IT.';
      error.hidden = false;
      reportLink.removeAttribute('href');
      reportLink.setAttribute('aria-disabled', 'true');
      reportLink.tabIndex = -1;
      return;
    }

    const phone = this.normalizeItSupportPhone(State.itSupportPhone);
    const reportMessage = [
      'Halo IT Support, saya ingin melaporkan kendala aset.',
      `Kode Aset: ${publicData.kode}`,
      `Jenis Barang: ${publicData.jenis || 'Tidak tersedia'}`,
      `Merek & Tipe: ${publicData.merk || 'Tidak tersedia'}`,
      `Pemegang aset: ${publicData.pic || 'Tidak tersedia'}`
    ].join('\n');
    const whatsappUrl = new URL(`https://wa.me/${encodeURIComponent(phone)}`);
    whatsappUrl.searchParams.set('text', reportMessage);
    reportLink.href = whatsappUrl.toString();
    reportLink.removeAttribute('aria-disabled');
    reportLink.tabIndex = 0;
    error.hidden = true;
  },

  closePublicQr() {
    document.getElementById('public-qr-overlay').hidden = true;
    const loginOverlay = document.getElementById('login-overlay');
    if (window.getComputedStyle(loginOverlay).display !== 'none') {
      document.getElementById('login-email').focus();
    }
  },

  openAssetQr(type, id) {
    const item = type === 'hardware'
      ? State.hardware.find(asset => asset.id === id)
      : State.network.find(asset => asset.id === id);
    if (!item) {
      alert('Data aset tidak ditemukan. Silakan muat ulang tabel.');
      return;
    }
    if (typeof window.QRCode !== 'function') {
      console.error('Library QR Code tidak tersedia.');
      alert('QR Code tidak dapat dibuat karena library QR belum berhasil dimuat. Periksa koneksi internet lalu coba lagi.');
      return;
    }

    const labelData = {
      kode: item.kode || '-',
      nama: type === 'hardware' ? `${item.jenis || ''} ${item.merek || ''}`.trim() : item.nama || '-',
      model: type === 'hardware' ? item.merek || '-' : item.nama || '-',
      pemegang: type === 'hardware' ? item.pemegang || '-' : item.pemegang || item.lokasi || '-',
      jenis: type === 'hardware' ? item.jenis || 'Hardware' : item.kategori || 'Network',
      status: item.status || '-'
    };
    const holderLabel = type === 'hardware' ? 'Pemegang' : 'Pemegang / Lokasi';
    const qrUrl = new URL(window.location.pathname, window.location.origin);
    qrUrl.searchParams.set('qr', '1');
    qrUrl.searchParams.set('kode', labelData.kode);
    qrUrl.searchParams.set('jenis', labelData.jenis);
    qrUrl.searchParams.set('merk', labelData.model);
    qrUrl.searchParams.set('pic', labelData.pemegang);
    qrUrl.searchParams.set('status', labelData.status);

    document.getElementById('qr-asset-code').textContent = labelData.kode;
    document.getElementById('qr-asset-name').textContent = labelData.nama;
    document.getElementById('qr-asset-model').textContent = labelData.model;
    document.getElementById('qr-asset-holder-label').textContent = `${holderLabel}:`;
    document.getElementById('qr-asset-holder').textContent = labelData.pemegang;
    const qrContainer = document.getElementById('asset-qr-code');
    qrContainer.replaceChildren();
    new window.QRCode(qrContainer, {
      text: qrUrl.toString(),
      width: 150,
      height: 150,
      correctLevel: window.QRCode.CorrectLevel.M
    });
    this.openModal('modal-qr');
  },

  printQrLabel() {
    if (!document.getElementById('asset-qr-code').childElementCount) {
      alert('QR Code belum tersedia. Buka kembali label aset sebelum mencetak.');
      return;
    }
    const clearPrintMode = () => document.body.classList.remove('printing-qr');
    window.addEventListener('afterprint', clearPrintMode, { once: true });
    document.body.classList.add('printing-qr');
    window.print();
  },

  showCriticalAssets() {
    this.hardwareFilter = 'all';
    this.networkFilter = 'all';
    this.hardwareStatusFilter = 'critical';
    this.hardwareLocationFilter = 'all';
    this.networkStatusFilter = 'critical';
    document.getElementById('hardware-status-filter').value = 'critical';
    document.getElementById('network-status-filter').value = 'critical';
    const hwCatFilter = document.getElementById('hardware-category-filter');
    if (hwCatFilter) hwCatFilter.value = 'all';
    const hwLocFilter = document.getElementById('hardware-location-filter');
    if (hwLocFilter) hwLocFilter.value = 'all';
    document.querySelectorAll('#network-filter-tabs .filter-tab')
      .forEach(tab => tab.classList.toggle('active', tab.dataset.filter === 'all'));
    this.navigateTo('hardware');
  },

  // --- CRUD & REKAP BULANAN: LAPORAN KERJA IT SUPPORT ---
  resetLaporanItPeriodToCurrentMonth() {
    const today = this.getTodayDate();
    this.laporanItYearFilter = today.slice(0, 4);
    this.laporanItMonthFilter = today.slice(5, 7);
  },

  openCurrentMonthLaporanIt() {
    this.resetLaporanItPeriodToCurrentMonth();
    this.laporanItStatusFilter = 'all';
    const statusSelect = document.getElementById('laporan-it-status-filter');
    if (statusSelect) statusSelect.value = 'all';
    this.navigateTo('laporan-it');
  },

  openOnProgressLaporanIt() {
    this.laporanItMonthFilter = 'all';
    this.laporanItYearFilter = 'all';
    this.laporanItStatusFilter = 'On Progress';
    const monthSelect = document.getElementById('laporan-it-month-filter');
    const yearSelect = document.getElementById('laporan-it-year-filter');
    const statusSelect = document.getElementById('laporan-it-status-filter');
    if (monthSelect) monthSelect.value = 'all';
    if (yearSelect) yearSelect.value = 'all';
    if (statusSelect) statusSelect.value = 'On Progress';
    this.navigateTo('laporan-it');
  },

  formatItSupportDisplayName(rawPetugas = '', fallbackEmail = '') {
    const cleaned = String(rawPetugas || '')
      .replace(/\s*\([^()]*@[^()]*\)\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned && !cleaned.includes('@')) {
      return cleaned;
    }

    const emailCandidate = (cleaned.includes('@') ? cleaned : String(fallbackEmail || '')).trim().toLowerCase();
    if (!emailCandidate) return '';

    const staff = LAPORAN_IT_SUPPORT_STAFF.find(s => s.email.toLowerCase() === emailCandidate);
    if (staff && staff.fullName) return staff.fullName;

    const mapped = USER_PROFILE_BY_EMAIL[emailCandidate];
    if (mapped && mapped.name) return mapped.name;

    const localPart = emailCandidate.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return localPart
      ? localPart.replace(/\b\w/g, ch => ch.toUpperCase())
      : 'IT Support';
  },

  getCurrentTechnicianLabel(user = State.user) {
    if (!user) return '';
    const email = String(user.email || '').trim().toLowerCase();
    const mapped = USER_PROFILE_BY_EMAIL[email];
    const headerName = document.getElementById('header-user-name')?.textContent?.trim() || '';
    const name = (user.displayName && user.displayName.trim()) ||
      (mapped && mapped.name) ||
      headerName;
    return this.formatItSupportDisplayName(name, email) || 'IT Support';
  },

  populateLaporanItLokasiDropdown(selectedLokasi = '') {
    const select = document.getElementById('laporan-it-lokasi');
    if (!select) return;
    const locations = this.getDynamicMasterKebunLocations();
    const normalizedSelected = this.normalizeLocationName(String(selectedLokasi || '').trim());
    select.innerHTML = this.buildGroupedLocationOptionsHtml(
      locations,
      '<option value="">Pilih Lokasi / Unit...</option>',
      normalizedSelected,
      true
    );
    if (normalizedSelected) {
      const matchedOpt = Array.from(select.options).find(
        opt => opt.value.toLowerCase() === normalizedSelected.toLowerCase()
      );
      select.value = matchedOpt ? matchedOpt.value : normalizedSelected;
    } else {
      select.value = '';
    }
  },

  populateLaporanItYearFilter() {
    const select = document.getElementById('laporan-it-year-filter');
    if (!select) return;
    const currentYear = Number(this.getTodayDate().slice(0, 4)) || new Date().getFullYear();
    const startYear = 2025;
    const endYear = Math.max(startYear, currentYear) + 1;
    const yearsSet = new Set();
    for (let yr = startYear; yr <= endYear; yr++) {
      yearsSet.add(String(yr));
    }
    const allLaporan = Raw.laporan_it.length ? Raw.laporan_it : State.laporan_it;
    allLaporan.forEach(item => {
      const y = String(item && item.tanggal || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) yearsSet.add(y);
    });
    const sortedYears = [...yearsSet].sort((a, b) => Number(b) - Number(a));
    if (this.laporanItYearFilter !== 'all' && !yearsSet.has(this.laporanItYearFilter)) {
      this.laporanItYearFilter = String(currentYear);
    }
    select.innerHTML = `<option value="all">Semua Tahun</option>` +
      sortedYears.map(y => `<option value="${this.escape(y)}">${this.escape(y)}</option>`).join('');
    select.value = this.laporanItYearFilter || String(currentYear);
  },

  getDynamicUnitsForItSupport(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const configured = (State.kebunUsers && State.kebunUsers[normalizedEmail])
      || DEFAULT_KEBUN_USERS[normalizedEmail]
      || [];
    return this.normalizeKebunList(configured);
  },

  getLaporanItSupportStaffByKey(filterValue) {
    const key = String(filterValue || '').trim().toLowerCase();
    if (!key || key === 'all') return null;
    return LAPORAN_IT_SUPPORT_STAFF.find(staff =>
      staff.email.toLowerCase() === key || staff.shortName.toLowerCase() === key
    ) || null;
  },

  isLaporanItBySupportStaff(item, staff) {
    if (!item || !staff) return false;
    const staffEmail = staff.email.toLowerCase();
    const itemEmail = String(item.petugas_email || '').trim().toLowerCase();
    const createdByEmail = String(item.created_by_email || '').trim().toLowerCase();
    if (itemEmail === staffEmail || createdByEmail === staffEmail) return true;

    const belongsToOtherStaffEmail = Boolean(
      (itemEmail && LAPORAN_IT_SUPPORT_STAFF.some(s => s.email.toLowerCase() === itemEmail && s.email.toLowerCase() !== staffEmail)) ||
      (createdByEmail && LAPORAN_IT_SUPPORT_STAFF.some(s => s.email.toLowerCase() === createdByEmail && s.email.toLowerCase() !== staffEmail))
    );
    if (belongsToOtherStaffEmail) return false;

    const itemPetugas = String(item.petugas || '').trim().toLowerCase();
    if (!itemPetugas) return false;
    if (itemPetugas.includes(staffEmail)) return true;
    const shortNameEscaped = staff.shortName.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${shortNameEscaped}($|[^a-z0-9])`, 'i').test(itemPetugas);
  },

  matchesLaporanItSupportFilter(item, filterValue) {
    const staff = this.getLaporanItSupportStaffByKey(filterValue);
    if (!staff) return true;

    if (this.isLaporanItBySupportStaff(item, staff)) return true;

    const createdByOtherSupportStaff = LAPORAN_IT_SUPPORT_STAFF.some(other =>
      other.email.toLowerCase() !== staff.email.toLowerCase() &&
      this.isLaporanItBySupportStaff(item, other)
    );
    if (createdByOtherSupportStaff) return false;

    const dynamicUnits = this.getDynamicUnitsForItSupport(staff.email);
    const unitSet = new Set(dynamicUnits.map(u => this.normalizeLocationName(u).toLowerCase()).filter(Boolean));
    const itemLokasi = this.normalizeLocationName(item && item.lokasi).toLowerCase();
    return Boolean(itemLokasi && unitSet.has(itemLokasi));
  },

  populateLaporanItLocationFilter() {
    const select = document.getElementById('laporan-it-location-filter');
    if (!select) return;

    const validStaff = this.getLaporanItSupportStaffByKey(this.laporanItLocationFilter);
    this.laporanItLocationFilter = validStaff ? validStaff.email : 'all';

    const optionsHtml = [
      '<option value="all">Semua IT Support</option>',
      ...LAPORAN_IT_SUPPORT_STAFF.map(staff => {
        const units = this.getDynamicUnitsForItSupport(staff.email);
        const unitLabel = units.length > 0 ? units.join(', ') : staff.email;
        const label = `${staff.shortName} (${unitLabel})`;
        return `<option value="${this.escape(staff.email)}">${this.escape(label)}</option>`;
      })
    ].join('');

    select.innerHTML = optionsHtml;
    select.value = this.laporanItLocationFilter;
  },

  getLaporanItPeriodLabel() {
    const monthNames = {
      '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
      '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
      '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
    };
    const m = this.laporanItMonthFilter;
    const y = this.laporanItYearFilter;
    if (m === 'all' && (!y || y === 'all')) return 'Semua Periode';
    if (m === 'all') return `Tahun ${y}`;
    const mName = monthNames[m] || m;
    if (!y || y === 'all') return `Bulan ${mName} (Semua Tahun)`;
    return `${mName} ${y}`;
  },

  getLaporanItScopeLabel() {
    const staff = this.getLaporanItSupportStaffByKey(this.laporanItLocationFilter);
    if (staff) {
      const units = this.getDynamicUnitsForItSupport(staff.email);
      return units.length > 0
        ? `IT Support ${staff.shortName} (${units.join(', ')})`
        : `IT Support ${staff.shortName} (${staff.email})`;
    }
    if (State.selectedUserUnit) return `Unit ${State.selectedUserUnit}`;
    if (this.isITUser() && State.itSelectedUnit) return `Semua IT Support (${State.itSelectedUnit})`;
    if (State.assignedKebuns.length === 1) return `Unit ${State.assignedKebuns[0]}`;
    if (State.assignedKebuns.length > 1) return `Semua Unit Saya (${State.assignedKebuns.join(', ')})`;
    return 'Semua IT Support';
  },

  getLaporanItScopeFileSlug() {
    const staff = this.getLaporanItSupportStaffByKey(this.laporanItLocationFilter);
    if (staff) return `IT_Support_${staff.shortName}`;
    if (State.selectedUserUnit) return State.selectedUserUnit.replace(/[^a-zA-Z0-9]+/g, '_');
    if (this.isITUser() && State.itSelectedUnit) return State.itSelectedUnit.replace(/[^a-zA-Z0-9]+/g, '_');
    if (State.assignedKebuns.length === 1) return State.assignedKebuns[0].replace(/[^a-zA-Z0-9]+/g, '_');
    return 'Semua_IT_Support';
  },

  getFilteredLaporanItItems() {
    const localSearch = (this.laporanItSearchQuery || '').trim().toLowerCase();
    const globalSearch = (this.globalKeyword || '').trim().toLowerCase();
    const monthFilter = this.laporanItMonthFilter || 'all';
    const yearFilter = this.laporanItYearFilter || 'all';
    const typeFilter = (this.laporanItTypeFilter || 'all').toLowerCase();
    const statusFilter = (this.laporanItStatusFilter || 'all').toLowerCase();
    const staffFilter = this.laporanItLocationFilter || 'all';

    return State.laporan_it.filter(item => {
      const tanggal = String(item.tanggal || '').trim();
      const itemYear = tanggal.slice(0, 4);
      const itemMonth = tanggal.slice(5, 7);
      if (monthFilter !== 'all') {
        if (itemMonth !== monthFilter) return false;
        if (yearFilter !== 'all' && itemYear !== yearFilter) return false;
      } else if (yearFilter !== 'all' && itemYear !== yearFilter) {
        return false;
      }

      if (typeFilter !== 'all' && String(item.jenis_pekerjaan || '').trim().toLowerCase() !== typeFilter) {
        return false;
      }
      if (statusFilter !== 'all' && String(item.status || '').trim().toLowerCase() !== statusFilter) {
        return false;
      }
      if (!this.matchesLaporanItSupportFilter(item, staffFilter)) {
        return false;
      }

      const haystack = [
        item.tanggal,
        this.normalizeLocationName(item.lokasi),
        item.petugas,
        item.petugas_email,
        item.jenis_pekerjaan,
        item.objek_pekerjaan,
        item.sumber_request,
        item.keluhan,
        item.tindakan,
        item.status,
        item.keterangan_kendala
      ].map(v => String(v || '').toLowerCase());

      if (localSearch && !haystack.some(v => v.includes(localSearch))) return false;
      if (globalSearch && !haystack.some(v => v.includes(globalSearch))) return false;
      return true;
    });
  },

  getLaporanItTypeBadge(jenis) {
    const raw = String(jenis || '-').trim();
    const key = raw.toLowerCase();
    let cls = 'laporan-type-badge--adm';
    if (key === 'hardware') cls = 'laporan-type-badge--hw';
    else if (key === 'software') cls = 'laporan-type-badge--sw';
    else if (key === 'network') cls = 'laporan-type-badge--net';
    else if (key === 'administrasi') cls = 'laporan-type-badge--adm';
    return `<span class="laporan-type-badge ${cls}">${this.escape(raw || '-')}</span>`;
  },

  getLaporanItStatusBadge(status) {
    const raw = String(status || 'Selesai').trim();
    const isProgress = raw.toLowerCase() === 'on progress';
    const cls = isProgress ? 'laporan-status-badge--progress' : 'laporan-status-badge--done';
    const label = isProgress ? 'On Progress' : 'Selesai';
    return `<span class="laporan-status-badge ${cls}">${label}</span>`;
  },

  updateLaporanItObjekUI(savedValue = null) {
    const jenis = document.getElementById('laporan-it-jenis');
    const input = document.getElementById('laporan-it-objek');
    const select = document.getElementById('laporan-it-objek-administrasi');
    const label = document.getElementById('laporan-it-objek-label');
    const isAdministrasi = jenis.value === 'Administrasi';

    if (savedValue !== null) {
      select.querySelectorAll('option[data-legacy]').forEach(option => option.remove());
      select.value = '';
      input.value = isAdministrasi ? '' : savedValue;
      if (isAdministrasi && savedValue) {
        if (!Array.from(select.options).some(option => option.value === savedValue)) {
          const option = document.createElement('option');
          option.value = savedValue;
          option.textContent = savedValue;
          option.dataset.legacy = 'true';
          select.appendChild(option);
        }
        select.value = savedValue;
      }
    }

    input.hidden = isAdministrasi;
    input.disabled = isAdministrasi;
    input.required = !isAdministrasi;
    select.hidden = !isAdministrasi;
    select.disabled = !isAdministrasi;
    select.required = isAdministrasi;
    label.htmlFor = isAdministrasi ? select.id : input.id;
  },

  updateLaporanItKendalaUI(statusValue) {
    const isProgress = String(statusValue || '').trim().toLowerCase() === 'on progress';
    const group = document.getElementById('laporan-it-kendala-group');
    const hint = document.getElementById('laporan-it-kendala-hint');
    const textarea = document.getElementById('laporan-it-kendala');
    if (group) group.classList.toggle('is-on-progress', isProgress);
    if (hint) {
      hint.textContent = isProgress
        ? '(disorot: tuliskan alasan kendala / kebutuhan sparepart)'
        : '(opsional jika selesai)';
    }
    if (textarea) {
      textarea.required = isProgress;
    }
  },

  renderLaporanItTable() {
    this.populateLaporanItYearFilter();
    this.populateLaporanItLocationFilter();
    const monthSelect = document.getElementById('laporan-it-month-filter');
    if (monthSelect) monthSelect.value = this.laporanItMonthFilter || 'all';
    const typeSelect = document.getElementById('laporan-it-type-filter');
    if (typeSelect) typeSelect.value = this.laporanItTypeFilter || 'all';
    const statusSelect = document.getElementById('laporan-it-status-filter');
    if (statusSelect) statusSelect.value = this.laporanItStatusFilter || 'all';

    const tbody = document.getElementById('table-laporan-it-body');
    if (!tbody) return;

    const filtered = this.getFilteredLaporanItItems();
    const periodLabel = this.getLaporanItPeriodLabel();
    const scopeLabel = this.getLaporanItScopeLabel();

    const subtitleEl = document.getElementById('laporan-it-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent = `Periode: ${periodLabel} · Cakupan: ${scopeLabel}`;
    }
    const printScopeEl = document.getElementById('laporan-it-print-scope');
    if (printScopeEl) {
      printScopeEl.textContent = `Periode: ${periodLabel} · Cakupan: ${scopeLabel}`;
    }
    const printDateEl = document.getElementById('laporan-it-print-date');
    if (printDateEl) {
      printDateEl.textContent = `Dicetak pada: ${new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}`;
    }
    this.updateReportSignatureNames();

    let doneCount = 0;
    let progressCount = 0;
    let hwCount = 0;
    let swCount = 0;
    let netCount = 0;
    let admCount = 0;

    filtered.forEach(item => {
      if (String(item.status || '').trim().toLowerCase() === 'on progress') progressCount++;
      else doneCount++;

      const t = String(item.jenis_pekerjaan || '').trim().toLowerCase();
      if (t === 'hardware') hwCount++;
      else if (t === 'software') swCount++;
      else if (t === 'network') netCount++;
      else if (t === 'administrasi') admCount++;
    });

    const setStat = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setStat('laporan-stat-total', filtered.length);
    setStat('laporan-stat-selesai', doneCount);
    setStat('laporan-stat-progress', progressCount);
    setStat('laporan-stat-hardware', hwCount);
    setStat('laporan-stat-software', swCount);
    setStat('laporan-stat-network', netCount);
    setStat('laporan-stat-administrasi', admCount);

    const showingEl = document.getElementById('showing-laporan-it');
    if (showingEl) {
      showingEl.textContent = `Menampilkan ${filtered.length} dari ${State.laporan_it.length} laporan (${periodLabel})`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="text-center" style="padding: 26px; color: var(--text-muted);">Belum ada laporan kerja IT Support pada filter ini.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((item, index) => {
      const id = this.escape(item.id);
      const lokasiDisplay = this.normalizeLocationName(item.lokasi) || '-';
      const petugasDisplay = this.formatItSupportDisplayName(item.petugas, item.petugas_email) || '-';
      const pemohonHtml = item.sumber_request
        ? `<div class="laporan-cell-sub">Pemohon: ${this.escape(item.sumber_request)}</div>`
        : '';
      const isProgress = String(item.status || '').trim().toLowerCase() === 'on progress';
      const tindakanText = String(item.tindakan || '').trim();
      const kendalaText = String(item.keterangan_kendala || '').trim();
      const kendalaHtml = kendalaText
        ? `<div class="laporan-kendala-note${isProgress ? ' is-progress' : ''}"><strong>Kendala:</strong> ${this.escape(kendalaText)}</div>`
        : (isProgress ? '<div class="laporan-kendala-note is-progress"><strong>Kendala:</strong> Belum dirinci</div>' : '');
      const canMutate = this.canMutateLaporanItItem(item);
      const tooltipTarget = `${item.tanggal || '-'} · ${item.objek_pekerjaan || item.jenis_pekerjaan || 'Laporan'}`;
      const actionHtml = canMutate
        ? `
          <div class="barang-actions">
            <button type="button" class="btn-icon edit" title="Edit Laporan: ${this.escape(tooltipTarget)}" aria-label="Edit laporan ${this.escape(tooltipTarget)}" data-laporan-it-action="edit" data-id="${id}">
              ${this.actionIcon('edit')}
            </button>
            <button type="button" class="btn-icon delete" title="Hapus Laporan: ${this.escape(tooltipTarget)}" aria-label="Hapus laporan ${this.escape(tooltipTarget)}" data-laporan-it-action="delete" data-id="${id}">
              ${this.actionIcon('delete')}
            </button>
          </div>
        `
        : '<span style="color: var(--text-muted); font-size: 0.78rem;">-</span>';

      return `
        <tr class="${isProgress ? 'laporan-row--progress' : ''}">
          <td class="laporan-col-no">${index + 1}</td>
          <td class="laporan-col-date"><strong>${this.formatDate(item.tanggal) || this.escape(item.tanggal || '-')}</strong></td>
          <td class="laporan-col-lokasi">
            <div class="laporan-cell-primary">${this.escape(lokasiDisplay)}</div>
            <div class="laporan-cell-sub">${this.escape(petugasDisplay)}</div>
          </td>
          <td class="laporan-col-jenis">${this.getLaporanItTypeBadge(item.jenis_pekerjaan)}</td>
          <td class="laporan-col-objek">
            <div class="laporan-cell-primary">${this.escape(item.objek_pekerjaan || '-')}</div>
            ${pemohonHtml}
          </td>
          <td class="laporan-col-keluhan"><div class="laporan-multiline-text">${this.escape(item.keluhan || '-')}</div></td>
          <td class="laporan-col-tindakan"><div class="laporan-multiline-text">${this.escape(tindakanText || '-')}</div>${kendalaHtml}</td>
          <td class="laporan-col-status">${this.getLaporanItStatusBadge(item.status)}</td>
          <td class="laporan-it-actions-col no-print">${actionHtml}</td>
        </tr>
      `;
    }).join('');
  },

  openLaporanItModal(laporan = null) {
    if (!this.requireOperationalMutate()) return;
    if (laporan && !this.canMutateLaporanItItem(laporan)) {
      this.showToast('Anda hanya dapat mengubah laporan yang Anda buat sendiri atau yang berada pada unit wilayah Anda.', 'warning');
      return;
    }
    const form = document.getElementById('form-laporan-it');
    if (form) form.reset();

    const defaultNewLokasi = this.isUnitEditor()
      ? (State.selectedUserUnit || (State.assignedKebuns.length === 1 ? State.assignedKebuns[0] : ''))
      : (this.isITUser() && State.itSelectedUnit ? this.normalizeLocationName(State.itSelectedUnit) : '');
    const existingLokasi = laporan
      ? this.normalizeLocationName(laporan.lokasi)
      : defaultNewLokasi;
    this.populateLaporanItLokasiDropdown(existingLokasi);

    document.getElementById('modal-laporan-it-title').textContent = laporan
      ? 'Edit Laporan Kerja IT Support'
      : 'Tambah Laporan Kerja IT Support';
    document.getElementById('laporan-it-id').value = laporan ? laporan.id : '';
    document.getElementById('laporan-it-tanggal').value = laporan
      ? (laporan.tanggal || this.getTodayDate())
      : this.getTodayDate();
    document.getElementById('laporan-it-petugas').value = laporan && (laporan.petugas || laporan.petugas_email)
      ? (this.formatItSupportDisplayName(laporan.petugas, laporan.petugas_email) || this.getCurrentTechnicianLabel())
      : this.getCurrentTechnicianLabel();
    document.getElementById('laporan-it-jenis').value = laporan ? (laporan.jenis_pekerjaan || '') : '';
    this.updateLaporanItObjekUI(laporan ? String(laporan.objek_pekerjaan || '') : '');
    document.getElementById('laporan-it-pemohon').value = laporan ? (laporan.sumber_request || '') : '';
    document.getElementById('laporan-it-keluhan').value = laporan ? (laporan.keluhan || '') : '';
    document.getElementById('laporan-it-tindakan').value = laporan ? (laporan.tindakan || '') : '';
    const statusVal = laporan && laporan.status ? laporan.status : 'Selesai';
    document.getElementById('laporan-it-status').value = statusVal;
    document.getElementById('laporan-it-kendala').value = laporan ? (laporan.keterangan_kendala || '') : '';
    this.updateLaporanItKendalaUI(statusVal);

    this.openModal('modal-laporan-it');
  },

  async saveLaporanIt(e) {
    e.preventDefault();
    if (!this.requireOperationalMutate()) return;
    if (!isTableConfigured('laporan_it')) {
      this.showToast('Koleksi laporan_it belum terkonfigurasi di sistem.', 'error');
      return;
    }

    const id = document.getElementById('laporan-it-id').value.trim();
    const existing = id ? (State.laporan_it.find(i => i.id === id) || Raw.laporan_it.find(i => i.id === id)) : null;
    if (existing && !this.canMutateLaporanItItem(existing)) {
      this.showToast('Anda hanya dapat mengubah laporan yang Anda buat sendiri atau yang berada pada unit wilayah Anda.', 'warning');
      return;
    }

    const tanggal = document.getElementById('laporan-it-tanggal').value.trim();
    const petugasInput = document.getElementById('laporan-it-petugas').value.trim();
    const petugas = this.formatItSupportDisplayName(petugasInput) || this.getCurrentTechnicianLabel();
    const lokasi = this.normalizeLocationName(document.getElementById('laporan-it-lokasi').value);
    const jenis_pekerjaan = document.getElementById('laporan-it-jenis').value.trim();
    const objek_pekerjaan = document.getElementById(
      jenis_pekerjaan === 'Administrasi' ? 'laporan-it-objek-administrasi' : 'laporan-it-objek'
    ).value.trim();
    const sumber_request = document.getElementById('laporan-it-pemohon').value.trim();
    const keluhan = document.getElementById('laporan-it-keluhan').value.trim();
    const tindakan = document.getElementById('laporan-it-tindakan').value.trim();
    const status = document.getElementById('laporan-it-status').value === 'On Progress' ? 'On Progress' : 'Selesai';
    const keterangan_kendala = document.getElementById('laporan-it-kendala').value.trim();

    if (!tanggal || !lokasi || !jenis_pekerjaan || !objek_pekerjaan || !keluhan) {
      this.showToast('Mohon lengkapi seluruh kolom wajib pada form Laporan Kerja IT.', 'warning');
      return;
    }
    if (status === 'On Progress' && !keterangan_kendala) {
      this.showToast('Mohon isi Keterangan / Alasan Kendala untuk pekerjaan berstatus On Progress.', 'warning');
      document.getElementById('laporan-it-kendala').focus();
      return;
    }

    const currentUserEmail = (State.user && State.user.email) ? State.user.email.trim().toLowerCase() : '';
    const inferLegacyStaffEmail = (record) => {
      if (!record) return '';
      const matched = LAPORAN_IT_SUPPORT_STAFF.find(staff => this.isLaporanItBySupportStaff(record, staff));
      return matched ? matched.email.toLowerCase() : '';
    };
    const legacyOwnerEmail = existing ? inferLegacyStaffEmail(existing) : '';
    const resolvedPetugasEmail = existing
      ? (String(existing.petugas_email || '').trim().toLowerCase() || legacyOwnerEmail || currentUserEmail)
      : currentUserEmail;
    const creatorEmail = existing
      ? (String(existing.created_by_email || existing.petugas_email || '').trim().toLowerCase() || legacyOwnerEmail || currentUserEmail)
      : currentUserEmail;

    const payload = {
      tanggal,
      petugas,
      petugas_email: resolvedPetugasEmail,
      created_by_email: creatorEmail,
      lokasi,
      jenis_pekerjaan,
      objek_pekerjaan,
      sumber_request,
      keluhan,
      tindakan,
      status,
      keterangan_kendala,
      updatedAt: serverTimestamp()
    };

    try {
      if (id) {
        await updateDoc(doc(db, 'laporan_it', id), payload);
        Raw.laporan_it = Raw.laporan_it.map(item => (item.id === id ? { ...item, ...payload, id } : item));
      } else {
        const createdRef = await addDoc(collection(db, 'laporan_it'), payload);
        Raw.laporan_it = [{ id: createdRef.id, ...payload }, ...Raw.laporan_it];
      }
      Raw.laporan_it.sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));
      this.applyDataScope();
      this.renderCurrentView();
      if (this.currentView !== 'rekap-laporan-it') this.renderRekapLaporanItReport();
      this.renderDashboard();
      await this.logActivity(
        id ? 'Edit' : 'Tambah',
        'laporan_it',
        `[${jenis_pekerjaan}] ${objek_pekerjaan} - ${lokasi} (${status})`
      );
      this.closeModal('modal-laporan-it');
      this.showToast(id ? 'Laporan kerja IT berhasil diperbarui.' : 'Laporan kerja IT berhasil disimpan.');
    } catch (err) {
      this.showToast('Gagal menyimpan laporan kerja IT: ' + getUserFacingError(err), 'error');
    }
  },

  editLaporanIt(id) {
    const item = State.laporan_it.find(r => r.id === id) || Raw.laporan_it.find(r => r.id === id);
    if (item) this.openLaporanItModal(item);
  },

  async deleteLaporanIt(id) {
    if (!this.canManageData() && !this.isUnitEditor()) {
      alert('Aksi hapus laporan hanya tersedia untuk akun IT, Pengelola, atau Editor Unit.');
      return;
    }
    const item = State.laporan_it.find(r => r.id === id) || Raw.laporan_it.find(r => r.id === id);
    if (!item) {
      this.showToast('Data laporan kerja tidak ditemukan. Muat ulang daftar sebelum mencoba lagi.', 'warning');
      return;
    }
    const itemLokasi = this.normalizeLocationName(item.lokasi);
    if (!this.canMutateLaporanItItem(item)) {
      this.showToast('Anda hanya dapat menghapus laporan yang Anda buat sendiri atau yang berada pada unit wilayah Anda.', 'warning');
      return;
    }
    const confirmMsg = `Yakin ingin menghapus laporan kerja IT berikut?\n\nTanggal: ${item.tanggal || '-'}\nJenis & Objek: [${item.jenis_pekerjaan || '-'}] ${item.objek_pekerjaan || '-'}\nLokasi: ${itemLokasi || '-'}`;
    if (!confirm(confirmMsg)) return;

    try {
      await deleteDoc(doc(db, 'laporan_it', id));
      Raw.laporan_it = Raw.laporan_it.filter(r => r.id !== id);
      this.applyDataScope();
      this.renderCurrentView();
      if (this.currentView !== 'rekap-laporan-it') this.renderRekapLaporanItReport();
      this.renderDashboard();
      await this.logActivity(
        'Hapus',
        'laporan_it',
        `[${item.jenis_pekerjaan || '-'}] ${item.objek_pekerjaan || '-'} - ${itemLokasi || '-'}`
      );
      this.showToast('Laporan kerja IT berhasil dihapus.');
    } catch (err) {
      this.showToast('Gagal menghapus laporan kerja IT: ' + getUserFacingError(err), 'error');
    }
  },

  downloadLaporanItExcelWorkbook(items, filePrefix = 'Laporan_Kerja_IT_Support', periodLabel = '', scopeSlugRaw = '') {
    if (typeof window.XLSX === 'undefined') {
      this.showToast('Library Excel (SheetJS) belum termuat. Periksa koneksi internet lalu coba lagi.', 'error');
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      this.showToast('Tidak ada data laporan kerja IT pada filter aktif untuk diekspor.', 'warning');
      return;
    }

    const headers = [
      'No',
      'Tanggal Pekerjaan',
      'Lokasi / Unit',
      'IT Support',
      'Jenis Pekerjaan',
      'Nama Perangkat / Objek Pekerjaan',
      'Sumber Request / Pemohon',
      'Keluhan / Deskripsi Pekerjaan',
      'Tindakan / Penyelesaian',
      'Status Pekerjaan',
      'Keterangan / Alasan Kendala'
    ];

    const rows = items.map((item, idx) => ({
      No: idx + 1,
      'Tanggal Pekerjaan': item.tanggal || '',
      'Lokasi / Unit': this.normalizeLocationName(item.lokasi) || '',
      'IT Support': this.formatItSupportDisplayName(item.petugas, item.petugas_email) || '-',
      'Jenis Pekerjaan': item.jenis_pekerjaan || '',
      'Nama Perangkat / Objek Pekerjaan': item.objek_pekerjaan || '',
      'Sumber Request / Pemohon': item.sumber_request || '-',
      'Keluhan / Deskripsi Pekerjaan': item.keluhan || '',
      'Tindakan / Penyelesaian': item.tindakan || '-',
      'Status Pekerjaan': item.status || 'Selesai',
      'Keterangan / Alasan Kendala': item.keterangan_kendala || '-'
    }));

    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.json_to_sheet(this.sanitizeExcelRows(rows), { header: headers });
    ws['!cols'] = [
      { wch: 5 },
      { wch: 16 },
      { wch: 18 },
      { wch: 28 },
      { wch: 16 },
      { wch: 28 },
      { wch: 22 },
      { wch: 36 },
      { wch: 36 },
      { wch: 15 },
      { wch: 30 }
    ];
    window.XLSX.utils.book_append_sheet(wb, ws, 'Laporan Kerja IT');

    const periodSlug = String(periodLabel || 'Semua_Periode').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
    const scopeSlug = String(scopeSlugRaw || 'Semua_IT_Support').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
    window.XLSX.writeFile(wb, `${filePrefix}_${periodSlug}_${scopeSlug}.xlsx`);
    this.showToast('Rekap Laporan Kerja IT Support (.xlsx) berhasil diunduh.');
  },

  exportLaporanItExcel() {
    this.downloadLaporanItExcelWorkbook(
      this.getFilteredLaporanItItems(),
      'Laporan_Kerja_IT_Support',
      this.getLaporanItPeriodLabel(),
      this.getLaporanItScopeFileSlug()
    );
  },

  triggerDocumentPrint() {
    document.body.classList.remove('navigation-progress');
    document.querySelectorAll('.view-section.page-enter').forEach(el => el.classList.remove('page-enter'));
    this.isPrinting = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  },

  printLaporanItReport() {
    if (this.currentView !== 'laporan-it') {
      this.navigateTo('laporan-it');
    } else {
      this.renderLaporanItTable();
    }
    this.triggerDocumentPrint();
  },

  // --- REKAP LAPORAN KERJA (PRATINJAU DOKUMEN FORMAL & CETAK PDF) ---
  resetRekapLaporanItPeriodToCurrentMonth() {
    const today = this.getTodayDate();
    this.rekapLaporanYearFilter = today.slice(0, 4);
    this.rekapLaporanMonthFilter = today.slice(5, 7);
  },

  populateRekapLaporanYearFilter() {
    const select = document.getElementById('rekap-laporan-year-filter');
    if (!select) return;
    const currentYear = Number(this.getTodayDate().slice(0, 4)) || new Date().getFullYear();
    const startYear = 2025;
    const endYear = Math.max(startYear, currentYear) + 1;
    const yearsSet = new Set();
    for (let yr = startYear; yr <= endYear; yr++) {
      yearsSet.add(String(yr));
    }
    const allLaporan = Raw.laporan_it.length ? Raw.laporan_it : State.laporan_it;
    allLaporan.forEach(item => {
      const y = String(item && item.tanggal || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) yearsSet.add(y);
    });
    const sortedYears = [...yearsSet].sort((a, b) => Number(b) - Number(a));
    if (this.rekapLaporanYearFilter !== 'all' && !yearsSet.has(this.rekapLaporanYearFilter)) {
      this.rekapLaporanYearFilter = String(currentYear);
    }
    select.innerHTML = `<option value="all">Semua Tahun</option>` +
      sortedYears.map(y => `<option value="${this.escape(y)}">${this.escape(y)}</option>`).join('');
    select.value = this.rekapLaporanYearFilter || String(currentYear);
  },

  populateRekapLaporanStaffFilter() {
    const select = document.getElementById('rekap-laporan-staff-filter');
    if (!select) return;

    const validStaff = this.getLaporanItSupportStaffByKey(this.rekapLaporanStaffFilter);
    this.rekapLaporanStaffFilter = validStaff ? validStaff.email : 'all';

    select.innerHTML = [
      '<option value="all">Semua IT Support</option>',
      ...LAPORAN_IT_SUPPORT_STAFF.map(staff => {
        const units = this.getDynamicUnitsForItSupport(staff.email);
        const unitLabel = units.length > 0 ? units.join(', ') : staff.email;
        return `<option value="${this.escape(staff.email)}">${this.escape(`${staff.shortName} (${unitLabel})`)}</option>`;
      })
    ].join('');
    select.value = this.rekapLaporanStaffFilter;
  },

  populateRekapLaporanUnitFilter() {
    const select = document.getElementById('rekap-laporan-unit-filter');
    if (!select) return;

    const isReadOnlyKebunUser = !this.canManageData() && !this.isUnitEditor() && State.assignedKebuns.length > 0;
    if (isReadOnlyKebunUser && State.assignedKebuns.length === 1) {
      const lockedUnit = this.normalizeLocationName(State.assignedKebuns[0]);
      this.rekapLaporanUnitFilter = lockedUnit;
      select.innerHTML = `<option value="${this.escape(lockedUnit)}">${this.escape(lockedUnit)}</option>`;
      select.value = lockedUnit;
      select.disabled = true;
      return;
    }

    select.disabled = false;
    const masterLocations = this.getDynamicMasterKebunLocations();
    const masterByLower = new Map(masterLocations.map(item => [item.nama_kebun.toLowerCase(), item]));

    let candidateLocations = [];
    if (isReadOnlyKebunUser) {
      const allowedNames = State.selectedUserUnit ? [State.selectedUserUnit] : State.assignedKebuns;
      candidateLocations = allowedNames.map(name => {
        const cleaned = this.normalizeLocationName(name);
        return masterByLower.get(cleaned.toLowerCase()) || { nama_kebun: cleaned, kategori: '' };
      });
    } else {
      const mergedMap = new Map(masterByLower);
      State.laporan_it.forEach(item => {
        const loc = this.normalizeLocationName(item && item.lokasi);
        if (loc && !mergedMap.has(loc.toLowerCase())) {
          mergedMap.set(loc.toLowerCase(), { nama_kebun: loc, kategori: '' });
        }
      });
      candidateLocations = [...mergedMap.values()];
    }

    const defaultLabel = isReadOnlyKebunUser ? 'Semua Unit Saya' : 'Semua Lokasi / Unit';
    select.innerHTML = this.buildGroupedLocationOptionsHtml(
      candidateLocations,
      `<option value="all">${defaultLabel}</option>`,
      this.rekapLaporanUnitFilter,
      false
    );

    if (this.rekapLaporanUnitFilter && this.rekapLaporanUnitFilter !== 'all') {
      const matchedOpt = Array.from(select.options).find(
        opt => opt.value.toLowerCase() === this.rekapLaporanUnitFilter.toLowerCase()
      );
      this.rekapLaporanUnitFilter = matchedOpt ? matchedOpt.value : 'all';
    } else {
      this.rekapLaporanUnitFilter = 'all';
    }
    select.value = this.rekapLaporanUnitFilter;
  },

  getRekapLaporanPeriodLabel() {
    const monthNames = {
      '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
      '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
      '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
    };
    const m = this.rekapLaporanMonthFilter || 'all';
    const y = this.rekapLaporanYearFilter || 'all';
    if (m === 'all' && y === 'all') return 'Semua Periode';
    if (m === 'all') return `Tahun ${y}`;
    const mName = monthNames[m] || m;
    if (y === 'all') return `Bulan ${mName} (Semua Tahun)`;
    return `${mName} ${y}`;
  },

  getRekapLaporanScopeInfo() {
    const staff = this.getLaporanItSupportStaffByKey(this.rekapLaporanStaffFilter);
    const staffLabel = staff
      ? (() => {
          const units = this.getDynamicUnitsForItSupport(staff.email);
          return units.length > 0
            ? `IT Support ${staff.shortName} (${units.join(', ')})`
            : `IT Support ${staff.shortName}`;
        })()
      : 'Semua IT Support';

    let unitLabel = 'Semua Lokasi';
    if (this.rekapLaporanUnitFilter && this.rekapLaporanUnitFilter !== 'all') {
      unitLabel = this.normalizeLocationName(this.rekapLaporanUnitFilter);
    } else if (State.selectedUserUnit) {
      unitLabel = State.selectedUserUnit;
    } else if (this.isITUser() && State.itSelectedUnit) {
      unitLabel = State.itSelectedUnit;
    } else if (!this.isUnitEditor() && State.assignedKebuns.length === 1) {
      unitLabel = State.assignedKebuns[0];
    } else if (!this.isUnitEditor() && State.assignedKebuns.length > 1) {
      unitLabel = `Semua Unit Saya (${State.assignedKebuns.join(', ')})`;
    } else if (this.isUnitEditor() && State.assignedKebuns.length > 0) {
      unitLabel = `Cakupan Akun & Lintas Unit (${State.assignedKebuns.join(', ')})`;
    }

    const staffSlug = staff ? `IT_Support_${staff.shortName}` : 'Semua_IT_Support';
    const unitSlug = (this.rekapLaporanUnitFilter && this.rekapLaporanUnitFilter !== 'all')
      ? this.normalizeLocationName(this.rekapLaporanUnitFilter)
      : 'Semua_Lokasi';
    return {
      staffLabel,
      unitLabel,
      fileSlug: `${staffSlug}_${unitSlug}`
    };
  },

  getFilteredRekapLaporanItItems() {
    const globalSearch = (this.globalKeyword || '').trim().toLowerCase();
    const monthFilter = this.rekapLaporanMonthFilter || 'all';
    const yearFilter = this.rekapLaporanYearFilter || 'all';
    const staffFilter = this.rekapLaporanStaffFilter || 'all';
    const unitFilter = (this.rekapLaporanUnitFilter || 'all').trim().toLowerCase();
    const typeFilter = (this.rekapLaporanTypeFilter || 'all').trim().toLowerCase();
    const statusFilter = (this.rekapLaporanStatusFilter || 'all').trim().toLowerCase();

    return State.laporan_it.filter(item => {
      const tanggal = String(item.tanggal || '').trim();
      const itemYear = tanggal.slice(0, 4);
      const itemMonth = tanggal.slice(5, 7);
      if (monthFilter !== 'all') {
        if (itemMonth !== monthFilter) return false;
        if (yearFilter !== 'all' && itemYear !== yearFilter) return false;
      } else if (yearFilter !== 'all' && itemYear !== yearFilter) {
        return false;
      }

      if (!this.matchesLaporanItSupportFilter(item, staffFilter)) {
        return false;
      }
      if (unitFilter !== 'all' && this.normalizeLocationName(item.lokasi).toLowerCase() !== unitFilter) {
        return false;
      }
      if (typeFilter !== 'all' && String(item.jenis_pekerjaan || '').trim().toLowerCase() !== typeFilter) {
        return false;
      }
      if (statusFilter !== 'all' && String(item.status || '').trim().toLowerCase() !== statusFilter) {
        return false;
      }

      if (globalSearch) {
        const haystack = [
          item.tanggal,
          this.normalizeLocationName(item.lokasi),
          item.petugas,
          item.petugas_email,
          item.jenis_pekerjaan,
          item.objek_pekerjaan,
          item.sumber_request,
          item.keluhan,
          item.tindakan,
          item.status,
          item.keterangan_kendala
        ].map(v => String(v || '').toLowerCase());
        if (!haystack.some(v => v.includes(globalSearch))) return false;
      }
      return true;
    });
  },

  renderRekapLaporanItReport() {
    const tbody = document.getElementById('table-rekap-laporan-it-body');
    if (!tbody) return;

    this.populateRekapLaporanYearFilter();
    this.populateRekapLaporanStaffFilter();
    this.populateRekapLaporanUnitFilter();

    const monthSelect = document.getElementById('rekap-laporan-month-filter');
    if (monthSelect) monthSelect.value = this.rekapLaporanMonthFilter || 'all';
    const typeSelect = document.getElementById('rekap-laporan-type-filter');
    if (typeSelect) typeSelect.value = this.rekapLaporanTypeFilter || 'all';
    const statusSelect = document.getElementById('rekap-laporan-status-filter');
    if (statusSelect) statusSelect.value = this.rekapLaporanStatusFilter || 'all';

    const filtered = this.getFilteredRekapLaporanItItems();
    const periodLabel = this.getRekapLaporanPeriodLabel();
    const { staffLabel, unitLabel } = this.getRekapLaporanScopeInfo();

    const subtitleEl = document.getElementById('rekap-laporan-active-scope-label');
    if (subtitleEl) {
      subtitleEl.textContent = `Periode: ${periodLabel} · ${staffLabel} · Lokasi: ${unitLabel}`;
    }
    const printPeriodEl = document.getElementById('rekap-laporan-print-period');
    if (printPeriodEl) {
      printPeriodEl.textContent = `Periode: ${periodLabel}`;
    }
    const printScopeEl = document.getElementById('rekap-laporan-print-scope');
    if (printScopeEl) {
      printScopeEl.textContent = `Cakupan IT Support: ${staffLabel} · Lokasi / Unit: ${unitLabel}`;
    }
    const printDateEl = document.getElementById('rekap-laporan-print-date');
    if (printDateEl) {
      printDateEl.textContent = `Dicetak pada: ${new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}`;
    }
    this.updateReportSignatureNames();

    let doneCount = 0;
    let progressCount = 0;
    let hwCount = 0;
    let swCount = 0;
    let netCount = 0;
    let admCount = 0;

    filtered.forEach(item => {
      if (String(item.status || '').trim().toLowerCase() === 'on progress') progressCount++;
      else doneCount++;

      const t = String(item.jenis_pekerjaan || '').trim().toLowerCase();
      if (t === 'hardware') hwCount++;
      else if (t === 'software') swCount++;
      else if (t === 'network') netCount++;
      else if (t === 'administrasi') admCount++;
    });

    const setStat = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setStat('rekap-stat-total', filtered.length);
    setStat('rekap-stat-selesai', doneCount);
    setStat('rekap-stat-progress', progressCount);
    setStat('rekap-stat-hardware', hwCount);
    setStat('rekap-stat-software', swCount);
    setStat('rekap-stat-network', netCount);
    setStat('rekap-stat-administrasi', admCount);

    const showingEl = document.getElementById('showing-rekap-laporan-it');
    if (showingEl) {
      showingEl.textContent = `Menampilkan ${filtered.length} dari ${State.laporan_it.length} laporan (${periodLabel})`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="padding: 26px; color: var(--text-muted);">Belum ada data laporan kerja IT Support pada filter periode dan cakupan ini.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((item, index) => {
      const lokasiDisplay = this.normalizeLocationName(item.lokasi) || '-';
      const petugasDisplay = this.formatItSupportDisplayName(item.petugas, item.petugas_email) || '-';
      const pemohonHtml = item.sumber_request
        ? `<div class="laporan-cell-sub">Pemohon: ${this.escape(item.sumber_request)}</div>`
        : '';
      const isProgress = String(item.status || '').trim().toLowerCase() === 'on progress';
      const tindakanText = String(item.tindakan || '').trim();
      const kendalaText = String(item.keterangan_kendala || '').trim();
      const kendalaHtml = kendalaText
        ? `<div class="laporan-kendala-note${isProgress ? ' is-progress' : ''}"><strong>Kendala:</strong> ${this.escape(kendalaText)}</div>`
        : (isProgress ? '<div class="laporan-kendala-note is-progress"><strong>Kendala:</strong> Belum dirinci</div>' : '');

      return `
        <tr class="${isProgress ? 'laporan-row--progress' : ''}">
          <td class="laporan-col-no">${index + 1}</td>
          <td class="laporan-col-date"><strong>${this.formatDate(item.tanggal) || this.escape(item.tanggal || '-')}</strong></td>
          <td class="laporan-col-lokasi">
            <div class="laporan-cell-primary">${this.escape(lokasiDisplay)}</div>
            <div class="laporan-cell-sub">${this.escape(petugasDisplay)}</div>
          </td>
          <td class="laporan-col-jenis">${this.getLaporanItTypeBadge(item.jenis_pekerjaan)}</td>
          <td class="laporan-col-objek">
            <div class="laporan-cell-primary">${this.escape(item.objek_pekerjaan || '-')}</div>
            ${pemohonHtml}
          </td>
          <td class="laporan-col-keluhan"><div class="laporan-multiline-text">${this.escape(item.keluhan || '-')}</div></td>
          <td class="laporan-col-tindakan"><div class="laporan-multiline-text">${this.escape(tindakanText || '-')}</div>${kendalaHtml}</td>
          <td class="laporan-col-status">${this.getLaporanItStatusBadge(item.status)}</td>
        </tr>
      `;
    }).join('');
  },

  exportRekapLaporanItExcel() {
    const { fileSlug } = this.getRekapLaporanScopeInfo();
    this.downloadLaporanItExcelWorkbook(
      this.getFilteredRekapLaporanItItems(),
      'Rekap_Laporan_Kerja_IT_Support',
      this.getRekapLaporanPeriodLabel(),
      fileSlug
    );
  },

  printRekapLaporanItReport() {
    if (this.currentView !== 'rekap-laporan-it') {
      this.navigateTo('rekap-laporan-it');
    } else {
      this.renderRekapLaporanItReport();
    }
    this.triggerDocumentPrint();
  },

  // --- LAPORAN INVENTARIS & REKAPITULASI ---
  renderAuditLocationTabs() {
    const container = document.getElementById('audit-location-tabs');
    if (!container) return;
    if (State.assignedKebuns.length === 1) {
      container.classList.remove('is-open');
      const lockedName = this.normalizeLocationName(State.assignedKebuns[0]);
      this.auditLocationFilter = lockedName;
      const escapedName = this.escape(lockedName);
      container.innerHTML = `<button type="button" class="inventory-dropdown-trigger" data-audit-location="${escapedName}" aria-pressed="true" disabled><span class="inventory-dropdown-label">${escapedName}</span></button>`;
      return;
    }

    const isMultiUnitUser = State.assignedKebuns.length > 1;
    const canShowAreaGroups = State.assignedKebuns.length === 0 && !(this.isITUser() && State.itSelectedUnit);
    const locations = isMultiUnitUser
      ? State.assignedKebuns.map(name => {
          const found = this.getSelectableLocations().find(l => l.nama_kebun.toLowerCase() === name.toLowerCase());
          return found || { nama_kebun: name, kategori: '' };
        })
      : this.getSelectableLocations();
    const names = locations.map(item => item.nama_kebun);
    const isSelectedArea = Boolean(canShowAreaGroups && this.getItSupportAreaById(this.auditLocationFilter));
    if (!isSelectedArea) {
      this.auditLocationFilter = this.normalizeLocationName(this.auditLocationFilter);
      if (this.auditLocationFilter !== 'all' && !names.includes(this.auditLocationFilter)) {
        this.auditLocationFilter = 'all';
      }
    }

    const groups = this.groupLocationsByCategory(locations);
    const isExpanded = this.auditLocationListOpen;
    container.classList.toggle('is-open', isExpanded);
    const allLabel = isMultiUnitUser ? 'Semua Unit Saya' : 'All Unit (Semua Lokasi)';
    const activeLabel = this.auditLocationFilter === 'all'
      ? allLabel
      : this.getLocationFilterDisplayLabel(this.auditLocationFilter);
    const chevronSvg = '<svg class="inventory-dropdown-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"></path></svg>';
    const areaGroupHtml = canShowAreaGroups
      ? `
          <div class="inventory-unit-group">
            <span class="inventory-unit-group-label">AREA IT SUPPORT</span>
            <div class="inventory-unit-group-options">
              ${IT_SUPPORT_AREAS.map(area => {
                const active = this.auditLocationFilter.toLowerCase() === area.id.toLowerCase();
                return `<button type="button" class="inventory-dropdown-item${active ? ' active' : ''}"
                  data-audit-location="${this.escape(area.id)}" aria-pressed="${active}">${this.escape(area.label)}</button>`;
              }).join('')}
            </div>
          </div>
        `
      : '';

    container.innerHTML = `
      <button type="button" class="inventory-dropdown-trigger" data-audit-location-toggle aria-expanded="${isExpanded}" aria-controls="audit-unit-options">
        <span class="inventory-dropdown-label">${this.escape(activeLabel)}</span>
        ${chevronSvg}
      </button>
      <div class="inventory-dropdown-menu" id="audit-unit-options"${isExpanded ? '' : ' hidden'}>
        <button type="button" class="inventory-dropdown-item${this.auditLocationFilter === 'all' ? ' active' : ''}"
          data-audit-location="all" aria-pressed="${this.auditLocationFilter === 'all'}">${allLabel}</button>
        ${areaGroupHtml}
        ${groups.map(({ group, items }) => `
          <div class="inventory-unit-group">
            <span class="inventory-unit-group-label">${this.escape(group)}</span>
            <div class="inventory-unit-group-options">
              ${items.map(item => {
                const active = this.auditLocationFilter === item.nama_kebun;
                return `<button type="button" class="inventory-dropdown-item${active ? ' active' : ''}"
                  data-audit-location="${this.escape(item.nama_kebun)}" aria-pressed="${active}">${this.escape(item.nama_kebun)}</button>`;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  matchesNetworkAuditFilter(networkItem, filterValue) {
    const filterKey = String(filterValue || '').trim();
    if (!filterKey || filterKey.toLowerCase() === 'all') return true;
    const rawLoc = String((networkItem && networkItem.lokasi) || '').trim();
    if (!rawLoc) return false;
    if (this.matchesLocationFilter(rawLoc, filterKey)) return true;
    const area = this.getItSupportAreaById(filterKey);
    const units = area ? area.units : [filterKey];
    return units.some(u => this.textMentionsKebun(this.normalizeLocationName(rawLoc), u));
  },

  getAuditScopedData() {
    const effectiveFilter = State.assignedKebuns.length === 1
      ? this.normalizeLocationName(State.assignedKebuns[0])
      : (this.auditLocationFilter || 'all');

    const hardware = State.hardware.filter(h =>
      this.matchesLocationFilter(this.getHardwareLocation(h), effectiveFilter)
    );
    const network = State.network.filter(n =>
      this.matchesNetworkAuditFilter(n, effectiveFilter)
    );
    const karyawan = State.karyawan.filter(k =>
      this.matchesLocationFilter(k.lokasi, effectiveFilter)
    );

    let scopeDisplay = 'Semua Lokasi';
    if (effectiveFilter !== 'all') {
      const area = this.getItSupportAreaById(effectiveFilter);
      scopeDisplay = area ? area.label : effectiveFilter;
    } else if (State.selectedUserUnit) {
      scopeDisplay = State.selectedUserUnit;
    } else if (this.isITUser() && State.itSelectedUnit) {
      scopeDisplay = State.itSelectedUnit;
    } else if (State.assignedKebuns.length > 1) {
      scopeDisplay = `Semua Unit Saya (${State.assignedKebuns.join(', ')})`;
    }

    let slugSource = 'Semua_Lokasi';
    if (effectiveFilter !== 'all') {
      slugSource = this.getLocationFilterDisplayLabel(effectiveFilter);
    } else if (State.selectedUserUnit) {
      slugSource = State.selectedUserUnit;
    } else if (this.isITUser() && State.itSelectedUnit) {
      slugSource = State.itSelectedUnit;
    } else if (State.assignedKebuns.length > 1) {
      slugSource = 'Semua_Unit_Saya';
    }
    const fileSlug = String(slugSource || 'Semua_Lokasi')
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Semua_Lokasi';

    return {
      effectiveFilter,
      hardware,
      network,
      karyawan,
      scopeDisplay,
      fileSlug
    };
  },

  getAuditEmployeeReportRows(karyawan, hardware, network) {
    const normalizeName = value => String(value || '').trim().toLocaleLowerCase('id-ID');
    return karyawan.map(employee => {
      const holderName = normalizeName(employee.nama);
      const assets = [...hardware, ...network]
        .filter(asset => holderName && normalizeName(asset.pemegang) === holderName)
        .map(asset => asset.kode)
        .filter(Boolean);
      const inventoryStatus = employee.statusInventaris ||
        (assets.length ? 'Ada' : 'Belum dilengkapi');
      return {
        nik: employee.nik || employee.id || '-',
        nama: employee.nama || '-',
        jabatan: employee.jabatan || '-',
        departemen: this.getKaryawanDepartemen(employee),
        lokasi: this.normalizeLocationName(employee.lokasi) || '-',
        statusKepegawaian: this.getEmploymentStatusLabel(employee.status_jabatan),
        statusEntitas: this.getKaryawanStatus(employee.status_karyawan),
        statusInventaris: inventoryStatus,
        aset: assets.length ? assets.join(', ') : '-',
        assetCount: assets.length,
        isActive: !/pensiun|selesai|non[\s-]?aktif/i.test(
          `${employee.status_jabatan || ''} ${this.getEmploymentStatusLabel(employee.status_jabatan)}`
        )
      };
    });
  },

  setAuditReportTab(tab) {
    if (tab !== 'assets' && tab !== 'employees') return;
    this.auditReportTab = tab;
    this.renderAuditReport();
  },

  renderAuditReport() {
    this.renderAuditLocationTabs();
    const { hardware, network, karyawan, scopeDisplay } = this.getAuditScopedData();
    const tbody = document.getElementById('table-audit-body');
    const employeeTbody = document.getElementById('table-audit-employees-body');
    const allAssets = [];
    const printDate = new Date();
    this.updateReportSignatureNames();
    document.querySelectorAll('[data-audit-report-tab]').forEach(button => {
      const active = button.dataset.auditReportTab === this.auditReportTab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll('[data-report-panel]').forEach(panel => {
      panel.hidden = panel.dataset.reportPanel !== this.auditReportTab;
    });
    const reportTitle = this.auditReportTab === 'employees'
      ? 'Laporan Data & Rekapitulasi Karyawan'
      : 'Laporan Inventaris & Rekapitulasi Aset IT';
    const printTitle = this.auditReportTab === 'employees'
      ? 'Laporan Data & Rekapitulasi Karyawan'
      : 'Laporan Inventaris & Rekapitulasi Aset IT';
    const titleEl = document.getElementById('audit-report-title');
    const printTitleEl = document.getElementById('print-report-title');
    if (titleEl) titleEl.textContent = reportTitle;
    if (printTitleEl) printTitleEl.textContent = printTitle;
    const scopeText = `Cakupan Unit: ${scopeDisplay}`;
    const screenScopeEl = document.getElementById('audit-active-scope-label');
    const printScopeEl = document.getElementById('print-unit-scope');
    if (screenScopeEl) screenScopeEl.textContent = scopeText;
    if (printScopeEl) printScopeEl.textContent = scopeText;
    document.getElementById('print-date').textContent =
      `Tanggal cetak: ${printDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`;

    hardware.forEach(h => {
      const specs = this.getAuditAssetSpecs(h);
      allAssets.push({
        kode: h.kode,
        nama: `${this.getHardwareCategory(h)} - ${h.merek}`,
        sn: h.sn || h.serial_number || '-',
        prosesor: specs.prosesor,
        ram: specs.ram,
        storage: specs.storage,
        pj: h.pemegang || this.getHardwareLocation(h) || '-',
        statusBarang: this.normalizeImportedStatusBarang(h.status_barang) || '',
        status: h.status
      });
    });

    network.forEach(n => {
      const specs = this.getAuditAssetSpecs(n);
      allAssets.push({
        kode: n.kode,
        nama: `${n.kategori} - ${n.nama}`,
        sn: n.sn || n.serial_number || '-',
        prosesor: specs.prosesor,
        ram: specs.ram,
        storage: specs.storage,
        pj: n.lokasi,
        statusBarang: this.normalizeImportedStatusBarang(n.status_barang) || '',
        status: n.status
      });
    });

    const normStatus = value => String(value || '').trim().toLowerCase();
    const total = allAssets.length;
    const aktif = allAssets.filter(a => ['baik', 'online', 'aktif'].includes(normStatus(a.status))).length;
    const servis = allAssets.filter(a => ['perlu servis', 'sedang diperbaiki', 'maintenance'].includes(normStatus(a.status))).length;
    const rusak = allAssets.filter(a => ['rusak', 'offline'].includes(normStatus(a.status))).length;

    document.getElementById('audit-total-aset').textContent = total;
    document.getElementById('audit-aset-aktif').textContent = aktif;
    document.getElementById('audit-aset-servis').textContent = servis;
    document.getElementById('audit-aset-rusak').textContent = rusak;

    const employeeRows = this.getAuditEmployeeReportRows(karyawan, hardware, network);
    const uniqueUnits = new Set(employeeRows
      .map(row => row.lokasi)
      .filter(location => location && location !== '-'));
    document.getElementById('audit-employee-total').textContent = employeeRows.length;
    document.getElementById('audit-employee-active').textContent =
      employeeRows.filter(row => row.isActive).length;
    document.getElementById('audit-employee-units').textContent = uniqueUnits.size;
    document.getElementById('audit-employee-holders').textContent =
      employeeRows.filter(row => row.assetCount > 0 || row.statusInventaris === 'Ada').length;

    if (allAssets.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10" class="text-center" style="padding: 24px; color: var(--text-muted);">Tidak ada aset yang terdaftar dalam laporan inventaris.</td></tr>';
    } else {
      tbody.innerHTML = allAssets.map((item, index) => `
        <tr>
          <td class="row-num">${index + 1}</td>
          <td><span class="asset-tag">${this.escape(item.kode)}</span></td>
          <td><strong>${this.escape(item.nama)}</strong></td>
          <td><span class="serial-num">${this.escape(item.sn)}</span></td>
          <td>${this.escape(item.prosesor)}</td>
          <td>${this.escape(item.ram)}</td>
          <td>${this.escape(item.storage)}</td>
          <td>${this.escape(item.pj || '-')}</td>
          <td>${this.getStatusBarangBadge(item.statusBarang)}</td>
          <td>${this.getStatusBadge(item.status)}</td>
        </tr>
      `).join('');
    }

    if (employeeRows.length === 0) {
      employeeTbody.innerHTML = '<tr><td colspan="10" class="text-center" style="padding: 24px; color: var(--text-muted);">Tidak ada data karyawan pada cakupan unit ini.</td></tr>';
    } else {
      employeeTbody.innerHTML = employeeRows.map((employee, index) => `
        <tr>
          <td class="row-num">${index + 1}</td>
          <td>${this.escape(employee.nik)}</td>
          <td><strong>${this.escape(employee.nama)}</strong></td>
          <td>${this.escape(employee.jabatan)}</td>
          <td>${this.escape(employee.departemen)}</td>
          <td>${this.escape(employee.lokasi)}</td>
          <td>${this.getEmploymentBadge(employee.statusKepegawaian)}</td>
          <td>${this.getKaryawanStatusBadge(employee.statusEntitas)}</td>
          <td>${this.getKaryawanInventoryBadge(employee.statusInventaris)}</td>
          <td>${this.escape(employee.aset)}</td>
        </tr>
      `).join('');
    }
  },

  getAuditAssetSpecs(item) {
    const type = String(item.jenis || item.kategori || '').trim();
    if (!type || this.isNonComputerHardwareCategory(type)) {
      return { prosesor: '-', ram: '-', storage: '-' };
    }
    return {
      prosesor: item.prosesor || '-',
      ram: item.ram || '-',
      storage: item.storage || item.penyimpanan || '-'
    };
  },

  printAuditReport() {
    this.auditLocationListOpen = false;
    if (this.currentView !== 'audit') {
      this.navigateTo('audit');
    } else {
      this.renderAuditReport();
    }
    this.triggerDocumentPrint();
  },

  // --- EKSPOR CSV ---
  downloadCSV(filename, csvContent) {
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  csvCell(value) {
    let text = String(value == null ? '' : value);
    // Cegah formula injection di Excel/Sheets; "-" tunggal (placeholder) dibiarkan.
    if (text !== '-' && /^[\s\u0000-\u001f\u007f-\u009f\uFEFF]*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  },

  excelCell(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const text = String(value == null ? '' : value);
    if (text !== '-' && /^[\s\u0000-\u001f\u007f-\u009f\uFEFF]*[=+\-@]/.test(text)) return `'${text}`;
    return text;
  },

  sanitizeExcelRows(rows) {
    return (rows || []).map(row => {
      const safeRow = {};
      Object.entries(row || {}).forEach(([key, val]) => {
        safeRow[key] = this.excelCell(val);
      });
      return safeRow;
    });
  },

  exportKaryawanExcel() {
    if (typeof window.XLSX === 'undefined') {
      this.showToast('Library Excel (SheetJS) belum termuat. Periksa koneksi internet lalu coba lagi.', 'error');
      return;
    }

    const headers = [
      'No',
      'NIK / ID Karyawan',
      'Nama Karyawan',
      'Jabatan',
      'Departemen / Bagian',
      'Lokasi / Kebun',
      'Status Karyawan',
      'Status Kepegawaian',
      'Tanggal Mulai Menjabat',
      'Akhir Masa Jabatan',
      'Status Inventaris IT',
      'Penjelasan Inventaris IT'
    ];

    const items = this.getFilteredKaryawanItems();
    const rows = items.map((k, idx) => ({
      No: idx + 1,
      'NIK / ID Karyawan': k.nik || '',
      'Nama Karyawan': k.nama || '',
      Jabatan: k.jabatan || '',
      'Departemen / Bagian': this.getKaryawanDepartemen(k) || '',
      'Lokasi / Kebun': this.normalizeLocationName(k.lokasi) || '',
      'Status Karyawan': k.status_karyawan || '',
      'Status Kepegawaian': k.status_jabatan || 'Karyawan Tetap',
      'Tanggal Mulai Menjabat': k.tanggal_mulai || '',
      'Akhir Masa Jabatan': k.akhir_jabatan || '',
      'Status Inventaris IT': k.statusInventaris || 'Tidak',
      'Penjelasan Inventaris IT': k.keteranganInventaris || '-'
    }));

    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.json_to_sheet(this.sanitizeExcelRows(rows), { header: headers });
    ws['!cols'] = [
      { wch: 5 }, { wch: 18 }, { wch: 24 }, { wch: 22 }, { wch: 20 },
      { wch: 18 }, { wch: 22 }, { wch: 22 }, { wch: 20 }, { wch: 20 },
      { wch: 18 }, { wch: 34 }
    ];
    window.XLSX.utils.book_append_sheet(wb, ws, 'Master Karyawan');

    const activeUnit = State.selectedUserUnit || State.itSelectedUnit || (State.assignedKebuns.length === 1 ? State.assignedKebuns[0] : '');
    const unitSlug = activeUnit ? `_${activeUnit.replace(/\s+/g, '_')}` : '';
    const dateStr = this.getTodayDate();
    window.XLSX.writeFile(wb, `Master_Karyawan_Agrinas${unitSlug}_${dateStr}.xlsx`);
    this.showToast('Data Master Karyawan (.xlsx) berhasil diunduh.');
  },

  exportHardwareExcel() {
    if (typeof window.XLSX === 'undefined') {
      this.showToast('Library Excel (SheetJS) belum termuat. Periksa koneksi internet lalu coba lagi.', 'error');
      return;
    }

    const headers = [
      'No',
      'Kode Aset',
      'Jenis Barang',
      'Merek & Tipe',
      'Lokasi / Kebun',
      'Tahun Perolehan',
      'Status Barang',
      'Kondisi',
      'Serial Number',
      'MAC Address',
      'Pemegang',
      'Prosesor',
      'RAM',
      'Penyimpanan (HDD / SSD)',
      'Keterangan Teknis'
    ];

    const items = this.getFilteredHardwareItems();
    const rows = items.map((h, idx) => ({
      No: idx + 1,
      'Kode Aset': h.kode || '',
      'Jenis Barang': this.getHardwareCategory(h) || '',
      'Merek & Tipe': h.merek || '',
      'Lokasi / Kebun': this.normalizeLocationName(h.lokasi) || '',
      'Tahun Perolehan': h.tahun || h.tahun_perolehan || '',
      'Status Barang': this.normalizeImportedStatusBarang(h.status_barang) || '',
      Kondisi: h.status || '',
      'Serial Number': h.sn || '',
      'MAC Address': h.mac || '-',
      Pemegang: h.pemegang || '',
      Prosesor: h.prosesor || '',
      RAM: h.ram || '',
      'Penyimpanan (HDD / SSD)': h.penyimpanan || '',
      'Keterangan Teknis': h.keterangan_teknis || ''
    }));

    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.json_to_sheet(this.sanitizeExcelRows(rows), { header: headers });
    ws['!cols'] = [
      { wch: 5 }, { wch: 16 }, { wch: 16 }, { wch: 24 }, { wch: 18 },
      { wch: 15 }, { wch: 14 }, { wch: 16 }, { wch: 20 }, { wch: 18 }, { wch: 22 },
      { wch: 18 }, { wch: 12 }, { wch: 20 }, { wch: 28 }
    ];
    window.XLSX.utils.book_append_sheet(wb, ws, 'Master Barang');

    const filterLabel = this.hardwareLocationFilter !== 'all'
      ? this.getLocationFilterDisplayLabel(this.hardwareLocationFilter)
      : '';
    const activeUnit = filterLabel || State.selectedUserUnit || State.itSelectedUnit || (State.assignedKebuns.length === 1 ? State.assignedKebuns[0] : '');
    const unitSlug = activeUnit ? `_${activeUnit.replace(/\s+/g, '_')}` : '';
    const dateStr = this.getTodayDate();
    window.XLSX.writeFile(wb, `Master_Barang_Agrinas${unitSlug}_${dateStr}.xlsx`);
    this.showToast('Data Master Barang (.xlsx) berhasil diunduh.');
  },

  // --- IMPOR EXCEL (.XLSX) UNTUK MASTER KARYAWAN & MASTER BARANG ---
  triggerExcelImport(target) {
    if (!this.requireOperationalMutate()) return;
    if (typeof window.XLSX === 'undefined') {
      this.showToast('Library Excel (SheetJS) belum termuat. Periksa koneksi internet lalu coba lagi.', 'error');
      return;
    }
    const inputId = target === 'karyawan' ? 'input-import-karyawan-excel' : 'input-import-hardware-excel';
    const input = document.getElementById(inputId);
    if (!input) return;
    input.value = '';
    input.click();
  },

  normalizeExcelHeader(header) {
    return String(header || '').trim().toLowerCase().replace(/\s+/g, ' ');
  },

  pickExcelField(normRow, aliases) {
    for (const alias of aliases) {
      if (Object.prototype.hasOwnProperty.call(normRow, alias)) {
        let text = String(normRow[alias] == null ? '' : normRow[alias]).trim();
        // Lepas tanda kutip pelindung formula ('=, '+, '-, '@) hasil ekspor agar round-trip tetap murni
        if (/^'[=+\-@\t\r]/.test(text)) text = text.slice(1).trim();
        return { present: true, raw: normRow[alias], text };
      }
    }
    return { present: false, raw: undefined, text: '' };
  },

  resolveImportedLocation(rawInput, fallbackLokasi = '') {
    const cleanRaw = rawInput === '-' ? '' : String(rawInput || '').trim().replace(/\s+/g, ' ');
    const assignedLocations = this.isUnitEditor() ? this.getAssignedKebuns() : [];
    const kebunDocs = [
      ...DEFAULT_KEBUN,
      ...(Array.isArray(Raw.kebun) ? Raw.kebun : []),
      ...(Array.isArray(State.kebun) ? State.kebun : [])
    ];
    let candidate = cleanRaw;
    if (candidate) {
      const codeMatch = kebunDocs.find(item =>
        String((item && item.kode_kebun) || '').trim().toLowerCase() === candidate.toLowerCase()
      );
      if (codeMatch && codeMatch.nama_kebun) {
        candidate = codeMatch.nama_kebun;
      }
    }
    const normalized = this.normalizeLocationName(candidate || fallbackLokasi);
    const knownNames = [
      ...kebunDocs.map(item => item && item.nama_kebun).filter(Boolean),
      ...assignedLocations
    ];
    const matchedName = knownNames.find(name =>
      this.normalizeLocationName(name).toLowerCase() === normalized.toLowerCase()
    );
    return {
      raw: cleanRaw,
      lokasi: matchedName ? this.normalizeLocationName(matchedName) : normalized,
      isKnown: !cleanRaw || Boolean(matchedName)
    };
  },

  parseExcelDateValue(rawVal) {
    if (rawVal == null || rawVal === '') return '';
    if (rawVal instanceof Date && !Number.isNaN(rawVal.getTime())) {
      return rawVal.toISOString().slice(0, 10);
    }
    const asNum = typeof rawVal === 'number'
      ? rawVal
      : (/^\d{4,6}(?:\.\d+)?$/.test(String(rawVal).trim()) ? Number(String(rawVal).trim()) : NaN);
    if (Number.isFinite(asNum) && asNum > 1000 && asNum < 2958465) {
      if (window.XLSX && window.XLSX.SSF && typeof window.XLSX.SSF.parse_date_code === 'function') {
        const parsed = window.XLSX.SSF.parse_date_code(asNum);
        if (parsed && parsed.y && parsed.m && parsed.d) {
          return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
        }
      }
      const utcDays = Math.floor(asNum - 25569);
      const d = new Date(utcDays * 86400 * 1000);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    let text = String(rawVal).trim();
    if (/^'[=+\-@\t\r]/.test(text)) text = text.slice(1).trim();
    if (!text || text === '-') return '';
    const formatYmd = (y, m, d) => {
      const yn = Number(y);
      const mn = Number(m);
      const dn = Number(d);
      if (yn < 1900 || yn > 2199 || mn < 1 || mn > 12 || dn < 1 || dn > 31) return '';
      return `${String(yn).padStart(4, '0')}-${String(mn).padStart(2, '0')}-${String(dn).padStart(2, '0')}`;
    };
    const ymd = text.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
    if (ymd) {
      return formatYmd(ymd[1], ymd[2], ymd[3]) || text;
    }
    const dmy = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dmy) {
      const p1 = Number(dmy[1]);
      const p2 = Number(dmy[2]);
      const day = p2 > 12 && p1 <= 12 ? p2 : p1;
      const month = p2 > 12 && p1 <= 12 ? p1 : p2;
      return formatYmd(dmy[3], month, day) || text;
    }
    return text;
  },

  handleExcelFileChange(target, e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!this.requireOperationalMutate()) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      this.showToast('Gagal membaca file Excel.', 'error');
      e.target.value = '';
    };
    reader.onload = () => {
      try {
        const workbook = window.XLSX.read(reader.result, { type: 'array' });
        const firstSheetName = workbook.SheetNames && workbook.SheetNames[0];
        if (!firstSheetName) {
          this.showToast('File Excel tidak memiliki sheet.', 'warning');
          return;
        }
        const sheet = workbook.Sheets[firstSheetName];
        const rawRows = window.XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
        if (!Array.isArray(rawRows) || rawRows.length === 0) {
          this.showToast('Sheet Excel kosong atau tidak memiliki baris data.', 'warning');
          return;
        }
        const plan = target === 'karyawan'
          ? this.buildKaryawanImportPlan(rawRows, file.name)
          : this.buildHardwareImportPlan(rawRows, file.name);
        if (plan.items.length === 0) {
          this.showToast('Tidak ada baris data yang terbaca dari file Excel.', 'warning');
          return;
        }
        this.openExcelImportPreviewModal(plan);
      } catch (err) {
        console.error('Gagal memproses file Excel:', err);
        this.showToast('Format file Excel tidak valid atau rusak.', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  },

  buildKaryawanImportPlan(rawRows, fileName) {
    const isUnitEditor = this.isUnitEditor();
    const assignedLower = isUnitEditor
      ? this.getAssignedKebuns().map(u => this.normalizeLocationName(u).toLowerCase())
      : [];
    const existingList = Array.isArray(Raw.karyawan) ? Raw.karyawan : [];
    const seenFileNiks = new Set();
    const seenFileNameLocs = new Set();
    const items = [];

    const cleanPlaceholder = val => (val === '-' ? '' : val);

    rawRows.forEach((rowObj, idx) => {
      const normRow = {};
      Object.entries(rowObj || {}).forEach(([k, v]) => {
        const nk = this.normalizeExcelHeader(k);
        if (nk) normRow[nk] = v;
      });

      const nikF = this.pickExcelField(normRow, ['nik / id karyawan', 'nik/nip', 'nik / nip', 'nik', 'nip', 'id karyawan']);
      const namaF = this.pickExcelField(normRow, ['nama karyawan', 'nama', 'nama lengkap']);
      const jabatanF = this.pickExcelField(normRow, ['jabatan', 'posisi']);
      const deptF = this.pickExcelField(normRow, ['departemen / bagian', 'departemen/bagian', 'departemen', 'divisi', 'bagian']);
      const lokasiF = this.pickExcelField(normRow, ['lokasi / kebun', 'lokasi kerja', 'lokasi', 'kebun', 'unit']);
      const statusKarF = this.pickExcelField(normRow, ['status karyawan', 'status karyawan (entitas/asal)', 'status karyawan (entitas / asal)', 'status', 'entitas']);
      const statusKepF = this.pickExcelField(normRow, ['status kepegawaian', 'kepegawaian']);
      const tglMulaiF = this.pickExcelField(normRow, ['tanggal mulai menjabat', 'tanggal mulai kerja', 'tanggal masuk', 'tanggal mulai', 'mulai menjabat', 'tgl mulai', 'tanggal']);
      const akhirJabF = this.pickExcelField(normRow, ['akhir masa jabatan', 'akhir masa jabatan / estimasi pensiun', 'estimasi pensiun']);
      const statusInvF = this.pickExcelField(normRow, ['status inventaris it', 'status inventaris']);
      const ketInvF = this.pickExcelField(normRow, ['penjelasan inventaris it', 'keterangan inventaris', 'inventaris it']);

      const allBlank = [nikF, namaF, jabatanF, deptF, lokasiF, statusKarF].every(f => !f.text);
      if (allBlank) return;

      const rowNum = idx + 2;
      const nik = cleanPlaceholder(nikF.text);
      const nama = cleanPlaceholder(namaF.text);
      let existing = null;
      if (nik) {
        existing = existingList.find(k => String(k.nik || '').trim().toLowerCase() === nik.toLowerCase()) || null;
      }
      const locInfo = this.resolveImportedLocation(lokasiF.text, existing ? existing.lokasi : '');
      const rawLokasi = locInfo.raw;
      const lokasi = locInfo.lokasi;
      if (!existing && nama) {
        existing = existingList.find(k =>
          String(k.nama || '').trim().toLowerCase() === nama.toLowerCase() &&
          this.normalizeLocationName(k.lokasi).toLowerCase() === lokasi.toLowerCase()
        ) || null;
      }

      const fail = reason => {
        items.push({
          rowNum,
          action: 'error',
          reason,
          cols: [nik || '-', nama || '-', jabatanF.text || '-', lokasi || '-']
        });
      };

      if (!nik) return fail('NIK/NIP wajib diisi');
      if (!nama) return fail('Nama Karyawan wajib diisi');
      if (rawLokasi && !locInfo.isKnown) {
        return fail(`Lokasi "${rawLokasi}" tidak ditemukan di Master Kebun.`);
      }
      const nameLocKey = `${nama.toLowerCase()}|${lokasi.toLowerCase()}`;
      if (nik) {
        const nikKey = nik.toLowerCase();
        if (seenFileNiks.has(nikKey)) return fail('NIK duplikat di dalam file Excel');
      }
      if (seenFileNameLocs.has(nameLocKey)) return fail('Kombinasi Nama + Lokasi duplikat di dalam file Excel');
      if (nik) seenFileNiks.add(nik.toLowerCase());
      seenFileNameLocs.add(nameLocKey);

      if (isUnitEditor) {
        if (!lokasi) return fail('Lokasi / Kebun wajib diisi');
        if (!assignedLower.includes(lokasi.toLowerCase())) {
          return fail(`Lokasi "${lokasi}" di luar wilayah akses Anda`);
        }
        if (existing && existing.lokasi && !assignedLower.includes(this.normalizeLocationName(existing.lokasi).toLowerCase())) {
          return fail('Data karyawan terdaftar di luar wilayah akses Anda');
        }
      }

      const departemen = deptF.present && cleanPlaceholder(deptF.text)
        ? cleanPlaceholder(deptF.text)
        : (existing ? this.getKaryawanDepartemen(existing) : '');
      const jabatan = jabatanF.present && cleanPlaceholder(jabatanF.text)
        ? cleanPlaceholder(jabatanF.text)
        : (existing ? existing.jabatan || '' : '');
      const status_karyawan = statusKarF.present && cleanPlaceholder(statusKarF.text)
        ? cleanPlaceholder(statusKarF.text)
        : (existing ? existing.status_karyawan || 'Karyawan Tetap' : 'Karyawan Tetap');
      const status_jabatan = statusKepF.present && cleanPlaceholder(statusKepF.text)
        ? cleanPlaceholder(statusKepF.text)
        : (existing ? existing.status_jabatan || 'Karyawan Tetap' : 'Karyawan Tetap');
      const tanggal_mulai = tglMulaiF.present
        ? (this.parseExcelDateValue(tglMulaiF.raw) || (existing ? existing.tanggal_mulai || '' : ''))
        : (existing ? existing.tanggal_mulai || '' : '');
      const akhir_jabatan = akhirJabF.present
        ? (this.parseExcelDateValue(akhirJabF.raw) || (existing ? existing.akhir_jabatan || '' : ''))
        : (existing ? existing.akhir_jabatan || '' : '');
      const rawInvStatus = statusInvF.present ? cleanPlaceholder(statusInvF.text) : '';
      const statusInventaris = rawInvStatus
        ? (/^ada$/i.test(rawInvStatus) ? 'Ada' : 'Tidak')
        : (existing ? existing.statusInventaris || 'Tidak' : 'Tidak');
      const keteranganInventaris = ketInvF.present && ketInvF.text
        ? ketInvF.text
        : (existing ? existing.keteranganInventaris || '-' : '-');

      const payload = {
        nik: nik || (existing ? existing.nik || '-' : '-'),
        nama,
        departemen,
        divisi: departemen,
        jabatan,
        lokasi,
        status_karyawan,
        status_jabatan,
        tanggal_mulai,
        akhir_jabatan,
        statusInventaris,
        keteranganInventaris,
        updatedAt: serverTimestamp()
      };

      items.push({
        rowNum,
        action: existing ? 'update' : 'create',
        existingId: existing ? existing.id : '',
        payload,
        reason: existing ? 'Perbarui data karyawan' : 'Tambah karyawan baru',
        cols: [payload.nik || '-', payload.nama, payload.jabatan || '-', payload.lokasi || '-']
      });
    });

    return {
      target: 'karyawan',
      title: 'Pratinjau Impor Excel — Master Karyawan',
      fileName,
      previewHeaders: ['Baris', 'Status', 'NIK', 'Nama Karyawan', 'Jabatan', 'Lokasi / Kebun', 'Keterangan'],
      items
    };
  },

  normalizeImportedStatusBarang(raw) {
    const t = String(raw || '').trim().toLowerCase();
    if (!t || t === '-') return '';
    if (t === 'apn' || /^apn(?:\s*\(.*\))?$/.test(t)) return 'APN';
    if (/^(?:ex|eks)[\s._-]*dpn(?:\s*\(.*\))?$/.test(t)) return 'Ex DPN';
    if (t === 'sewa' || /^sewa\b/.test(t)) return 'Sewa';
    return String(raw).trim();
  },

  normalizeImportedHardwareStatus(raw) {
    const t = String(raw || '').trim().toLowerCase();
    if (!t || t === '-' || t === 'baik') return 'Baik';
    if (t === 'aktif') return 'Aktif';
    if (t === 'sedang diperbaiki' || t === 'maintenance') return 'Sedang Diperbaiki';
    if (t === 'perlu servis') return 'Perlu Servis';
    if (t === 'rusak' || t === 'offline') return 'Rusak';
    return 'Baik';
  },

  buildHardwareImportPlan(rawRows, fileName) {
    const isUnitEditor = this.isUnitEditor();
    const assignedLower = isUnitEditor
      ? this.getAssignedKebuns().map(u => this.normalizeLocationName(u).toLowerCase())
      : [];
    const existingHw = Array.isArray(Raw.hardware) ? Raw.hardware : [];
    const existingNet = Array.isArray(Raw.network) ? Raw.network : [];
    const existingEmps = Array.isArray(Raw.karyawan) ? Raw.karyawan : [];
    const seenFileCodes = new Set();
    const items = [];

    const cleanPlaceholder = val => (val === '-' ? '' : val);

    rawRows.forEach((rowObj, idx) => {
      const normRow = {};
      Object.entries(rowObj || {}).forEach(([k, v]) => {
        const nk = this.normalizeExcelHeader(k);
        if (nk) normRow[nk] = v;
      });

      const kodeF = this.pickExcelField(normRow, ['kode aset', 'kode inv', 'kode', 'asset tag', 'tagging']);
      const jenisF = this.pickExcelField(normRow, ['jenis barang', 'jenis perangkat', 'kategori', 'jenis']);
      const merekF = this.pickExcelField(normRow, ['merek & tipe', 'merek dan tipe', 'merek', 'merk & tipe', 'model', 'tipe']);
      const lokasiF = this.pickExcelField(normRow, ['lokasi / kebun', 'lokasi', 'kebun', 'unit']);
      const tahunF = this.pickExcelField(normRow, ['tahun perolehan', 'tahun']);
      const statusBrgF = this.pickExcelField(normRow, ['status barang', 'kepemilikan aset', 'entitas barang']);
      const kondisiF = this.pickExcelField(normRow, ['kondisi', 'kondisi / status', 'status kondisi', 'status']);
      const snF = this.pickExcelField(normRow, ['serial number', 'nomor seri', 's/n', 'sn']);
      const macF = this.pickExcelField(normRow, ['mac address', 'mac']);
      const ipF = this.pickExcelField(normRow, ['alamat ip', 'ip address', 'ip']);
      const pemegangF = this.pickExcelField(normRow, ['pemegang', 'pemegang perangkat', 'pic', 'penanggung jawab']);
      const procF = this.pickExcelField(normRow, ['prosesor', 'processor', 'cpu']);
      const ramF = this.pickExcelField(normRow, ['ram', 'memori']);
      const storageF = this.pickExcelField(normRow, ['penyimpanan (hdd / ssd)', 'penyimpanan', 'storage', 'hdd / ssd', 'ssd']);
      const ketF = this.pickExcelField(normRow, ['keterangan teknis', 'keterangan', 'catatan']);

      const allBlank = [kodeF, jenisF, merekF, lokasiF, snF, pemegangF].every(f => !f.text);
      if (allBlank) return;

      const rowNum = idx + 2;
      const kode = cleanPlaceholder(kodeF.text);
      const existing = kode
        ? (existingHw.find(h => String(h.kode || '').trim().toLowerCase() === kode.toLowerCase()) || null)
        : null;
      const jenis = cleanPlaceholder(jenisF.text) || (existing ? existing.jenis || '' : '');
      const merek = cleanPlaceholder(merekF.text) || (existing ? existing.merek || '' : '');
      const locInfo = this.resolveImportedLocation(lokasiF.text, existing ? existing.lokasi || '' : '');
      const lokasi = locInfo.lokasi;

      const fail = reason => {
        items.push({
          rowNum,
          action: 'error',
          reason,
          cols: [kode || '-', jenis || '-', merek || '-', lokasi || '-']
        });
      };

      if (!kode) return fail('Kode Aset wajib diisi');
      const codeKey = kode.toLowerCase();
      if (seenFileCodes.has(codeKey)) return fail('Kode Aset duplikat di dalam file Excel');
      seenFileCodes.add(codeKey);

      const usedInNetwork = existingNet.some(n => String(n.kode || '').trim().toLowerCase() === codeKey);
      if (usedInNetwork) return fail('Kode Aset sudah digunakan di Network & Server');

      if (!jenis) return fail('Jenis Barang wajib diisi');
      if (!merek) return fail('Merek & Tipe wajib diisi');
      if (!lokasi) return fail('Lokasi / Kebun wajib diisi');
      if (locInfo.raw && !locInfo.isKnown) {
        return fail(`Lokasi "${locInfo.raw}" tidak ditemukan di Master Kebun.`);
      }

      if (isUnitEditor) {
        if (!assignedLower.includes(lokasi.toLowerCase())) {
          return fail(`Lokasi "${lokasi}" di luar wilayah akses Anda`);
        }
        if (existing && existing.lokasi && !assignedLower.includes(this.normalizeLocationName(existing.lokasi).toLowerCase())) {
          return fail('Aset terdaftar di luar wilayah akses Anda');
        }
      }

      const rawPemegang = pemegangF.present ? pemegangF.text : (existing ? existing.pemegang || '' : '');
      const isKantor = !rawPemegang || rawPemegang === '-' || rawPemegang.toLowerCase() === 'kantor';
      let tipe_alokasi = isKantor ? 'kantor' : 'individu';
      let pemegang = 'Kantor';
      if (!isKantor) {
        const matchedEmp = existingEmps.find(emp =>
          String(emp.nama || '').trim().toLowerCase() === rawPemegang.toLowerCase()
        );
        pemegang = matchedEmp ? matchedEmp.nama : rawPemegang;
      }

      const status_barang = statusBrgF.present
        ? this.normalizeImportedStatusBarang(statusBrgF.text)
        : (existing ? existing.status_barang || '' : '');
      if (status_barang && !['Ex DPN', 'APN', 'Sewa'].includes(status_barang)) {
        return fail(`Status Barang "${status_barang}" tidak valid (gunakan Ex DPN, APN, atau Sewa)`);
      }

      const status = kondisiF.present
        ? this.normalizeImportedHardwareStatus(kondisiF.text)
        : (existing ? existing.status || 'Baik' : 'Baik');
      const parsedYear = parseInt(cleanPlaceholder(tahunF.text), 10);
      const tahun = Number.isFinite(parsedYear) && parsedYear >= 1990 && parsedYear <= 2100
        ? parsedYear
        : (existing && existing.tahun ? existing.tahun : new Date().getFullYear());
      const sn = snF.present && cleanPlaceholder(snF.text)
        ? cleanPlaceholder(snF.text)
        : (existing ? existing.sn || '-' : '-');
      const rawMac = macF.present ? cleanPlaceholder(macF.text) : (existing ? cleanPlaceholder(existing.mac) : '');
      const mac = rawMac || '-';
      const ip = (ipF.present ? cleanPlaceholder(ipF.text) : (existing ? cleanPlaceholder(existing.ip) : '')) || '';

      const hideSpecs = this.isNonComputerHardwareCategory(jenis);
      const prosesor = hideSpecs
        ? ''
        : (procF.present ? cleanPlaceholder(procF.text) : (existing ? existing.prosesor || '' : ''));
      const ram = hideSpecs
        ? ''
        : (ramF.present ? cleanPlaceholder(ramF.text) : (existing ? existing.ram || '' : ''));
      const penyimpanan = hideSpecs
        ? ''
        : (storageF.present ? cleanPlaceholder(storageF.text) : (existing ? existing.penyimpanan || '' : ''));
      const keterangan_teknis = ketF.present
        ? cleanPlaceholder(ketF.text)
        : (existing ? existing.keterangan_teknis || '' : '');

      const payload = {
        kode,
        jenis,
        merek,
        sn,
        mac,
        ip,
        tipe_alokasi,
        pemegang,
        lokasi,
        status,
        status_barang,
        tahun,
        prosesor,
        ram,
        penyimpanan,
        keterangan_teknis,
        updatedAt: serverTimestamp()
      };

      items.push({
        rowNum,
        action: existing ? 'update' : 'create',
        existingId: existing ? existing.id : '',
        payload,
        reason: existing ? `Perbarui aset (${pemegang})` : `Tambah aset baru (${pemegang})`,
        cols: [payload.kode, payload.jenis, payload.merek, payload.lokasi]
      });
    });

    return {
      target: 'hardware',
      title: 'Pratinjau Impor Excel — Master Barang',
      fileName,
      previewHeaders: ['Baris', 'Status', 'Kode Aset', 'Jenis Barang', 'Merek & Tipe', 'Lokasi / Kebun', 'Keterangan'],
      items
    };
  },

  openExcelImportPreviewModal(plan) {
    this.pendingExcelImport = plan;
    const newCount = plan.items.filter(i => i.action === 'create').length;
    const updateCount = plan.items.filter(i => i.action === 'update').length;
    const errorCount = plan.items.filter(i => i.action === 'error').length;
    const validCount = newCount + updateCount;

    document.getElementById('modal-import-excel-title').textContent = plan.title;
    document.getElementById('modal-import-excel-subtitle').textContent =
      `File: ${plan.fileName} (${plan.items.length} baris terbaca)`;
    document.getElementById('import-count-new').textContent = String(newCount);
    document.getElementById('import-count-update').textContent = String(updateCount);
    document.getElementById('import-count-error').textContent = String(errorCount);

    const thead = document.getElementById('import-preview-thead');
    const tbody = document.getElementById('import-preview-tbody');
    thead.innerHTML = `<tr>${plan.previewHeaders.map(h => `<th>${this.escape(h)}</th>`).join('')}</tr>`;

    tbody.innerHTML = plan.items.map(item => {
      const badgeHtml = item.action === 'create'
        ? '<span class="import-badge import-badge--new">Baru</span>'
        : (item.action === 'update'
            ? '<span class="import-badge import-badge--update">Update</span>'
            : '<span class="import-badge import-badge--error">Error</span>');
      const inlineErrorReason = plan.target === 'karyawan' && item.action === 'error'
        ? `<small class="import-error-reason">${this.escape(item.reason || '')}</small>`
        : '';
      const reasonCell = inlineErrorReason ? '' : this.escape(item.reason || '');
      return `
        <tr>
          <td>${item.rowNum}</td>
          <td class="import-preview-status-cell">${badgeHtml}${inlineErrorReason}</td>
          ${item.cols.map(c => `<td>${this.escape(c)}</td>`).join('')}
          <td>${reasonCell}</td>
        </tr>
      `;
    }).join('');

    const statusEl = document.getElementById('import-excel-status');
    if (statusEl) {
      statusEl.textContent = validCount === 0
        ? 'Tidak ada baris valid untuk diimpor. Periksa pesan error pada tabel di atas.'
        : (errorCount > 0
            ? `${errorCount} baris bermasalah akan dilewati otomatis; ${validCount} baris valid siap diimpor.`
            : `${validCount} baris valid siap diimpor ke database.`);
      statusEl.classList.toggle('error', validCount === 0);
    }

    const confirmBtn = document.getElementById('btn-confirm-import-excel');
    if (confirmBtn) {
      confirmBtn.disabled = validCount === 0;
      confirmBtn.textContent = `Mulai Impor (${validCount})`;
    }

    this.openModal('modal-import-excel');
  },

  async executeExcelImport() {
    if (!this.requireOperationalMutate()) return;
    const plan = this.pendingExcelImport;
    if (!plan || !Array.isArray(plan.items)) return;

    const validItems = plan.items.filter(i => i.action === 'create' || i.action === 'update');
    if (validItems.length === 0) return;

    const confirmBtn = document.getElementById('btn-confirm-import-excel');
    const statusEl = document.getElementById('import-excel-status');
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = 'Mengimpor...';
    }

    try {
      const BATCH_LIMIT = 450;
      for (let i = 0; i < validItems.length; i += BATCH_LIMIT) {
        const batch = writeBatch(db, { throttleMs: 350, retries: 2 });
        validItems.slice(i, i + BATCH_LIMIT).forEach(entry => {
          if (entry.action === 'update' && entry.existingId) {
            batch.update(doc(db, plan.target, entry.existingId), entry.payload);
          } else {
            batch.set(doc(collection(db, plan.target)), entry.payload);
          }
        });
        await batch.commit();
      }

      const createdCount = validItems.filter(i => i.action === 'create').length;
      const updatedCount = validItems.filter(i => i.action === 'update').length;
      const skippedCount = plan.items.filter(i => i.action === 'error').length;

      await this.logActivity(
        'Impor Excel',
        plan.target,
        `${createdCount} baru, ${updatedCount} diperbarui (${plan.fileName})`
      );

      this.pendingExcelImport = null;
      this.closeModal('modal-import-excel');
      this.renderCurrentView();
      this.showToast(
        `Impor selesai: ${createdCount} baru, ${updatedCount} diperbarui${skippedCount > 0 ? `, ${skippedCount} dilewati` : ''}.`
      );
    } catch (err) {
      console.error('Gagal mengeksekusi impor Excel:', err);
      if (statusEl) {
        statusEl.textContent = 'Gagal menyimpan ke database: ' + getUserFacingError(err);
        statusEl.classList.add('error');
      }
      this.showToast('Gagal mengimpor Excel: ' + getUserFacingError(err), 'error');
    } finally {
      if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = 'Mulai Impor';
      }
    }
  },

  exportNetworkCSV() {
    let csv = 'Kode Aset,Nama Perangkat,Kategori,IP Address,MAC Address,Lokasi Penempatan,Status\n';
    State.network.forEach(n => {
      csv += [n.kode, n.nama, n.kategori, n.ip || '-', n.mac || '-', n.lokasi, n.status]
        .map(value => this.csvCell(value)).join(',') + '\n';
    });
    this.downloadCSV('Network_Server_Agrinas.csv', csv);
  },

  exportAuditExcel() {
    if (typeof window.XLSX === 'undefined') {
      this.showToast('Library Excel (SheetJS) belum termuat. Periksa koneksi internet lalu coba lagi.', 'error');
      return;
    }

    const { hardware, network, karyawan, fileSlug } = this.getAuditScopedData();
    const wb = window.XLSX.utils.book_new();
    const dateStr = this.getTodayDate();

    if (this.auditReportTab === 'employees') {
      const employeeHeaders = [
        'No', 'NIK / ID Karyawan', 'Nama Karyawan', 'Jabatan', 'Departemen',
        'Lokasi / Kebun', 'Status Kepegawaian', 'Status Entitas',
        'Status Inventaris IT', 'Aset IT'
      ];
      const employeeRows = this.getAuditEmployeeReportRows(karyawan, hardware, network)
        .map((employee, index) => ({
          No: index + 1,
          'NIK / ID Karyawan': employee.nik,
          'Nama Karyawan': employee.nama,
          Jabatan: employee.jabatan,
          Departemen: employee.departemen,
          'Lokasi / Kebun': employee.lokasi,
          'Status Kepegawaian': employee.statusKepegawaian,
          'Status Entitas': employee.statusEntitas,
          'Status Inventaris IT': employee.statusInventaris,
          'Aset IT': employee.aset
        }));
      const wsEmployees = window.XLSX.utils.json_to_sheet(
        this.sanitizeExcelRows(employeeRows.length ? employeeRows : [{
          No: '-',
          'NIK / ID Karyawan': '-',
          'Nama Karyawan': 'Belum ada data karyawan pada cakupan unit ini.',
          Jabatan: '-',
          Departemen: '-',
          'Lokasi / Kebun': '-',
          'Status Kepegawaian': '-',
          'Status Entitas': '-',
          'Status Inventaris IT': '-',
          'Aset IT': '-'
        }]),
        { header: employeeHeaders }
      );
      wsEmployees['!cols'] = [
        { wch: 5 }, { wch: 20 }, { wch: 28 }, { wch: 24 }, { wch: 22 },
        { wch: 20 }, { wch: 24 }, { wch: 22 }, { wch: 22 }, { wch: 30 }
      ];
      window.XLSX.utils.book_append_sheet(wb, wsEmployees, 'Rekap Karyawan');
      window.XLSX.writeFile(wb, `Laporan_Karyawan_${fileSlug}_${dateStr}.xlsx`);
      this.showToast('Laporan karyawan Excel (.xlsx) berhasil diunduh.');
      return;
    }

    const assetHeaders = [
      'No', 'Kode Aset', 'Nama / Jenis Perangkat', 'Serial Number',
      'Prosesor', 'RAM', 'Storage', 'Penanggung Jawab / Lokasi',
      'Status Barang', 'Status Kondisi'
    ];
    const assetRows = [];
    hardware.forEach((h, idx) => {
      const specs = this.getAuditAssetSpecs(h);
      assetRows.push({
        No: idx + 1,
        'Kode Aset': h.kode || '-',
        'Nama / Jenis Perangkat': `${this.getHardwareCategory(h)} - ${h.merek || ''}`.trim(),
        'Serial Number': h.sn || h.serial_number || '-',
        Prosesor: specs.prosesor,
        RAM: specs.ram,
        Storage: specs.storage,
        'Penanggung Jawab / Lokasi': h.pemegang || this.getHardwareLocation(h) || '-',
        'Status Barang': this.normalizeImportedStatusBarang(h.status_barang) || '-',
        'Status Kondisi': h.status || '-'
      });
    });
    const hwLen = assetRows.length;
    network.forEach((n, idx) => {
      const specs = this.getAuditAssetSpecs(n);
      assetRows.push({
        No: hwLen + idx + 1,
        'Kode Aset': n.kode || '-',
        'Nama / Jenis Perangkat': `${n.kategori || ''} - ${n.nama || ''}`.trim(),
        'Serial Number': n.sn || n.serial_number || '-',
        Prosesor: specs.prosesor,
        RAM: specs.ram,
        Storage: specs.storage,
        'Penanggung Jawab / Lokasi': n.lokasi || '-',
        'Status Barang': this.normalizeImportedStatusBarang(n.status_barang) || '-',
        'Status Kondisi': n.status || '-'
      });
    });

    const wsAssets = window.XLSX.utils.json_to_sheet(
      this.sanitizeExcelRows(assetRows.length ? assetRows : [{
        No: '-',
        'Kode Aset': '-',
        'Nama / Jenis Perangkat': 'Belum ada data aset IT pada cakupan unit ini.',
        'Serial Number': '-',
        Prosesor: '-',
        RAM: '-',
        Storage: '-',
        'Penanggung Jawab / Lokasi': '-',
        'Status Barang': '-',
        'Status Kondisi': '-'
      }]),
      { header: assetHeaders }
    );
    wsAssets['!cols'] = [
      { wch: 5 }, { wch: 18 }, { wch: 32 }, { wch: 22 }, { wch: 22 },
      { wch: 14 }, { wch: 22 }, { wch: 26 }, { wch: 15 }, { wch: 18 }
    ];
    window.XLSX.utils.book_append_sheet(wb, wsAssets, 'Rekap Aset IT');

    window.XLSX.writeFile(wb, `Laporan_Inventaris_Aset_${fileSlug}_${dateStr}.xlsx`);
    this.showToast('Laporan Inventaris Excel (.xlsx) berhasil diunduh.');
  },

  // --- UBAH PASSWORD MANDIRI (SEMUA USER LOGIN) ---
  openChangePasswordModal() {
    if (!State.user) return;
    const form = document.getElementById('form-change-password');
    const status = document.getElementById('change-password-status');
    if (form) form.reset();
    if (status) {
      status.textContent = '';
      status.classList.remove('error');
    }
    this.openModal('modal-change-password');
  },

  async submitChangePassword(e) {
    e.preventDefault();
    if (!State.user || !State.user.email) return;

    const currentPass = document.getElementById('change-password-current').value;
    const newPass = document.getElementById('change-password-new').value;
    const confirmPass = document.getElementById('change-password-confirm').value;
    const status = document.getElementById('change-password-status');
    const submitBtn = document.getElementById('btn-submit-change-password');

    const setStatus = (msg, isErr = true) => {
      if (!status) return;
      status.textContent = msg;
      status.classList.toggle('error', isErr);
    };
    setStatus('', false);

    if (newPass.length < 8) {
      setStatus('Password baru minimal harus terdiri dari 8 karakter.');
      return;
    }
    if (newPass !== confirmPass) {
      setStatus('Konfirmasi password baru tidak cocok.');
      return;
    }
    if (newPass === currentPass) {
      setStatus('Password baru harus berbeda dari password lama.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
    }
    try {
      await updatePassword(State.user, newPass, currentPass);
      this.closeModal('modal-change-password');
      document.getElementById('form-change-password').reset();
      this.showToast('Password akun Anda berhasil diperbarui.');
    } catch (err) {
      console.error('Gagal ubah password mandiri:', err.code || err);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setStatus('Password lama yang Anda masukkan salah.');
      } else if (err.code === 'auth/weak-password') {
        setStatus('Password baru terlalu lemah. Gunakan minimal 8 karakter.');
      } else if (err.code === 'auth/too-many-requests') {
        setStatus('Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat lalu coba lagi.');
      } else {
        setStatus('Gagal mengubah password: ' + getUserFacingError(err));
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Password Baru';
      }
    }
  },

  // --- UBAH FOTO PROFIL (KOMPRESI CANVAS & SIMPAN KE APPWRITE) ---
  isValidAvatarDataUri(photoData) {
    return typeof photoData === 'string' &&
      photoData.length <= 350000 &&
      /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(photoData);
  },

  renderAvatarElement(el, photoData, initial = 'A') {
    if (!el) return;
    const isValidPhoto = this.isValidAvatarDataUri(photoData);
    el.classList.toggle('has-photo', isValidPhoto);
    el.textContent = '';
    if (isValidPhoto) {
      const img = document.createElement('img');
      img.src = photoData;
      img.alt = 'Foto Profil';
      el.appendChild(img);
    } else {
      el.textContent = initial || 'A';
    }
  },

  openAvatarLightbox(photoOverride = '') {
    const src = photoOverride || this.pendingAvatarData || State.userPhotoData;
    if (!this.isValidAvatarDataUri(src)) return;
    const img = document.getElementById('avatar-lightbox-img');
    const caption = document.getElementById('avatar-lightbox-caption');
    const nameEl = document.getElementById('header-user-name');
    if (img) img.src = src;
    if (caption) caption.textContent = nameEl ? nameEl.textContent : 'Foto Profil';
    this.openModal('modal-avatar-lightbox');
  },

  applyAvatarToElements(photoData, initial = State.userAvatarInitial || 'A') {
    this.renderAvatarElement(document.getElementById('header-user-avatar'), photoData, initial);
    this.renderAvatarElement(document.getElementById('info-modal-avatar'), photoData, initial);
  },

  async loadUserProfilePhoto(user = State.user) {
    if (!user || !user.email) return;
    const emailKey = user.email.trim().toLowerCase();
    try {
      const snap = await getDoc(doc(db, 'user_profiles', emailKey));
      if (!State.user || State.user.email.trim().toLowerCase() !== emailKey) return;
      const photoData = snap.exists() && typeof snap.data().photoData === 'string'
        ? snap.data().photoData
        : '';
      State.userPhotoData = photoData;
      this.applyAvatarToElements(photoData, State.userAvatarInitial);
    } catch (err) {
      console.warn('Gagal memuat foto profil:', err.code || err);
    }
  },

  compressAvatarImage(file) {
    return new Promise((resolve, reject) => {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!file || !allowedTypes.includes(file.type)) {
        reject(new Error('Format gambar harus JPG, PNG, atau WebP.'));
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        reject(new Error('Ukuran file gambar terlalu besar (maksimal 10 MB).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File yang dipilih bukan gambar yang valid.'));
        img.onload = () => {
          const targetSize = 400;
          const side = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - side) / 2);
          const sy = Math.floor((img.height - side) / 2);
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  openChangeAvatarModal() {
    if (!State.user || !State.user.email) return;
    this.pendingAvatarData = '';
    const fileInput = document.getElementById('avatar-file-input');
    const status = document.getElementById('change-avatar-status');
    const removeBtn = document.getElementById('btn-remove-avatar');
    const viewFullBtn = document.getElementById('btn-view-full-avatar');
    if (fileInput) fileInput.value = '';
    if (status) {
      status.textContent = '';
      status.classList.remove('error');
    }
    if (removeBtn) removeBtn.disabled = !State.userPhotoData;
    if (viewFullBtn) viewFullBtn.hidden = !State.userPhotoData;
    this.renderAvatarElement(
      document.getElementById('avatar-preview-circle'),
      State.userPhotoData,
      State.userAvatarInitial
    );
    this.openModal('modal-change-avatar');
  },

  async handleAvatarFileChange(e) {
    const file = e.target.files && e.target.files[0];
    const status = document.getElementById('change-avatar-status');
    const setStatus = (msg, isErr = false) => {
      if (!status) return;
      status.textContent = msg;
      status.classList.toggle('error', isErr);
    };
    const viewFullBtn = document.getElementById('btn-view-full-avatar');
    if (!file) {
      this.pendingAvatarData = '';
      this.renderAvatarElement(
        document.getElementById('avatar-preview-circle'),
        State.userPhotoData,
        State.userAvatarInitial
      );
      if (viewFullBtn) viewFullBtn.hidden = !State.userPhotoData;
      setStatus('');
      return;
    }
    try {
      const compressed = await this.compressAvatarImage(file);
      this.pendingAvatarData = compressed;
      this.renderAvatarElement(
        document.getElementById('avatar-preview-circle'),
        compressed,
        State.userAvatarInitial
      );
      if (viewFullBtn) viewFullBtn.hidden = false;
      setStatus('Pratinjau foto siap disimpan.');
    } catch (err) {
      this.pendingAvatarData = '';
      e.target.value = '';
      setStatus(err.message || 'Gagal memproses gambar.', true);
    }
  },

  async saveUserAvatar(e) {
    e.preventDefault();
    if (!State.user || !State.user.email) return;
    const status = document.getElementById('change-avatar-status');
    const saveBtn = document.getElementById('btn-save-avatar');
    const setStatus = (msg, isErr = true) => {
      if (!status) return;
      status.textContent = msg;
      status.classList.toggle('error', isErr);
    };
    if (!this.pendingAvatarData) {
      setStatus('Pilih foto terlebih dahulu sebelum menyimpan.');
      return;
    }
    const emailKey = State.user.email.trim().toLowerCase();
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';
    }
    try {
      await setDoc(doc(db, 'user_profiles', emailKey), {
        photoData: this.pendingAvatarData,
        updatedAt: serverTimestamp()
      }, { merge: true });
      State.userPhotoData = this.pendingAvatarData;
      this.pendingAvatarData = '';
      this.applyAvatarToElements(State.userPhotoData, State.userAvatarInitial);
      this.closeModal('modal-change-avatar');
      this.showToast('Foto profil berhasil diperbarui.');
    } catch (err) {
      console.error('Gagal menyimpan foto profil:', err);
      setStatus('Gagal menyimpan foto profil: ' + getUserFacingError(err));
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Simpan Foto';
      }
    }
  },

  async removeUserAvatar() {
    if (!State.user || !State.user.email) return;
    const status = document.getElementById('change-avatar-status');
    const removeBtn = document.getElementById('btn-remove-avatar');
    const emailKey = State.user.email.trim().toLowerCase();
    if (removeBtn) {
      removeBtn.disabled = true;
      removeBtn.textContent = 'Menghapus...';
    }
    try {
      await setDoc(doc(db, 'user_profiles', emailKey), {
        photoData: '',
        updatedAt: serverTimestamp()
      }, { merge: true });
      State.userPhotoData = '';
      this.pendingAvatarData = '';
      this.applyAvatarToElements('', State.userAvatarInitial);
      this.renderAvatarElement(
        document.getElementById('avatar-preview-circle'),
        '',
        State.userAvatarInitial
      );
      this.closeModal('modal-change-avatar');
      this.showToast('Foto profil dihapus dan dikembalikan ke inisial.');
    } catch (err) {
      console.error('Gagal menghapus foto profil:', err);
      if (status) {
        status.textContent = 'Gagal menghapus foto profil: ' + getUserFacingError(err);
        status.classList.add('error');
      }
    } finally {
      if (removeBtn) {
        removeBtn.disabled = !State.userPhotoData;
        removeBtn.textContent = 'Hapus Foto';
      }
    }
  },

  // --- PENGATURAN (BACKUP, RESTORE & PROFIL APPWRITE) ---
  async saveProfile(e) {
    e.preventDefault();
    if (!this.requireIT() || !State.user) return;

    const newName = document.getElementById('settings-name').value.trim();
    const oldPass = document.getElementById('settings-old-password').value;
    const newPass = document.getElementById('settings-password').value;

    try {
      if (newPass && newPass.length < 8) {
        this.showToast('Kata sandi baru minimal 8 karakter.', 'warning');
        return;
      }
      if (newPass && !oldPass) {
        this.showToast('Masukkan password lama untuk mengganti password.', 'warning');
        return;
      }

      if (newPass) {
        await updatePassword(State.user, newPass, oldPass);
      }
      try {
        await updateProfile(State.user, { displayName: newName });
      } catch (err) {
        if (newPass) {
          this.showToast('Password berhasil diperbarui, tetapi nama belum tersimpan: ' + getUserFacingError(err), 'error');
          return;
        }
        throw err;
      }
      this.updateProfileUI(State.user);
      document.getElementById('settings-old-password').value = '';
      this.showToast(newPass ? 'Nama dan password akun berhasil diperbarui.' : 'Profil akun berhasil diperbarui.');
    } catch (err) {
      if (newPass && (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password')) {
        this.showToast('Password lama yang Anda masukkan salah. Nama tidak diubah.', 'error');
      } else if (err.code === 'auth/requires-recent-login') {
        this.showToast('Demi keamanan, silakan keluar lalu masuk kembali sebelum mengganti kata sandi.', 'warning');
      } else {
        this.showToast('Gagal memperbarui profil: ' + getUserFacingError(err), 'error');
      }
    }
  },

  backupDatabase() {
    if (!this.requireAdmin()) return;
    const pickAll = key => (Array.isArray(Raw[key]) && Raw[key].length ? Raw[key] : (Array.isArray(State[key]) ? State[key] : []));
    const json = JSON.stringify({
      version: '3.0-appwrite',
      exportedAt: new Date().toISOString(),
      karyawan: pickAll('karyawan'),
      hardware: pickAll('hardware'),
      network: pickAll('network'),
      laporan_it: pickAll('laporan_it'),
      kebun: pickAll('kebun'),
      jabatan: pickAll('jabatan')
    }, null, 2);

    const date = new Date().toISOString().slice(0, 10);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Cadangan_Inventaris_Agrinas_${date}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  restoreDatabase() {
    if (!this.requireAdmin()) return;
    const fileInput = document.getElementById('input-restore-file');
    if (!fileInput.files || fileInput.files.length === 0) {
      this.showToast('Pilih file cadangan berformat JSON terlebih dahulu.', 'warning');
      return;
    }

    const file = fileInput.files[0];
    if (!confirm(`Impor data dari file "${file.name}"?\n\nData dengan NIK / kode aset / laporan identik yang sudah ada akan dilewati (tidak ditimpa). Lanjutkan?`)) {
      return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      let importedCount = 0;
      let skippedCount = 0;
      let invalidKeyCount = 0;
      try {
        const data = JSON.parse(e.target.result);
        if (!this.requireAdmin()) return;
        const activeCollections = ['karyawan', 'hardware', 'network', 'laporan_it', 'kebun', 'jabatan'];
        const acceptedKeys = [...activeCollections, 'kendaraan', 'kehadiran'];
        if (!data || typeof data !== 'object' || Array.isArray(data) ||
            !acceptedKeys.some(name => Array.isArray(data[name]))) {
          throw new Error('Struktur file cadangan tidak valid.');
        }

        const norm = value => String(value == null ? '' : value).trim().toLowerCase();
        const assetCodes = new Set([...State.hardware, ...State.network].map(i => norm(i.kode)).filter(Boolean));
        const laporanKey = item => `${norm(item.tanggal)}|${norm(item.lokasi)}|${norm(item.jenis_pekerjaan)}|${norm(item.objek_pekerjaan)}|${norm(item.keluhan)}`;
        const seenKeys = {
          karyawan: new Set(State.karyawan.map(i => norm(i.nik)).filter(Boolean)),
          hardware: assetCodes,
          network: assetCodes,
          laporan_it: new Set((State.laporan_it || []).map(laporanKey)),
          kebun: new Set(State.kebun.map(i => norm(i.kode_kebun)).filter(Boolean)),
          jabatan: new Set(State.jabatan.map(i => norm(i.kode_jabatan)).filter(Boolean))
        };
        const keyOf = (name, item) => {
          if (name === 'karyawan') return norm(item.nik);
          if (name === 'hardware' || name === 'network') return norm(item.kode);
          if (name === 'laporan_it') return laporanKey(item);
          if (name === 'kebun') return norm(item.kode_kebun);
          if (name === 'jabatan') return norm(item.kode_jabatan);
          return '';
        };
        const hasUniqueKey = (name, item) => {
          if (name === 'laporan_it') {
            return Boolean(norm(item.tanggal) && norm(item.objek_pekerjaan));
          }
          return Boolean(keyOf(name, item));
        };

        for (const collectionName of activeCollections) {
          if (!Array.isArray(data[collectionName])) continue;
          if (!isTableConfigured(collectionName)) continue;
          for (const item of data[collectionName]) {
            if (!item || typeof item !== 'object' || Array.isArray(item)) {
              throw new Error('File cadangan berisi data yang tidak valid.');
            }
            const key = keyOf(collectionName, item);
            if (!hasUniqueKey(collectionName, item)) {
              invalidKeyCount += 1;
              continue;
            }
            if (seenKeys[collectionName].has(key)) {
              skippedCount += 1;
              continue;
            }
            seenKeys[collectionName].add(key);
            const record = { ...item };
            delete record.id;
            await addDocWithRetry(collection(db, collectionName), {
              ...record,
              updatedAt: serverTimestamp()
            });
            importedCount += 1;
          }
        }

        fileInput.value = '';
        if (importedCount === 0) {
          if (skippedCount > 0 || invalidKeyCount > 0) {
            const skippedReasons = [];
            if (skippedCount) skippedReasons.push(`${skippedCount} duplikat`);
            if (invalidKeyCount) skippedReasons.push(`${invalidKeyCount} baris tanpa kunci unik`);
            this.showToast(`Tidak ada data baru. ${skippedReasons.join(', ')} dilewati.`, 'warning');
            return;
          }
          throw new Error('File cadangan tidak berisi data untuk dipulihkan.');
        }
        await this.logActivity('Impor', 'data', `${importedCount} data dipulihkan`);
        this.showToast(
          `${importedCount} data berhasil diimpor${skippedCount ? `, ${skippedCount} duplikat dilewati` : ''}${invalidKeyCount ? `, ${invalidKeyCount} baris tanpa kunci unik dilewati` : ''}.`
        );
      } catch (err) {
        fileInput.value = '';
        const partialImport = importedCount
          ? ` ${importedCount} data sempat diimpor sebelum proses terhenti.`
          : '';
        this.showToast('Gagal mengimpor data: ' + getUserFacingError(err) + partialImport, 'error');
      }
    };
    reader.onerror = () => {
      fileInput.value = '';
      this.showToast('File cadangan gagal dibaca.', 'error');
    };
    reader.readAsText(file);
  },

  // --- MODAL UTILITY ---
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
  },

  // --- PENCARIAN LINTAS DATABASE ---
  searchAcrossDatabase(keyword) {
    const k = (keyword || '').toLowerCase().trim();
    const matchedKaryawan = State.karyawan.filter(item =>
      [
        item.nama, item.nik, item.jabatan, item.departemen, item.divisi, this.normalizeLocationName(item.lokasi), item.status_karyawan,
        item.statusInventaris, item.keteranganInventaris,
        item.tanggal_mulai, item.akhir_jabatan, item.status_jabatan
      ].some(value => String(value || '').toLowerCase().includes(k))
    );

    const matchedHardware = State.hardware.filter(item =>
      [
        item.kode, item.jenis, item.merek, item.sn, item.mac, item.pemegang,
        this.normalizeLocationName(item.lokasi), item.status_barang
      ].some(value => String(value || '').toLowerCase().includes(k))
    );

    const matchedNetwork = State.network.filter(item =>
      (item.kode || '').toLowerCase().includes(k) ||
      (item.nama || '').toLowerCase().includes(k) ||
      (item.kategori || '').toLowerCase().includes(k) ||
      (item.ip || '').toLowerCase().includes(k) ||
      (item.mac || '').toLowerCase().includes(k) ||
      (item.lokasi || '').toLowerCase().includes(k)
    );

    const matchedLaporanIt = State.laporan_it.filter(item =>
      [
        item.tanggal,
        this.normalizeLocationName(item.lokasi),
        item.petugas,
        item.jenis_pekerjaan,
        item.objek_pekerjaan,
        item.sumber_request,
        item.keluhan,
        item.tindakan,
        item.status,
        item.keterangan_kendala
      ].some(value => String(value || '').toLowerCase().includes(k))
    );

    return {
      karyawan: matchedKaryawan,
      hardware: matchedHardware,
      network: matchedNetwork,
      laporan_it: matchedLaporanIt,
      total: matchedKaryawan.length + matchedHardware.length + matchedNetwork.length + matchedLaporanIt.length
    };
  },

  renderSearchPopup(results, query) {
    const container = document.getElementById('search-results-content');
    if (results.total === 0) {
      container.innerHTML = `<div class="search-result-empty">Tidak ada hasil untuk "<strong>${this.escape(query)}</strong>".</div>`;
      return;
    }

    let html = '';
    if (results.hardware.length > 0) {
      html += `<div class="search-result-group"><span>Master Barang (${results.hardware.length})</span></div>`;
      results.hardware.slice(0, 4).forEach(h => {
        html += `
          <div class="search-result-item" onclick="app.selectSearchResult('hardware')">
            <div class="item-main">
              <div class="item-title">${this.escape(h.kode)} &bull; ${this.escape(h.merek)}</div>
              <div class="item-sub">Pemegang: ${this.escape(h.pemegang)} | S/N: ${this.escape(h.sn)}</div>
            </div>
            <div>${this.getStatusBadge(h.status)}</div>
          </div>
        `;
      });
    }

    if (results.karyawan.length > 0) {
      html += `<div class="search-result-group"><span>Master Karyawan (${results.karyawan.length})</span></div>`;
      results.karyawan.slice(0, 4).forEach(k => {
        html += `
          <div class="search-result-item" onclick="app.selectSearchResult('karyawan')">
            <div class="item-main">
              <div class="item-title">${this.escape(k.nama)} &bull; <small style="color:var(--text-muted)">${this.escape(k.nik)}</small></div>
              <div class="item-sub">${this.escape(k.jabatan)} &bull; ${this.escape(this.getKaryawanDepartemen(k))} &bull; ${this.escape(this.normalizeLocationName(k.lokasi) || '-')} &bull; ${this.escape(this.getKaryawanStatus(k.status_karyawan))}</div>
            </div>
            <span class="btn btn-outline btn-sm">Lihat</span>
          </div>
        `;
      });
    }

    if (results.network.length > 0) {
      html += `<div class="search-result-group"><span>Network &amp; Server (${results.network.length})</span></div>`;
      results.network.slice(0, 4).forEach(n => {
        html += `
          <div class="search-result-item" onclick="app.selectSearchResult('network')">
            <div class="item-main">
              <div class="item-title">${this.escape(n.kode)} &bull; ${this.escape(n.nama)}</div>
              <div class="item-sub">IP: ${this.escape(n.ip || '-')} &bull; Lokasi: ${this.escape(n.lokasi)}</div>
            </div>
            <div>${this.getStatusBadge(n.status)}</div>
          </div>
        `;
      });
    }

    if (results.laporan_it.length > 0) {
      html += `<div class="search-result-group"><span>Laporan Kerja IT Support (${results.laporan_it.length})</span></div>`;
      results.laporan_it.slice(0, 4).forEach(item => {
        html += `
          <div class="search-result-item" onclick="app.selectSearchResult('laporan-it')">
            <div class="item-main">
              <div class="item-title">${this.escape(item.objek_pekerjaan || '-')} &bull; <small style="color:var(--text-muted)">${this.escape(item.tanggal || '-')}</small></div>
              <div class="item-sub">${this.escape(item.jenis_pekerjaan || '-')} | Lokasi: ${this.escape(this.normalizeLocationName(item.lokasi) || '-')}</div>
            </div>
            <div>${this.getLaporanItStatusBadge(item.status)}</div>
          </div>
        `;
      });
    }

    container.innerHTML = html;
  },

  selectSearchResult(viewId) {
    document.getElementById('search-results-popup').classList.remove('show');
    if (viewId === 'laporan-it') {
      this.laporanItMonthFilter = 'all';
      this.laporanItYearFilter = 'all';
    }
    this.navigateTo(viewId, { keepSearch: true });
  },

  // --- HELPERS ---
  getAuditSignatureValues() {
    const headerNameEl = document.getElementById('header-user-name');
    const defaultAdminName = headerNameEl && headerNameEl.textContent.trim()
      ? headerNameEl.textContent.trim()
      : '-';
    const defaultAdminRole = 'IT Support';
    const defaultCheckerRole = 'Senior Staff IT Infrastruktur';
    const defaultCheckerName = 'Zaenal';
    let savedAdminName = '';
    let savedCheckerName = '';
    let savedManagerName = '';
    let savedAdminRole = '';
    let savedCheckerRole = '';
    let savedManagerRole = '';
    try {
      savedAdminName = (localStorage.getItem(AUDIT_SIGNATURE_ADMIN_KEY) || '').trim();
      savedCheckerName = (localStorage.getItem(AUDIT_SIGNATURE_CHECKER_KEY) || '').trim();
      savedManagerName = (localStorage.getItem(AUDIT_SIGNATURE_MANAGER_KEY) || '').trim();
      savedAdminRole = (localStorage.getItem(AUDIT_SIGNATURE_ADMIN_ROLE_KEY) || '').trim();
      savedCheckerRole = (localStorage.getItem(AUDIT_SIGNATURE_CHECKER_ROLE_KEY) || '').trim();
      savedManagerRole = (localStorage.getItem(AUDIT_SIGNATURE_MANAGER_ROLE_KEY) || '').trim();
    } catch (error) {
      console.error('Gagal membaca penanda tangan dari localStorage:', error);
    }
    return {
      adminRole: savedAdminRole || defaultAdminRole,
      adminName: savedAdminName || defaultAdminName,
      checkerRole: savedCheckerRole || defaultCheckerRole,
      checkerName: savedCheckerName || defaultCheckerName,
      managerRole: savedManagerRole || 'Ka. Bag SDM',
      managerName: savedManagerName || 'Vanliston L.G',
      rawAdminRole: savedAdminRole,
      rawAdminName: savedAdminName,
      rawCheckerRole: savedCheckerRole,
      rawCheckerName: savedCheckerName,
      rawManagerRole: savedManagerRole,
      rawManagerName: savedManagerName
    };
  },

  getLaporanItSignatureValues() {
    const headerNameEl = document.getElementById('header-user-name');
    const fallbackHeaderName = headerNameEl && headerNameEl.textContent.trim()
      ? headerNameEl.textContent.trim()
      : '-';
    const activeCleanName = State.user ? this.getCurrentTechnicianLabel(State.user) : '';
    const defaultAdminName = activeCleanName || fallbackHeaderName || '-';
    const defaultAdminRole = 'IT Support';
    const defaultCheckerRole = 'Senior Staff IT Infrastruktur';
    const defaultCheckerName = '-';
    const defaultManagerRole = 'Ka. Bag SDM';
    const defaultManagerName = 'Vanliston L.G';

    let savedAdminName = '';
    let savedCheckerName = '';
    let savedManagerName = '';
    let savedAdminRole = '';
    let savedCheckerRole = '';
    let savedManagerRole = '';
    try {
      savedAdminName = (localStorage.getItem(LAPORAN_IT_SIGNATURE_ADMIN_KEY) || '').trim();
      savedCheckerName = (localStorage.getItem(LAPORAN_IT_SIGNATURE_CHECKER_KEY) || '').trim();
      savedManagerName = (localStorage.getItem(LAPORAN_IT_SIGNATURE_MANAGER_KEY) || '').trim();
      savedAdminRole = (localStorage.getItem(LAPORAN_IT_SIGNATURE_ADMIN_ROLE_KEY) || '').trim();
      savedCheckerRole = (localStorage.getItem(LAPORAN_IT_SIGNATURE_CHECKER_ROLE_KEY) || '').trim();
      savedManagerRole = (localStorage.getItem(LAPORAN_IT_SIGNATURE_MANAGER_ROLE_KEY) || '').trim();
    } catch (error) {
      console.error('Gagal membaca penandatangan laporan kerja dari localStorage:', error);
    }
    return {
      adminRole: savedAdminRole || defaultAdminRole,
      adminName: savedAdminName || defaultAdminName,
      checkerRole: savedCheckerRole || defaultCheckerRole,
      checkerName: savedCheckerName || defaultCheckerName,
      managerRole: savedManagerRole || defaultManagerRole,
      managerName: savedManagerName || defaultManagerName,
      rawAdminRole: savedAdminRole,
      rawAdminName: savedAdminName,
      rawCheckerRole: savedCheckerRole,
      rawCheckerName: savedCheckerName,
      rawManagerRole: savedManagerRole,
      rawManagerName: savedManagerName
    };
  },

  loadAuditSignatureSettings() {
    const vals = this.getAuditSignatureValues();
    const adminRoleInput = document.getElementById('audit-signature-admin-role');
    const adminInput = document.getElementById('audit-signature-admin');
    const managerRoleInput = document.getElementById('audit-signature-manager-role');
    const managerInput = document.getElementById('audit-signature-manager');
    if (adminRoleInput) adminRoleInput.value = vals.rawAdminRole;
    if (adminInput) adminInput.value = vals.rawAdminName;
    if (managerRoleInput) managerRoleInput.value = vals.rawManagerRole;
    if (managerInput) managerInput.value = vals.rawManagerName;
    this.updateReportSignatureNames();
  },

  normalizeItSupportPhone(value) {
    const raw = String(value || '').trim();
    if (!raw || raw.toUpperCase() === DEFAULT_IT_SUPPORT_PHONE) {
      return DEFAULT_IT_SUPPORT_PHONE;
    }

    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
    else if (digits.startsWith('8')) digits = `62${digits}`;
    return digits || DEFAULT_IT_SUPPORT_PHONE;
  },

  applyItSupportPhone(value) {
    State.itSupportPhone = this.normalizeItSupportPhone(value);
    const input = document.getElementById('it-support-phone');
    if (input && document.activeElement !== input) {
      input.value = State.itSupportPhone;
    }
    this.updatePublicQrReportLink();
  },

  setItSupportSettingsStatus(message, isError = false) {
    const status = document.getElementById('it-support-settings-status');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
  },

  async saveItSupportSettings(e) {
    e.preventDefault();
    if (!this.requireAdmin()) return;

    const input = document.getElementById('it-support-phone');
    const phone = this.normalizeItSupportPhone(input.value);
    if (phone !== DEFAULT_IT_SUPPORT_PHONE && !/^62\d{8,13}$/.test(phone)) {
      this.setItSupportSettingsStatus('Masukkan nomor WhatsApp valid dengan kode negara, contoh 6282138098917.', true);
      input.focus();
      return;
    }

    try {
      await setDoc(doc(db, 'settings', 'it_support'), {
        whatsappNumber: phone,
        updatedAt: serverTimestamp()
      }, { merge: true });
      input.value = phone;
      this.applyItSupportPhone(phone);
      this.setItSupportSettingsStatus('Nomor WhatsApp IT Support berhasil disimpan.');
      this.showToast('Nomor WhatsApp IT Support berhasil diperbarui.');
    } catch (error) {
      console.error('Gagal menyimpan nomor WhatsApp IT Support:', error);
      this.setItSupportSettingsStatus(`Gagal menyimpan nomor WhatsApp: ${getUserFacingError(error)}`, true);
      this.showToast('Gagal menyimpan nomor WhatsApp IT Support: ' + getUserFacingError(error), 'error');
    }
  },

  persistAuditSignatures({ adminRole, adminName, checkerRole, checkerName, managerRole, managerName }) {
    try {
      const setOrRemove = (key, value) => {
        const cleaned = String(value || '').trim();
        if (cleaned) localStorage.setItem(key, cleaned);
        else localStorage.removeItem(key);
      };
      setOrRemove(AUDIT_SIGNATURE_ADMIN_ROLE_KEY, adminRole);
      setOrRemove(AUDIT_SIGNATURE_ADMIN_KEY, adminName);
      if (checkerRole !== undefined) setOrRemove(AUDIT_SIGNATURE_CHECKER_ROLE_KEY, checkerRole);
      if (checkerName !== undefined) setOrRemove(AUDIT_SIGNATURE_CHECKER_KEY, checkerName);
      setOrRemove(AUDIT_SIGNATURE_MANAGER_ROLE_KEY, managerRole);
      setOrRemove(AUDIT_SIGNATURE_MANAGER_KEY, managerName);
      this.loadAuditSignatureSettings();
      this.showToast('Penandatangan Laporan Inventaris berhasil disimpan.');
      return true;
    } catch (error) {
      console.error('Gagal menyimpan penanda tangan laporan:', error);
      this.showToast('Penanda tangan tidak dapat disimpan di browser ini.', 'error');
      return false;
    }
  },

  persistLaporanItSignatures({ adminRole, adminName, checkerRole, checkerName, managerRole, managerName }) {
    try {
      const setOrRemove = (key, value) => {
        const cleaned = String(value || '').trim();
        if (cleaned) localStorage.setItem(key, cleaned);
        else localStorage.removeItem(key);
      };
      setOrRemove(LAPORAN_IT_SIGNATURE_ADMIN_ROLE_KEY, adminRole);
      setOrRemove(LAPORAN_IT_SIGNATURE_ADMIN_KEY, adminName);
      setOrRemove(LAPORAN_IT_SIGNATURE_CHECKER_ROLE_KEY, checkerRole);
      setOrRemove(LAPORAN_IT_SIGNATURE_CHECKER_KEY, checkerName);
      setOrRemove(LAPORAN_IT_SIGNATURE_MANAGER_ROLE_KEY, managerRole);
      setOrRemove(LAPORAN_IT_SIGNATURE_MANAGER_KEY, managerName);
      this.updateReportSignatureNames();
      this.showToast('Penandatangan Rekap Laporan Kerja berhasil disimpan.');
      return true;
    } catch (error) {
      console.error('Gagal menyimpan penandatangan laporan kerja:', error);
      this.showToast('Penandatangan tidak dapat disimpan di browser ini.', 'error');
      return false;
    }
  },

  saveAuditSignatures(e) {
    e.preventDefault();
    if (!this.canMutateOperationalData()) {
      this.showToast('Akun Lihat Saja tidak memiliki akses mengubah penandatangan.', 'warning');
      return;
    }
    this.persistAuditSignatures({
      adminRole: document.getElementById('audit-signature-admin-role')?.value || '',
      adminName: document.getElementById('audit-signature-admin')?.value || '',
      managerRole: document.getElementById('audit-signature-manager-role')?.value || '',
      managerName: document.getElementById('audit-signature-manager')?.value || ''
    });
  },

  openAuditSignatureModal(scope = 'audit') {
    if (!this.canMutateOperationalData()) {
      this.showToast('Akun Lihat Saja hanya dapat melihat, mencetak, dan mengekspor laporan.', 'warning');
      return;
    }
    const isLaporanItScope = scope === 'rekap-laporan-it' || scope === 'laporan-it';
    this.signatureModalScope = isLaporanItScope ? 'rekap-laporan-it' : 'audit';
    const vals = isLaporanItScope ? this.getLaporanItSignatureValues() : this.getAuditSignatureValues();
    const titleEl = document.getElementById('modal-audit-signatures-title');
    if (titleEl) {
      titleEl.textContent = isLaporanItScope
        ? 'Ubah Penandatangan Rekap Laporan Kerja'
        : 'Ubah Penandatangan Laporan Inventaris';
    }

    const checkerRoleGroup = document.getElementById('modal-sign-checker-role-group');
    const checkerNameGroup = document.getElementById('modal-sign-checker-name-group');
    if (checkerRoleGroup) checkerRoleGroup.hidden = false;
    if (checkerNameGroup) checkerNameGroup.hidden = false;

    const adminRoleEl = document.getElementById('modal-sign-admin-role');
    const adminNameEl = document.getElementById('modal-sign-admin-name');
    const checkerRoleEl = document.getElementById('modal-sign-checker-role');
    const checkerNameEl = document.getElementById('modal-sign-checker-name');
    const managerRoleEl = document.getElementById('modal-sign-manager-role');
    const managerNameEl = document.getElementById('modal-sign-manager-name');

    if (adminRoleEl) {
      adminRoleEl.placeholder = 'Default: IT Support';
      adminRoleEl.value = vals.adminRole;
    }
    if (adminNameEl) {
      adminNameEl.value = vals.adminName === '-' ? '' : vals.adminName;
    }
    if (checkerRoleEl) {
      checkerRoleEl.placeholder = 'Default: Senior Staff IT Infrastruktur';
      checkerRoleEl.value = vals.checkerRole || 'Senior Staff IT Infrastruktur';
    }
    if (checkerNameEl) {
      checkerNameEl.placeholder = 'Default: Zaenal';
      checkerNameEl.value = vals.checkerName && vals.checkerName !== '-' ? vals.checkerName : '';
    }
    if (managerRoleEl) {
      managerRoleEl.placeholder = 'Default: Ka. Bag SDM';
      managerRoleEl.value = vals.managerRole;
    }
    if (managerNameEl) {
      managerNameEl.placeholder = 'Default: Vanliston L.G';
      managerNameEl.value = vals.managerName === '-' ? '' : vals.managerName;
    }
    this.openModal('modal-audit-signatures');
  },

  saveAuditSignatureModal(e) {
    e.preventDefault();
    if (!this.canMutateOperationalData()) {
      this.showToast('Akun Lihat Saja tidak memiliki akses mengubah penandatangan.', 'warning');
      return;
    }
    const payload = {
      adminRole: document.getElementById('modal-sign-admin-role')?.value || '',
      adminName: document.getElementById('modal-sign-admin-name')?.value || '',
      checkerRole: document.getElementById('modal-sign-checker-role')?.value || '',
      checkerName: document.getElementById('modal-sign-checker-name')?.value || '',
      managerRole: document.getElementById('modal-sign-manager-role')?.value || '',
      managerName: document.getElementById('modal-sign-manager-name')?.value || ''
    };
    const ok = this.signatureModalScope === 'rekap-laporan-it'
      ? this.persistLaporanItSignatures(payload)
      : this.persistAuditSignatures(payload);
    if (ok) this.closeModal('modal-audit-signatures');
  },

  updateReportSignatureNames() {
    const auditVals = this.getAuditSignatureValues();
    const setById = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setById('sign-admin-role', auditVals.adminRole);
    setById('sign-admin-name', auditVals.adminName);
    setById('sign-checker-role', auditVals.checkerRole);
    setById('sign-checker-name', auditVals.checkerName);
    setById('sign-manager-role', auditVals.managerRole);
    setById('sign-manager-name', auditVals.managerName);

    const laporanVals = this.getLaporanItSignatureValues();
    ['laporan-sign-admin-role', 'rekap-sign-admin-role'].forEach(id => setById(id, laporanVals.adminRole));
    ['laporan-sign-admin-name', 'rekap-sign-admin-name'].forEach(id => setById(id, laporanVals.adminName));
    ['laporan-sign-checker-role', 'rekap-sign-checker-role'].forEach(id => setById(id, laporanVals.checkerRole));
    ['laporan-sign-checker-name', 'rekap-sign-checker-name'].forEach(id => setById(id, laporanVals.checkerName));
    ['laporan-sign-manager-role', 'rekap-sign-manager-role'].forEach(id => setById(id, laporanVals.managerRole));
    ['laporan-sign-manager-name', 'rekap-sign-manager-name'].forEach(id => setById(id, laporanVals.managerName));
  },

  async logActivity(action, collectionName, itemName) {
    if (!this.canMutateOperationalData() || !State.user) return;
    try {
      await addDoc(collection(db, 'activity_logs'), {
        timestamp: Date.now(),
        actor: (State.user && State.user.email) || ADMIN_EMAIL,
        action,
        collection: collectionName,
        item: itemName
      });
    } catch (error) {
      console.error('Gagal menyimpan log aktivitas:', error);
    }
  },

  updateHeaderDate() {
    if (this.isPrinting) return;
    const now = new Date();
    const currentYear = String(now.getFullYear());
    const copyrightYearEl = document.getElementById('sidebar-copyright-year');
    if (copyrightYearEl) copyrightYearEl.textContent = currentYear;

    const hwYearInput = document.getElementById('hardware-tahun');
    if (hwYearInput) {
      hwYearInput.placeholder = currentYear;
      hwYearInput.max = String(Math.max(2035, now.getFullYear() + 1));
    }

    const dateElement = document.getElementById('header-current-date');
    if (!dateElement) return;
    dateElement.textContent = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(now);
  },

  toTimestampDate(value) {
    if (value == null || value === '') return null;
    const date = value && typeof value.toDate === 'function'
      ? value.toDate()
      : value instanceof Date
        ? value
        : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  },

  renderDataUpdateStamp() {
    const element = document.querySelector('.data-update-stamp');
    if (!element) return;

    const records = [
      ...State.karyawan,
      ...State.hardware,
      ...State.network,
      ...State.laporan_it
    ];
    const dates = records
      .map(record => this.toTimestampDate(record.updatedAt))
      .filter(Boolean);
    dates.push(...State.activityLogs
      .map(log => this.toTimestampDate(log.timestamp))
      .filter(Boolean));

    if (dates.length === 0) {
      element.textContent = 'Pembaruan data terakhir: Belum ada catatan.';
      delete element.dataset.updatedAt;
      return;
    }

    const latest = new Date(Math.max(...dates.map(date => date.getTime())));
    element.textContent = `Pembaruan data terakhir: ${latest.toLocaleString('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short'
    })}`;
    element.dataset.updatedAt = latest.toISOString();
  },

  getTodayDate() {
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  },

  formatDate(date) {
    if (!date) return '';
    const parsedDate = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsedDate.getTime())
      ? this.escape(date)
      : parsedDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  getTenureSummary(karyawan) {
    const status = this.getEmploymentStatusLabel(karyawan.status_jabatan);
    if (!karyawan.akhir_jabatan) {
      if (status === 'Karyawan Tetap') return 'Tetap (Belum diatur tanggal pensiun)';
      if (status === 'Pensiun') return 'Tanggal pensiun belum diatur';
      return 'Tanggal akhir masa kerja belum diatur';
    }

    const today = new Date(`${this.getTodayDate()}T00:00:00`);
    const endDate = new Date(`${karyawan.akhir_jabatan}T00:00:00`);
    if (Number.isNaN(endDate.getTime())) return 'Tanggal akhir tidak valid';
    const daysRemaining = Math.round((endDate.getTime() - today.getTime()) / 86400000);
    const endDateLabel = this.formatDate(karyawan.akhir_jabatan);
    if (daysRemaining < 0) {
      const endedLabel = status === 'Pensiun' ? `Pensiun sejak ${endDateLabel}` : `Masa kerja berakhir ${endDateLabel}`;
      return `${endedLabel} (${Math.abs(daysRemaining)} hari lalu)`;
    }
    if (daysRemaining === 0) return 'Berakhir hari ini';

    const sixMonthsLater = new Date(today);
    sixMonthsLater.setDate(1);
    sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
    const lastDayOfMonth = new Date(
      sixMonthsLater.getFullYear(),
      sixMonthsLater.getMonth() + 1,
      0
    ).getDate();
    sixMonthsLater.setDate(Math.min(today.getDate(), lastDayOfMonth));

    const warning = endDate < sixMonthsLater ? ' • Peringatan: sisa waktu kurang dari 6 bulan' : '';
    return `Sisa masa kerja ${daysRemaining} hari${warning}`;
  },

  getEmploymentStatusLabel(status) {
    if (status === 'Kontrak (PKWT)') return 'Karyawan Kontrak (PKWT)';
    if (status === 'Selesai / Pensiun') return 'Pensiun';
    return status || 'Karyawan Tetap';
  },

  getEmploymentBadge(status) {
    const value = this.getEmploymentStatusLabel(status);
    let style = 'badge-success';
    if (value === 'Karyawan Kontrak (PKWT)' || value === 'Mendekati Pensiun' || value === 'Masa Percobaan') {
      style = 'badge-warning';
    }
    if (value === 'Pensiun') style = 'badge-danger';
    return `<span class="badge ${style}">${this.escape(value)}</span>`;
  },

  getStatusBadge(status) {
    const s = (status || '').toLowerCase();
    if (s === 'aktif' || s === 'online' || s === 'baik') return `<span class="badge-status active">${this.escape(status)}</span>`;
    if (s === 'perlu servis' || s === 'maintenance' || s === 'sedang diperbaiki') return `<span class="badge-status service">${this.escape(status)}</span>`;
    if (s === 'rusak' || s === 'offline') return `<span class="badge-status broken">${this.escape(status)}</span>`;
    return `<span class="badge">${this.escape(status)}</span>`;
  },

  getInventoryConditionBadge(status) {
    const value = String(status || '').toLowerCase();
    const label = ['aktif', 'online', 'baik'].includes(value)
      ? 'Baik'
      : (['perlu servis', 'maintenance', 'sedang diperbaiki'].includes(value)
        ? 'Sedang Diperbaiki'
        : (['rusak', 'offline'].includes(value) ? 'Rusak' : (status || '-')));
    return this.getStatusBadge(label);
  },

  actionIcon(name) {
    const shapes = {
      edit: '<path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"></path>',
      delete: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"></path>',
      eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle>',
      qr: '<rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><path d="M14 14h3v3h-3zM20 14v2M14 20h2M20 19v2"></path>',
      chevron: '<path d="m6 9 6 6 6-6"></path>'
    };
    return `<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
  },

  escape(text) {
    if (text === null || text === undefined) return '';
    return String(text).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  },

  // --- EVENT BINDING ---
  bindEvents() {
    if (this._eventsBound) return;
    this._eventsBound = true;
    document.getElementById('form-login').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const pass = document.getElementById('login-password').value;
      this.login(email, pass);
    });

    document.getElementById('btn-toggle-password').addEventListener('click', (e) => {
      const button = e.currentTarget;
      const password = document.getElementById('login-password');
      const isVisible = password.type === 'password';
      password.type = isVisible ? 'text' : 'password';
      button.classList.toggle('password-visible', isVisible);
      button.setAttribute('aria-pressed', String(isVisible));
      button.setAttribute('aria-label', isVisible ? 'Sembunyikan password' : 'Tampilkan password');
    });

    // Animasi sapuan diagonal halaman login <-> Informasi Akses & QR
    const loginCard = document.getElementById('login-card');
    const btnShowAccessInfo = document.getElementById('btn-show-access-info');
    const btnBackToLogin = document.getElementById('btn-back-to-login');
    if (loginCard && btnShowAccessInfo && btnBackToLogin) {
      btnShowAccessInfo.addEventListener('click', () => loginCard.classList.add('show-info'));
      btnBackToLogin.addEventListener('click', () => loginCard.classList.remove('show-info'));
    }

    document.getElementById('form-admin-access').addEventListener('submit', (e) => this.addAdminEmail(e));
    document.getElementById('form-edit-access').addEventListener('submit', (e) => this.addEditEmail(e));
    document.getElementById('edit-email-list').addEventListener('click', (e) => {
      const removeButton = e.target.closest('[data-remove-edit]');
      if (removeButton) this.removeEditEmail(removeButton.dataset.removeEdit);
    });
    document.getElementById('form-kebun-user').addEventListener('submit', (e) => this.addKebunUser(e));
    document.getElementById('kebun-user-list').addEventListener('click', (e) => {
      const editButton = e.target.closest('[data-edit-kebun-user]');
      if (editButton) {
        this.editKebunUser(editButton.dataset.editKebunUser);
        return;
      }
      const removeButton = e.target.closest('[data-remove-kebun-user]');
      if (removeButton) this.removeKebunUser(removeButton.dataset.removeKebunUser);
    });
    document.getElementById('admin-email-list').addEventListener('click', (e) => {
      const removeButton = e.target.closest('[data-remove-admin]');
      if (removeButton) this.removeAdminEmail(removeButton.dataset.removeAdmin);
    });

    const trigger = document.getElementById('user-profile-trigger');
    const dropdown = document.getElementById('user-dropdown');
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
    });
    window.addEventListener('click', () => dropdown.classList.remove('show'));

    document.getElementById('btn-open-user-info').addEventListener('click', () => this.openModal('modal-user-info'));
    document.getElementById('btn-open-change-avatar').addEventListener('click', () => this.openChangeAvatarModal());
    document.getElementById('btn-open-change-password').addEventListener('click', () => this.openChangePasswordModal());
    document.getElementById('btn-nav-settings').addEventListener('click', () => this.navigateTo('pengaturan'));
    document.getElementById('btn-logout').addEventListener('click', () => this.logout());

    const mobileNavToggle = document.getElementById('btn-sidebar-toggle');
    const mobileNavBackdrop = document.getElementById('mobile-nav-backdrop');
    const closeMobileNav = () => {
      document.body.classList.remove('mobile-nav-open');
      mobileNavToggle.setAttribute('aria-expanded', 'false');
      mobileNavToggle.setAttribute('aria-label', 'Buka menu navigasi');
    };
    mobileNavToggle.addEventListener('click', () => {
      const isOpen = document.body.classList.toggle('mobile-nav-open');
      mobileNavToggle.setAttribute('aria-expanded', String(isOpen));
      mobileNavToggle.setAttribute('aria-label', isOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    });
    mobileNavBackdrop.addEventListener('click', closeMobileNav);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileNav();
    });
    document.getElementById('btn-close-public-qr').addEventListener('click', () => this.closePublicQr());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('public-qr-overlay').hidden) {
        this.closePublicQr();
      }
    });

    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (link.dataset.view) {
          this.navigateTo(link.dataset.view);
          closeMobileNav();
        }
      });
    });

    const searchInput = document.getElementById('global-search-input');
    const searchPopup = document.getElementById('search-results-popup');

    const performLiveSearch = () => {
      const val = searchInput.value.trim();
      this.globalKeyword = val;
      this.renderCurrentView();

      if (val.length >= 1) {
        const results = this.searchAcrossDatabase(val);
        this.renderSearchPopup(results, val);
        searchPopup.classList.add('show');
      } else {
        searchPopup.classList.remove('show');
      }
    };

    searchInput.addEventListener('input', performLiveSearch);
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim().length >= 1) performLiveSearch();
    });

    document.getElementById('btn-global-search').addEventListener('click', () => {
      const val = searchInput.value.trim();
      if (!val) return;
      this.globalKeyword = val;
      const results = this.searchAcrossDatabase(val);
      if (results.hardware.length > 0) this.navigateTo('hardware', { keepSearch: true });
      else if (results.karyawan.length > 0) this.navigateTo('karyawan', { keepSearch: true });
      else if (results.network.length > 0) this.navigateTo('network', { keepSearch: true });
      else if (results.laporan_it.length > 0) {
        this.laporanItMonthFilter = 'all';
        this.laporanItYearFilter = 'all';
        this.navigateTo('laporan-it', { keepSearch: true });
      }
      else this.renderCurrentView();
      searchPopup.classList.remove('show');
    });

    window.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box-wrapper')) searchPopup.classList.remove('show');
      if (!e.target.closest('.inventory-dropdown-wrap') && (this.inventoryLocationListOpen || this.inventoryAllocationListOpen || this.auditLocationListOpen)) {
        this.inventoryLocationListOpen = false;
        this.inventoryAllocationListOpen = false;
        this.auditLocationListOpen = false;
        this.renderInventoryLocationTabs();
        this.renderInventoryAllocationTabs();
        this.renderAuditLocationTabs();
      }
    });

    const hwCatSelect = document.getElementById('hardware-category-filter');
    if (hwCatSelect) {
      hwCatSelect.addEventListener('change', (e) => {
        this.hardwareFilter = e.target.value;
        this.renderHardwareTable();
      });
    }

    const netTabs = document.querySelectorAll('#network-filter-tabs .filter-tab');
    netTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        netTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.networkFilter = tab.dataset.filter;
        this.renderNetworkTable();
      });
    });

    document.getElementById('hardware-status-filter').addEventListener('change', (e) => {
      this.hardwareStatusFilter = e.target.value;
      this.renderHardwareTable();
    });
    const hwLocSelect = document.getElementById('hardware-location-filter');
    if (hwLocSelect) {
      hwLocSelect.addEventListener('change', (e) => {
        this.hardwareLocationFilter = e.target.value;
        this.renderHardwareTable();
      });
    }
    document.getElementById('inventory-search-input').addEventListener('input', (e) => {
      this.inventorySearchQuery = e.target.value;
      this.updateInventorySearchClearButton();
      this.renderDataInventarisTable();
    });
    document.getElementById('btn-clear-inventory-search').addEventListener('click', () => {
      const invInput = document.getElementById('inventory-search-input');
      this.inventorySearchQuery = '';
      if (invInput) {
        invInput.value = '';
        invInput.focus();
      }
      this.updateInventorySearchClearButton();
      this.renderDataInventarisTable();
    });
    document.getElementById('inventory-category-filter').addEventListener('change', (e) => {
      this.inventoryCategoryFilter = e.target.value;
      this.renderDataInventarisTable();
    });
    document.getElementById('network-status-filter').addEventListener('change', (e) => {
      this.networkStatusFilter = e.target.value;
      this.renderNetworkTable();
    });

    document.getElementById('hardware-jenis').addEventListener('change', (e) => {
      this.updateMacPlaceholder(e.target.value);
      this.updateHardwareSpecsVisibility(e.target.value);
    });
    document.getElementById('hardware-tipe-alokasi').addEventListener('change', (e) => {
      this.updateHardwareAllocationUI(e.target.value);
      this.populateJabatanDropdown(''); // Reset jabatan saat ganti tipe
    });
    const hwPemegangSelect = document.getElementById('hardware-pemegang');
    if (hwPemegangSelect) {
      hwPemegangSelect.addEventListener('change', (e) => {
        const lokasiSelect = document.getElementById('hardware-lokasi');
        if (!lokasiSelect || lokasiSelect.value) return;
        const empList = Raw.karyawan.length ? Raw.karyawan : State.karyawan;
        const emp = empList.find(k =>
          String(k.nama || '').trim().toLowerCase() === String(e.target.value || '').trim().toLowerCase()
        );
        const empLoc = emp && emp.lokasi ? this.normalizeLocationName(emp.lokasi) : '';
        if (empLoc && Array.from(lokasiSelect.options).some(opt => opt.value === empLoc)) {
          lokasiSelect.value = empLoc;
        }
      });
    }

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal(btn.dataset.close));
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal && modal.dataset.lockOutside !== 'true') {
          modal.classList.remove('active');
        }
      });
    });

    document.getElementById('btn-switch-unit').addEventListener('click', () => {
      this.openUnitSelectorModal(false);
    });

    document.getElementById('modal-select-unit').addEventListener('click', (e) => {
      const catBtn = e.target.closest('[data-unit-category]');
      if (catBtn) {
        this.renderITUnitCategoryOptions(catBtn.dataset.unitCategory);
        document.querySelectorAll('#modal-select-unit .unit-option-card').forEach(card => {
          card.classList.toggle('is-selected', card === catBtn);
        });
        return;
      }
      const userUnitBtn = e.target.closest('[data-user-unit]');
      if (userUnitBtn) {
        this.applyUserSelectedUnit(userUnitBtn.dataset.userUnit);
        return;
      }
      const directBtn = e.target.closest('[data-unit-direct]');
      if (directBtn) {
        this.applyITSelectedUnit(directBtn.dataset.unitDirect);
      }
    });

    document.getElementById('jabatan-search-input').addEventListener('input', (e) => {
      this.jabatanSearchQuery = e.target.value;
      this.renderJabatanTable();
    });

    document.getElementById('table-jabatan-body').addEventListener('click', (e) => {
      const button = e.target.closest('[data-jabatan-action]');
      if (!button) return;
      const { id } = button.dataset;
      const action = button.dataset.jabatanAction;
      if (action === 'edit') this.editJabatan(id);
      if (action === 'delete') this.deleteJabatan(id);
    });

    document.getElementById('table-hardware-body').addEventListener('click', (e) => {
      const button = e.target.closest('[data-hardware-action]');
      if (!button) return;
      const { id } = button.dataset;
      const action = button.dataset.hardwareAction;
      if (action === 'toggle') {
        if (this.expandedHardwareIds.has(id)) this.expandedHardwareIds.delete(id);
        else this.expandedHardwareIds.add(id);
        this.renderHardwareTable();
        return;
      }
      if (action === 'edit') this.editHardware(id);
      if (action === 'delete') {
        const item = State.hardware.find(hardware => hardware.id === id);
        if (item) this.deleteHardware(id, item.kode);
      }
      if (action === 'qr') this.openAssetQr('hardware', id);
    });

    document.getElementById('table-network-body').addEventListener('click', (e) => {
      const button = e.target.closest('[data-network-action]');
      if (!button) return;
      const { id } = button.dataset;
      const action = button.dataset.networkAction;
      if (action === 'edit') this.editNetwork(id);
      if (action === 'delete') {
        const item = State.network.find(network => network.id === id);
        if (item) this.deleteNetwork(id, item.kode);
      }
      if (action === 'qr') this.openAssetQr('network', id);
    });

    document.getElementById('table-kebun-body').addEventListener('click', (e) => {
      const button = e.target.closest('[data-kebun-action="edit"], [data-kebun-action="delete"]');
      if (button) {
        const { id } = button.dataset;
        const action = button.dataset.kebunAction;
        if (action === 'edit') this.editKebun(id);
        if (action === 'delete') this.deleteKebun(id);
        return;
      }
      const openTarget = e.target.closest('[data-kebun-action="open-inventaris"], tr[data-kebun-nama]');
      if (openTarget && openTarget.dataset.kebunNama) {
        this.openInventarisForKebun(openTarget.dataset.kebunNama);
      }
    });

    const auditLocTabs = document.getElementById('audit-location-tabs');
    if (auditLocTabs) {
      auditLocTabs.addEventListener('click', (e) => {
        const isSingleLocked = State.assignedKebuns.length === 1;
        const toggle = e.target.closest('[data-audit-location-toggle]');
        if (toggle && !isSingleLocked) {
          e.stopPropagation();
          this.auditLocationListOpen = !this.auditLocationListOpen;
          this.inventoryLocationListOpen = false;
          this.inventoryAllocationListOpen = false;
          this.renderAuditLocationTabs();
          return;
        }
        const tab = e.target.closest('[data-audit-location]');
        if (!tab || isSingleLocked) return;
        const rawChosen = tab.dataset.auditLocation;
        this.auditLocationFilter = this.getItSupportAreaById(rawChosen)
          ? rawChosen
          : this.normalizeLocationName(rawChosen);
        this.auditLocationListOpen = false;
        this.renderAuditReport();
      });
    }

    const auditReportTabs = document.getElementById('audit-report-tabs');
    if (auditReportTabs) {
      auditReportTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-audit-report-tab]');
        if (tab) this.setAuditReportTab(tab.dataset.auditReportTab);
      });
      auditReportTabs.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const tabs = Array.from(auditReportTabs.querySelectorAll('[data-audit-report-tab]'));
        const currentIndex = tabs.indexOf(document.activeElement);
        if (currentIndex < 0) return;
        e.preventDefault();
        const direction = e.key === 'ArrowRight' ? 1 : -1;
        const nextTab = tabs[(currentIndex + direction + tabs.length) % tabs.length];
        nextTab.focus();
        this.setAuditReportTab(nextTab.dataset.auditReportTab);
      });
    }

    document.getElementById('inventory-location-tabs').addEventListener('click', (e) => {
      const isSingleLocked = State.assignedKebuns.length === 1;
      const toggle = e.target.closest('[data-location-toggle]');
      if (toggle && !isSingleLocked) {
        e.stopPropagation();
        this.inventoryLocationListOpen = !this.inventoryLocationListOpen;
        this.inventoryAllocationListOpen = false;
        this.renderInventoryLocationTabs();
        this.renderInventoryAllocationTabs();
        return;
      }
      const tab = e.target.closest('[data-location]');
      if (!tab || isSingleLocked) return;
      const chosen = this.normalizeLocationName(tab.dataset.location);
      this.inventoryLocationFilter = chosen;
      this.inventoryLocationListOpen = false;
      if (State.assignedKebuns.length > 1) {
        State.selectedUserUnit = chosen === 'all' ? '' : chosen;
        this.updateHeaderUnitIndicator(false);
        this.applyDataScope();
      }
      this.renderDataInventarisTable();
    });

    document.getElementById('inventory-allocation-tabs').addEventListener('click', (e) => {
      const toggle = e.target.closest('[data-allocation-toggle]');
      if (toggle) {
        e.stopPropagation();
        this.inventoryAllocationListOpen = !this.inventoryAllocationListOpen;
        this.inventoryLocationListOpen = false;
        this.renderInventoryLocationTabs();
        this.renderInventoryAllocationTabs();
        return;
      }
      const tab = e.target.closest('[data-allocation]');
      if (!tab) return;
      this.inventoryAllocationFilter = tab.dataset.allocation;
      this.inventoryAllocationListOpen = false;
      this.renderDataInventarisTable();
    });

    document.getElementById('table-inventaris-people-body').addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('[data-inventory-action="delete"]');
      if (deleteBtn) {
        this.deleteHardware(deleteBtn.dataset.id);
        return;
      }
      const viewBtn = e.target.closest('[data-inventory-action="view"]');
      if (viewBtn) {
        this.openInventoryDetail(viewBtn.dataset.id);
        return;
      }
      const toggleBtn = e.target.closest('[data-inventory-person-toggle]');
      if (!toggleBtn) return;
      const empId = toggleBtn.dataset.inventoryPersonToggle;
      if (this.expandedInventoryEmployeeIds.has(empId)) {
        this.expandedInventoryEmployeeIds.delete(empId);
      } else {
        this.expandedInventoryEmployeeIds.add(empId);
      }
      this.renderDataInventarisTable();
    });

    document.getElementById('table-laporan-it-body').addEventListener('click', (e) => {
      const button = e.target.closest('[data-laporan-it-action]');
      if (!button) return;
      const { id } = button.dataset;
      const action = button.dataset.laporanItAction;
      if (action === 'edit') this.editLaporanIt(id);
      if (action === 'delete') this.deleteLaporanIt(id);
    });

    const laporanSearchInput = document.getElementById('laporan-it-search-input');
    if (laporanSearchInput) {
      laporanSearchInput.addEventListener('input', (e) => {
        this.laporanItSearchQuery = e.target.value;
        this.renderLaporanItTable();
      });
    }
    const laporanMonthFilter = document.getElementById('laporan-it-month-filter');
    if (laporanMonthFilter) {
      laporanMonthFilter.addEventListener('change', (e) => {
        this.laporanItMonthFilter = e.target.value;
        if (e.target.value === 'all') {
          this.laporanItYearFilter = 'all';
          const yearEl = document.getElementById('laporan-it-year-filter');
          if (yearEl) yearEl.value = 'all';
        } else if (this.laporanItYearFilter === 'all') {
          this.laporanItYearFilter = this.getTodayDate().slice(0, 4);
        }
        this.renderLaporanItTable();
      });
    }
    const laporanYearFilter = document.getElementById('laporan-it-year-filter');
    if (laporanYearFilter) {
      laporanYearFilter.addEventListener('change', (e) => {
        this.laporanItYearFilter = e.target.value;
        this.renderLaporanItTable();
      });
    }
    const laporanTypeFilter = document.getElementById('laporan-it-type-filter');
    if (laporanTypeFilter) {
      laporanTypeFilter.addEventListener('change', (e) => {
        this.laporanItTypeFilter = e.target.value;
        this.renderLaporanItTable();
      });
    }
    const laporanLocationFilter = document.getElementById('laporan-it-location-filter');
    if (laporanLocationFilter) {
      laporanLocationFilter.addEventListener('change', (e) => {
        this.laporanItLocationFilter = e.target.value;
        this.renderLaporanItTable();
      });
    }
    const laporanStatusFilter = document.getElementById('laporan-it-status-filter');
    if (laporanStatusFilter) {
      laporanStatusFilter.addEventListener('change', (e) => {
        this.laporanItStatusFilter = e.target.value;
        this.renderLaporanItTable();
      });
    }
    const laporanStatusModalSelect = document.getElementById('laporan-it-status');
    if (laporanStatusModalSelect) {
      laporanStatusModalSelect.addEventListener('change', (e) => {
        this.updateLaporanItKendalaUI(e.target.value);
      });
    }

    const rekapMonthFilter = document.getElementById('rekap-laporan-month-filter');
    if (rekapMonthFilter) {
      rekapMonthFilter.addEventListener('change', (e) => {
        this.rekapLaporanMonthFilter = e.target.value;
        if (e.target.value === 'all') {
          this.rekapLaporanYearFilter = 'all';
          const yearEl = document.getElementById('rekap-laporan-year-filter');
          if (yearEl) yearEl.value = 'all';
        } else if (this.rekapLaporanYearFilter === 'all') {
          this.rekapLaporanYearFilter = this.getTodayDate().slice(0, 4);
        }
        this.renderRekapLaporanItReport();
      });
    }
    const rekapYearFilter = document.getElementById('rekap-laporan-year-filter');
    if (rekapYearFilter) {
      rekapYearFilter.addEventListener('change', (e) => {
        this.rekapLaporanYearFilter = e.target.value;
        this.renderRekapLaporanItReport();
      });
    }
    const rekapStaffFilter = document.getElementById('rekap-laporan-staff-filter');
    if (rekapStaffFilter) {
      rekapStaffFilter.addEventListener('change', (e) => {
        this.rekapLaporanStaffFilter = e.target.value;
        this.renderRekapLaporanItReport();
      });
    }
    const rekapUnitFilter = document.getElementById('rekap-laporan-unit-filter');
    if (rekapUnitFilter) {
      rekapUnitFilter.addEventListener('change', (e) => {
        this.rekapLaporanUnitFilter = e.target.value;
        this.renderRekapLaporanItReport();
      });
    }
    const rekapTypeFilter = document.getElementById('rekap-laporan-type-filter');
    if (rekapTypeFilter) {
      rekapTypeFilter.addEventListener('change', (e) => {
        this.rekapLaporanTypeFilter = e.target.value;
        this.renderRekapLaporanItReport();
      });
    }
    const rekapStatusFilter = document.getElementById('rekap-laporan-status-filter');
    if (rekapStatusFilter) {
      rekapStatusFilter.addEventListener('change', (e) => {
        this.rekapLaporanStatusFilter = e.target.value;
        this.renderRekapLaporanItReport();
      });
    }

    document.getElementById('table-inventaris-body').addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('[data-inventory-action="delete"]');
      if (deleteBtn) {
        this.deleteHardware(deleteBtn.dataset.id);
        return;
      }
      const button = e.target.closest('[data-inventory-action="view"]');
      if (button) this.openInventoryDetail(button.dataset.id);
    });

    document.getElementById('table-karyawan-body').addEventListener('click', (e) => {
      const button = e.target.closest('[data-karyawan-action]');
      if (!button) return;
      const { id } = button.dataset;
      const action = button.dataset.karyawanAction;
      if (action === 'toggle') {
        this.toggleKaryawanRow(id);
        return;
      }
      if (action === 'view-assets') {
        e.stopPropagation();
        this.showKaryawanAssets(id);
        return;
      }
      if (action === 'detail') this.showKaryawanDetail(id);
      if (action === 'edit') this.editKaryawan(id);
      if (action === 'delete') this.deleteKaryawan(id);
    });

    document.getElementById('karyawan-nama').addEventListener('input', () => this.updateKaryawanInventorySuggestion());
    document.getElementById('karyawan-status-inventaris').addEventListener('change', () => this.updateKaryawanInventorySuggestion());
    document.getElementById('btn-use-karyawan-inventory-suggestion').addEventListener('click', () => {
      const suggestion = document.getElementById('karyawan-inventory-suggestion').dataset.suggestion;
      if (suggestion) document.getElementById('karyawan-keterangan-inventaris').value = suggestion;
    });

    document.getElementById('form-karyawan').addEventListener('submit', (e) => this.saveKaryawan(e));
    document.getElementById('form-hardware').addEventListener('submit', (e) => this.saveHardware(e));
    document.getElementById('form-network').addEventListener('submit', (e) => this.saveNetwork(e));
    document.getElementById('form-laporan-it').addEventListener('submit', (e) => this.saveLaporanIt(e));
    document.getElementById('laporan-it-jenis').addEventListener('change', () => this.updateLaporanItObjekUI());
    document.getElementById('form-kebun').addEventListener('submit', (e) => this.saveKebun(e));
    document.getElementById('form-jabatan').addEventListener('submit', (e) => this.saveJabatan(e));
    const settingsPassword = document.getElementById('settings-password');
    const settingsOldPassword = document.getElementById('settings-old-password');
    settingsPassword.addEventListener('input', () => {
      settingsOldPassword.required = Boolean(settingsPassword.value);
    });
    document.getElementById('form-update-profile').addEventListener('submit', (e) => this.saveProfile(e));
    document.getElementById('form-change-password').addEventListener('submit', (e) => this.submitChangePassword(e));
    document.getElementById('avatar-file-input').addEventListener('change', (e) => this.handleAvatarFileChange(e));
    document.getElementById('form-change-avatar').addEventListener('submit', (e) => this.saveUserAvatar(e));
    document.getElementById('btn-remove-avatar').addEventListener('click', () => this.removeUserAvatar());
    document.getElementById('btn-view-full-avatar').addEventListener('click', () => this.openAvatarLightbox());
    document.getElementById('avatar-preview-circle').addEventListener('click', () => this.openAvatarLightbox());
    document.getElementById('info-modal-avatar').addEventListener('click', () => this.openAvatarLightbox(State.userPhotoData));
    document.getElementById('form-audit-signatures').addEventListener('submit', (e) => this.saveAuditSignatures(e));
    document.getElementById('btn-edit-audit-signatures').addEventListener('click', () => this.openAuditSignatureModal('audit'));
    const btnEditRekapSign = document.getElementById('btn-edit-rekap-laporan-signatures');
    if (btnEditRekapSign) {
      btnEditRekapSign.addEventListener('click', () => this.openAuditSignatureModal('rekap-laporan-it'));
    }
    document.getElementById('form-audit-signatures-modal').addEventListener('submit', (e) => this.saveAuditSignatureModal(e));
    document.getElementById('form-it-support-settings').addEventListener('submit', (e) => this.saveItSupportSettings(e));
    document.getElementById('btn-print-qr').addEventListener('click', () => this.printQrLabel());
    document.getElementById('btn-inventory-detail-qr').addEventListener('click', () => {
      const assetId = document.getElementById('btn-inventory-detail-qr').dataset.assetId;
      if (!assetId) {
        this.showToast('Pilih aset terlebih dahulu untuk menampilkan QR Code.', 'warning');
        return;
      }
      this.openAssetQr('hardware', assetId);
    });

    document.getElementById('btn-tambah-karyawan').addEventListener('click', () => this.openKaryawanModal());
    document.getElementById('btn-tambah-hardware').addEventListener('click', () => this.openHardwareModal());
    document.getElementById('btn-import-karyawan-excel').addEventListener('click', () => this.triggerExcelImport('karyawan'));
    document.getElementById('btn-import-hardware-excel').addEventListener('click', () => this.triggerExcelImport('hardware'));
    document.getElementById('input-import-karyawan-excel').addEventListener('change', (e) => this.handleExcelFileChange('karyawan', e));
    document.getElementById('input-import-hardware-excel').addEventListener('change', (e) => this.handleExcelFileChange('hardware', e));
    document.getElementById('btn-confirm-import-excel').addEventListener('click', () => this.executeExcelImport());
    document.getElementById('btn-tambah-network').addEventListener('click', () => this.openNetworkModal());
    document.getElementById('btn-tambah-laporan-it').addEventListener('click', () => this.openLaporanItModal());
    document.getElementById('btn-tambah-kebun').addEventListener('click', () => this.openKebunModal());
    document.getElementById('btn-tambah-jabatan').addEventListener('click', () => this.openJabatanModal());
  }
};

window.app = App;

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});