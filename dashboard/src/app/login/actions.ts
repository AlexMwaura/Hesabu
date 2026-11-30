"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidOwnerKey, OWNER_COOKIE } from "@/lib/api";

export type LoginState = { error?: string };

// TODO(auth): owner keys are a Phase 1 shortcut. Replace with sign-in by phone number and a one-time code.
export async function signIn(_prev: LoginState, form: FormData): Promise<LoginState> {
  const key = String(form.get("key") ?? "").trim();
  if (!key) return { error: "Paste your owner key." };
  let ok: boolean;
  try {
    ok = await isValidOwnerKey(key);
  } catch {
    return { error: "Hesabu's server can't be reached right now. Try again in a minute." };
  }
  if (!ok) return { error: "That key wasn't accepted. Check it and try again." };
  (await cookies()).set(OWNER_COOKIE, key, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/");
}
