import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import CopyLink from "./CopyLink";
import StatusButtons from "./StatusButtons";

export const dynamic = "force-dynamic";

type Cand = {
  id: number; name: string; phone: string; language: string; done: boolean; score: number | null;
  recommendation: string | null; summary: string | null; strengths: string[]; risks: string[];
  status: string; ai_mode: string; transcript: { role: string; content: string }[]; created_at: string;
};

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/login");
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const db = await getDb();
  const { rows: jobs } = await db.query<{
    id: number; slug: string; title: string; location: string; pay: string; questions: string[]; criteria: string[];
  }>("SELECT id, slug, title, location, pay, questions, criteria FROM jobs WHERE id=$1", [Number(id)]);
  const job = jobs[0];
  if (!job) notFound();

  const { rows: cands } = await db.query<Cand>(
    `SELECT id, name, phone, language, done, score, recommendation, summary, strengths, risks, status, ai_mode, transcript, created_at
     FROM candidates WHERE job_id=$1 ORDER BY done DESC, score DESC NULLS LAST, created_at DESC`,
    [job.id],
  );
  const demo = cands.some((c) => c.ai_mode === "mock");

  return (
    <>
      <p><Link href="/dashboard">← All jobs</Link></p>
      <div className="row spread">
        <div>
          <h1 style={{ fontSize: 28, marginBottom: 4 }}>{job.title}</h1>
          <div className="hint">{[job.location, job.pay].filter(Boolean).join(" · ")}</div>
        </div>
        <CopyLink path={`/apply/${job.slug}`} />
      </div>

      {demo && (
        <p className="notice" style={{ marginTop: 16 }}>
          Some scores came from demo mode (no LLM key). Set GEMINI_API_KEY for AI evaluation.
        </p>
      )}

      <div className="card" style={{ marginTop: 20 }}>
        <h2>Candidates ({cands.filter((c) => c.done).length} screened)</h2>
        {cands.length === 0 && <p className="hint">No applicants yet. Share the apply link above.</p>}
        {cands.map((c) => (
          <div className="cand" key={c.id}>
            <div className="row spread">
              <div className="row">
                <div className="score">{c.score ?? "–"}</div>
                <div>
                  <strong>{c.name}</strong>{" "}
                  {c.recommendation && <span className={`badge ${c.recommendation}`}>{c.recommendation}</span>}{" "}
                  {c.status !== "new" && <span className={`badge ${c.status}`}>{c.status}</span>}
                  {!c.done && <span className="badge">in progress</span>}
                  <div className="hint">{[c.phone, c.language].filter(Boolean).join(" · ")}</div>
                </div>
              </div>
              <StatusButtons id={c.id} status={c.status} />
            </div>
            {c.summary && <p style={{ margin: "10px 0 4px" }}>{c.summary}</p>}
            <div className="row" style={{ alignItems: "flex-start", gap: 32 }}>
              {c.strengths.length > 0 && (
                <div><span className="hint">Strengths</span><ul className="tight">{c.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
              )}
              {c.risks.length > 0 && (
                <div><span className="hint">Risks</span><ul className="tight">{c.risks.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
              )}
            </div>
            <details style={{ marginTop: 8 }}>
              <summary>Transcript</summary>
              {c.transcript.map((t, i) => (
                <p key={i} style={{ margin: "6px 0" }}>
                  <strong>{t.role === "assistant" ? "Bot" : c.name}:</strong> {t.content}
                </p>
              ))}
            </details>
          </div>
        ))}
        <p className="hint" style={{ marginTop: 12 }}>
          AI scores are advisory. Review the transcript before accepting or rejecting anyone.
        </p>
      </div>
    </>
  );
}
