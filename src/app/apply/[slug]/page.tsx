import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import ChatClient from "./ChatClient";

export const dynamic = "force-dynamic";

export default async function Apply({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDb();
  const { rows } = await db.query<{
    title: string; description: string; location: string; pay: string; questions: string[];
  }>("SELECT title, description, location, pay, questions FROM jobs WHERE slug=$1", [slug]);
  const job = rows[0];
  if (!job) notFound();

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1 style={{ fontSize: 28 }}>{job.title}</h1>
      <p className="hint">{[job.location, job.pay].filter(Boolean).join(" · ")}</p>
      {job.description && <p>{job.description}</p>}
      <ChatClient slug={slug} total={job.questions.length} />
    </div>
  );
}
