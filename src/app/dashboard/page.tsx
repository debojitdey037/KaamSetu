import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  if (!(await isAdmin())) redirect("/login");
  const db = await getDb();
  const { rows } = await db.query<{
    id: number; title: string; location: string; applicants: number; shortlisted: number; top: number | null;
  }>(`SELECT j.id, j.title, j.location,
        COUNT(c.id) FILTER (WHERE c.done)::int AS applicants,
        COUNT(c.id) FILTER (WHERE c.recommendation = 'shortlist')::int AS shortlisted,
        MAX(c.score) AS top
      FROM jobs j LEFT JOIN candidates c ON c.job_id = j.id
      GROUP BY j.id ORDER BY j.created_at DESC`);

  return (
    <>
      <div className="row spread" style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 28, margin: 0 }}>Your jobs</h1>
        <Link className="btn" href="/dashboard/new">
          + New job
        </Link>
      </div>
      <div className="grid">
        {rows.map((j) => (
          <Link key={j.id} href={`/dashboard/jobs/${j.id}`} style={{ textDecoration: "none", color: "inherit" }}>
            <div className="card row spread">
              <div>
                <strong>{j.title}</strong>
                <div className="hint">{j.location || "Location not set"}</div>
              </div>
              <div className="row" style={{ gap: 24 }}>
                <div><strong>{j.applicants}</strong> <span className="hint">screened</span></div>
                <div><strong>{j.shortlisted}</strong> <span className="hint">AI-shortlisted</span></div>
                <div><strong>{j.top ?? "–"}</strong> <span className="hint">top score</span></div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
