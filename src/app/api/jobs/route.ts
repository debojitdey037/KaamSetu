import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getDb, makeSlug } from "@/lib/db";

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const list = (v: unknown, max: number, len: number) =>
  (Array.isArray(v) ? v : []).map((x) => clean(x, len)).filter(Boolean).slice(0, max);

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const title = clean(b?.title, 80);
  const questions = list(b?.questions, 8, 200);
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  if (questions.length < 1) return NextResponse.json({ error: "Add at least one question" }, { status: 400 });

  const db = await getDb();
  const slug = makeSlug(title);
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO jobs (slug, title, description, location, pay, questions, criteria)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb) RETURNING id`,
    [
      slug,
      title,
      clean(b?.description, 800),
      clean(b?.location, 80),
      clean(b?.pay, 80),
      JSON.stringify(questions),
      JSON.stringify(list(b?.criteria, 8, 200)),
    ],
  );
  return NextResponse.json({ id: rows[0].id, slug });
}
