import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

const ALLOWED = ["new", "shortlisted", "rejected"];

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (!ALLOWED.includes(b?.status) || !/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const db = await getDb();
  await db.query("UPDATE candidates SET status=$1 WHERE id=$2", [b.status, Number(id)]);
  return NextResponse.json({ ok: true });
}
