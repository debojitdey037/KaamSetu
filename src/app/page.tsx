import Link from "next/link";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  const db = await getDb();
  const { rows: jobs } = await db.query<{ slug: string; title: string; location: string; pay: string }>(
    "SELECT slug, title, location, pay FROM jobs ORDER BY created_at DESC LIMIT 6",
  );

  return (
    <>
      <section style={{ padding: "24px 0 40px" }}>
        <h1>
          Hire frontline workers in minutes,
          <br />
          not weeks.
        </h1>
        <p className="lead">
          KaamSetu chats with every applicant in their own language, asks the right screening questions, and hands
          recruiters a ranked shortlist with a plain-English reason for every score.
        </p>
        <div className="row" style={{ marginTop: 20 }}>
          <Link className="btn" href="/dashboard">
            I&apos;m hiring
          </Link>
          {jobs[0] && (
            <Link className="btn ghost" href={`/apply/${jobs[0].slug}`}>
              Try as a candidate
            </Link>
          )}
        </div>
      </section>

      <section className="grid cols3">
        <div className="card">
          <h2>1. Describe the role</h2>
          <p className="hint">One sentence in. AI drafts the job post, five screening questions and scoring criteria.</p>
        </div>
        <div className="card">
          <h2>2. Candidates chat</h2>
          <p className="hint">Share one link. Applicants answer in Hindi, Tamil, Telugu and more on any phone.</p>
        </div>
        <div className="card">
          <h2>3. Review the ranking</h2>
          <p className="hint">Scores, strengths, risks and the full transcript. A human always makes the final call.</p>
        </div>
      </section>

      {jobs.length > 0 && (
        <section style={{ marginTop: 40 }}>
          <h2>Open roles</h2>
          <div className="grid cols3">
            {jobs.map((j) => (
              <Link key={j.slug} href={`/apply/${j.slug}`} style={{ textDecoration: "none", color: "inherit" }}>
                <div className="card">
                  <strong>{j.title}</strong>
                  <div className="hint">{[j.location, j.pay].filter(Boolean).join(" · ")}</div>
                  <div style={{ marginTop: 8, color: "var(--brand)", fontWeight: 600 }}>Apply by chat →</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="hint" style={{ marginTop: 48 }}>
        Inspired by Hunar.AI&apos;s Series A (Oct 2026). Original implementation: text-chat screening with explainable
        scoring, built for a college assignment.
      </p>
    </>
  );
}
