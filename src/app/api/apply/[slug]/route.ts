import crypto from "crypto";
import { NextResponse } from "next/server";
import { chatTurn, evaluate, type JobCtx, type Turn } from "@/lib/ai";
import { getDb } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate";

const LANGS = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Marathi", "Bengali", "Gujarati"];
type JobRow = JobCtx & { id: number };

async function loadJob(slug: string): Promise<JobRow | null> {
  const db = await getDb();
  const { rows } = await db.query<JobRow>(
    "SELECT id, title, description, location, pay, questions, criteria FROM jobs WHERE slug=$1",
    [slug],
  );
  return rows[0] ?? null;
}

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const ip = clientIp(req);
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const job = await loadJob(slug);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  const db = await getDb();

  try {
    /* ---- start a new screening ---- */
    if (b.action === "start") {
      if (!rateLimit(`start:${ip}`, 8, 60 * 60_000)) {
        return NextResponse.json({ error: "Too many attempts. Please try later." }, { status: 429 });
      }
      const name = String(b.name ?? "").trim().slice(0, 60);
      const phone = String(b.phone ?? "").replace(/[^\d+]/g, "").slice(0, 15);
      const language = LANGS.includes(b.language) ? b.language : "English";
      if (name.length < 2) return NextResponse.json({ error: "Please enter your name" }, { status: 400 });

      const first = await chatTurn(job, language, [], name);
      const history: Turn[] = [{ role: "assistant", content: first.reply }];
      const token = crypto.randomUUID();
      await db.query(
        `INSERT INTO candidates (token, job_id, name, phone, language, transcript)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
        [token, job.id, name, phone, language, JSON.stringify(history)],
      );
      return NextResponse.json({ token, reply: first.reply, done: false, total: job.questions.length });
    }

    /* ---- candidate answers a question ---- */
    if (b.action === "message") {
      if (!rateLimit(`msg:${ip}`, 60, 10 * 60_000)) {
        return NextResponse.json({ error: "Slow down a little." }, { status: 429 });
      }
      const text = String(b.text ?? "").trim().slice(0, 600);
      if (!text) return NextResponse.json({ error: "Empty message" }, { status: 400 });

      const { rows } = await db.query<{
        id: number; name: string; language: string; transcript: Turn[]; done: boolean;
      }>("SELECT id, name, language, transcript, done FROM candidates WHERE token=$1 AND job_id=$2", [
        String(b.token ?? ""),
        job.id,
      ]);
      const cand = rows[0];
      if (!cand) return NextResponse.json({ error: "Session not found" }, { status: 404 });
      if (cand.done) return NextResponse.json({ error: "Already submitted" }, { status: 409 });

      const history: Turn[] = [...cand.transcript, { role: "user", content: text }];
      const turn = await chatTurn(job, cand.language, history, cand.name);
      history.push({ role: "assistant", content: turn.reply });

      if (!turn.done) {
        await db.query("UPDATE candidates SET transcript=$1::jsonb WHERE id=$2", [JSON.stringify(history), cand.id]);
        return NextResponse.json({ reply: turn.reply, done: false });
      }

      // All questions answered: evaluate once, store, lock the session.
      let ev;
      try {
        ev = await evaluate(job, history);
      } catch (e) {
        console.error("evaluate failed", e);
        ev = null;
      }
      await db.query(
        `UPDATE candidates SET transcript=$1::jsonb, done=TRUE, score=$2, recommendation=$3, summary=$4,
           strengths=$5::jsonb, risks=$6::jsonb, ai_mode=$7 WHERE id=$8`,
        [
          JSON.stringify(history),
          ev?.score ?? null,
          ev?.recommendation ?? null,
          ev?.summary ?? "AI evaluation failed. Review the transcript manually.",
          JSON.stringify(ev?.strengths ?? []),
          JSON.stringify(ev?.risks ?? []),
          ev?.mode ?? "llm",
          cand.id,
        ],
      );
      return NextResponse.json({ reply: turn.reply, done: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error("apply route error", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
