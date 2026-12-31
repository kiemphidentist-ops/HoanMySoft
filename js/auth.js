import { sha256Hex, timingSafeEqual, randomId, sanitizeClinicCode } from './security.js';

const SESSION_KEY = 'hm_session_v2';
const MAX_FAILS = 8;
const LOCK_MS = 60_000;

let memorySession = null;
let failState = { count: 0, until: 0 };

function loadSession() {
  if (memorySession) return memorySession;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.role || !parsed.nonce) return null;
    memorySession = Object.freeze({ ...parsed });
    return memorySession;
  } catch {
    return null;
  }
}

function saveSession(session) {
  memorySession = Object.freeze({ ...session });
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(memorySession));
}

export function getSession() {
  return loadSession();
}

export function clearSession() {
  memorySession = null;
  sessionStorage.removeItem(SESSION_KEY);
}

export function isLockedOut() {
  return Date.now() < failState.until;
}

function noteFail() {
  failState.count += 1;
  if (failState.count >= MAX_FAILS) {
    failState.until = Date.now() + LOCK_MS;
    failState.count = 0;
  }
}

function noteSuccess() {
  failState = { count: 0, until: 0 };
}

function clinicExpired(clinic) {
  if (!clinic?.expireAt) return false;
  const p = String(clinic.expireAt).split('/');
  if (p.length !== 3) return false;
  const ed = new Date(Number(p[2]), Number(p[1]) - 1, Number(p[0]), 23, 59, 59);
  return ed < new Date();
}

export async function loginClinic({ code, pin, clinics }) {
  if (isLockedOut()) throw new Error('Đăng nhập tạm khóa do nhập sai nhiều lần. Thử lại sau 1 phút.');
  const clinicCode = sanitizeClinicCode(code);
  const pinValue = String(pin || '').trim();
  if (!clinicCode || !pinValue) throw new Error('Vui lòng nhập đủ mã phòng khám và PIN.');
  if (clinicCode === 'SAAS') throw new Error('Mã phòng khám không tồn tại hoặc thông tin sai.');

  const clinic = (clinics || []).find((c) => c.code === clinicCode);
  if (!clinic) {
    noteFail();
    throw new Error('Mã phòng khám không tồn tại hoặc thông tin sai.');
  }
  if (clinicExpired(clinic)) throw new Error('Tài khoản đã hết hạn.');

  const hashed = await sha256Hex(pinValue);
  if (timingSafeEqual(hashed, clinic.adminPinHash)) {
    noteSuccess();
    const session = {
      nonce: randomId('ses'),
      role: 'admin',
      clinicId: clinic.id,
      clinicCode: clinic.code,
      branch: 'ALL',
      branchOwner: true,
      allowFinance: true,
      displayName: clinic.name,
      loginAt: Date.now()
    };
    saveSession(session);
    return session;
  }

  for (const branch of clinic.branches || []) {
    if (timingSafeEqual(hashed, branch.ownerPinHash)) {
      noteSuccess();
      const session = {
        nonce: randomId('ses'),
        role: 'owner',
        clinicId: clinic.id,
        clinicCode: clinic.code,
        branch: branch.name,
        branchOwner: true,
        allowFinance: true,
        displayName: `Chủ chi nhánh ${branch.name}`,
        loginAt: Date.now()
      };
      saveSession(session);
      return session;
    }
    if (timingSafeEqual(hashed, branch.staffPinHash)) {
      noteSuccess();
      const session = {
        nonce: randomId('ses'),
        role: 'staff',
        clinicId: clinic.id,
        clinicCode: clinic.code,
        branch: branch.name,
        branchOwner: false,
        allowFinance: Boolean(clinic.allowStaffFinance || branch.allowStaffFinance),
        displayName: `Lễ tân ${branch.name}`,
        loginAt: Date.now()
      };
      saveSession(session);
      return session;
    }
  }

  noteFail();
  throw new Error('Mã PIN không chính xác.');
}

export async function loginSaas({ email, password, saas }) {
  if (isLockedOut()) throw new Error('Đăng nhập tạm khóa. Thử lại sau 1 phút.');
  const mail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!mail || !pass) throw new Error('Nhập đủ email và mật khẩu.');
  const hashed = await sha256Hex(pass);
  if (!saas || mail !== String(saas.email || '').toLowerCase() || !timingSafeEqual(hashed, saas.passwordHash)) {
    noteFail();
    throw new Error('Sai thông tin đăng nhập.');
  }
  noteSuccess();
  const session = {
    nonce: randomId('ses'),
    role: 'superadmin',
    clinicId: 'SAAS_ADMIN',
    clinicCode: 'SAAS',
    branch: 'ALL',
    branchOwner: true,
    allowFinance: true,
    displayName: 'Điều hành hệ thống',
    loginAt: Date.now()
  };
  saveSession(session);
  return session;
}

export function canViewFinance(session = getSession()) {
  if (!session) return false;
  if (session.role === 'admin' || session.role === 'superadmin' || session.role === 'owner') return true;
  return Boolean(session.allowFinance);
}

export function canManageClinic(session = getSession()) {
  return session?.role === 'admin' || session?.role === 'superadmin';
}

export function canDeleteRecords(session = getSession()) {
  return session?.role === 'admin' || session?.role === 'superadmin';
}

export function visibleBranches(session, clinic) {
  if (!session || !clinic) return [];
  if (session.role === 'admin' || session.role === 'superadmin') {
    return ['ALL', ...(clinic.branches || []).map((b) => b.name)];
  }
  return [session.branch];
}

export function assertBranchAccess(session, branchName) {
  if (!session) throw new Error('Chưa đăng nhập.');
  if (session.role === 'admin' || session.role === 'superadmin') return;
  if (session.branch !== branchName) throw new Error('Không được truy cập dữ liệu chi nhánh khác.');
}
