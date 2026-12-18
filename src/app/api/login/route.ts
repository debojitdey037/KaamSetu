import { NextResponse } from "next/server";
import { checkPassword, setSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate";

export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 10 * 60_000)) {
    return NextResponse.redirect(new URL("/login?error=rate", req.url), 303);
  }
  const form = await req.formData();
  const password = String(form.get("password") ?? "");
  if (!checkPassword(password)) {
    return NextResponse.redirect(new URL("/login?error=1", req.url), 303);
  }
  await setSession();
  return NextResponse.redirect(new URL("/dashboard", req.url), 303);
}
