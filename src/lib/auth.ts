"use client";

const ADMIN_EMAIL = "admin@rashtraveer.in";
const ADMIN_PASSWORD = "admin123";
const TOKEN_KEY = "rv_admin_token";

export function login(email: string, password: string): boolean {
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    const token = btoa(`${email}:${Date.now()}`);
    sessionStorage.setItem(TOKEN_KEY, token);
    return true;
  }
  return false;
}

export function logout(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
