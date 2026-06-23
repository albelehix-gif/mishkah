export interface AdminCredentials {
  username: string;
  password: string;
  recoveryEmail: string;
}

export const ADMIN_STORAGE_KEY = "miishkaah_admin_credentials_v1";
export const ADMIN_SESSION_KEY = "miishkaah_admin_session_v1";
export const DEFAULT_ADMIN: AdminCredentials = {
  username: "admin",
  password: "admin123",
  recoveryEmail: "albelehix@gmail.com",
};

export function readAdminCredentials(): AdminCredentials {
  if (typeof window === "undefined") return DEFAULT_ADMIN;
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN;
    return { ...DEFAULT_ADMIN, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ADMIN;
  }
}

export function saveAdminCredentials(next: AdminCredentials) {
  window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
}

export function isAdminSignedIn() {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
}

export function setAdminSignedIn(on: boolean) {
  if (on) window.sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
  else window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
}