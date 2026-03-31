import { getApiBase } from "./api-base";
import { mockApi, useMockApi } from "./mock-api";

export { useMockApi as isMockMode };

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("chdv_token");
}

export function setSession(token: string, user: unknown) {
  localStorage.setItem("chdv_token", token);
  localStorage.setItem("chdv_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("chdv_token");
  localStorage.removeItem("chdv_user");
}

export function getUser<T = Record<string, unknown>>(): T | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("chdv_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function api<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  if (useMockApi()) {
    return mockApi<T>(path, init);
  }

  const headers = new Headers(init.headers);
  const token = getToken();
  if (token && init.auth !== false) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init.body && !(init.body instanceof FormData)) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }
  const base = getApiBase();
  const res = await fetch(`${base}${path}`, { ...init, headers });
  if (!res.ok) {
    if (
      res.status === 401 &&
      init.auth !== false &&
      typeof window !== "undefined"
    ) {
      clearSession();
      window.location.replace("/login");
      return new Promise(() => {}) as Promise<T>;
    }
    const text = await res.text();
    let message = text;
    try {
      const j = JSON.parse(text) as { message?: string | string[] };
      message = Array.isArray(j.message)
        ? j.message.join(", ")
        : j.message ?? text;
    } catch {
      /* keep text */
    }
    throw new Error(message || res.statusText);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  const ct = res.headers.get("content-type");
  if (ct?.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as T;
}
