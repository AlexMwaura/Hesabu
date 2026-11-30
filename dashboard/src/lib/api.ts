// Server-side client for the owner API. Never import this into a client component: the owner key is
// read from an httpOnly cookie and must not reach the browser.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const OWNER_COOKIE = "hesabu_owner";

const BASE = process.env.HESABU_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request(key: string, path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${BASE}/api/owner/v1${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "UNREACHABLE", "Hesabu's server can't be reached right now. Try again in a minute.");
  }
}

/** Calls the owner API as the signed-in owner. Sends people to the login page when the key is missing or rejected. */
export async function ownerApi<T>(path: string, init?: RequestInit): Promise<T> {
  const key = (await cookies()).get(OWNER_COOKIE)?.value;
  if (!key) redirect("/login");
  const res = await request(key, path, init);
  if (res.status === 401) redirect("/login?expired=1");
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
    throw new ApiError(res.status, body.code ?? "ERROR", body.message ?? res.statusText);
  }
  return (await res.json()) as T;
}

/** True when the server accepts [key] as an owner key. */
export async function isValidOwnerKey(key: string): Promise<boolean> {
  const res = await request(key, "/branches");
  return res.ok;
}
