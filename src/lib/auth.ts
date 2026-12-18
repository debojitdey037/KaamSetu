import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "ks_admin";

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "dev-only-secret";
}

function expectedPassword(): string | undefined {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  return process.env.NODE_ENV !== "production" ? "admin123" : undefined;
}

function sign() {
  return crypto.createHmac("sha256", secret()).update("kaamsetu-admin-session-v1").digest("hex");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function checkPassword(input: string): boolean {
  const expected = expectedPassword();
  return !!expected && safeEqual(input, expected);
}

export async function setSession() {
  (await cookies()).set(COOKIE, sign(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  return !!v && safeEqual(v, sign());
}
