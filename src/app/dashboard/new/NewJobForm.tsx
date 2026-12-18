"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewJobForm() {
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [f, setF] = useState({ title: "", description: "", location: "", pay: "", questions: "", criteria: "" });
  const [busy, setBusy] = useState<"" | "gen" | "save">("");
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function generate() {
    setBusy("gen");
    setError("");
    try {
      const r = await fetch("/api/jobs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed");
      setDemo(d.mode === "mock");
      setF({
        title: d.job.title,
        description: d.job.description,
        location: d.job.location,
        pay: d.job.pay,
        questions: d.job.questions.join("\n"),
        criteria: d.job.criteria.join("\n"),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy("");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy("save");
    setError("");
    const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
    const r = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, questions: lines(f.questions), criteria: lines(f.criteria) }),
    });
    const d = await r.json();
    setBusy("");
    if (!r.ok) return setError(d.error || "Failed to save");
    router.push(`/dashboard/jobs/${d.id}`);
  }

  return (
    <div className="grid">
      <div className="card">
        <h2>✨ Describe the role, AI drafts the rest</h2>
        <textarea
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder="e.g. Need 20 warehouse packers in Pune, night shift, ₹16k–20k, immediate joining"
        />
        <div style={{ marginTop: 10 }}>
          <button type="button" className="btn" onClick={generate} disabled={busy !== "" || brief.trim().length < 5}>
            {busy === "gen" ? "Drafting…" : "Generate with AI"}
          </button>
        </div>
        {demo && <p className="notice" style={{ marginTop: 12 }}>Demo mode: no GEMINI_API_KEY set, so this draft is template-based.</p>}
      </div>

      <form className="card" onSubmit={save}>
        <label htmlFor="title">Job title</label>
        <input id="title" value={f.title} onChange={set("title")} required maxLength={80} />
        <label htmlFor="description">Description</label>
        <textarea id="description" value={f.description} onChange={set("description")} />
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="location">Location</label>
            <input id="location" value={f.location} onChange={set("location")} />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="pay">Pay</label>
            <input id="pay" value={f.pay} onChange={set("pay")} />
          </div>
        </div>
        <label htmlFor="questions">Screening questions (one per line)</label>
        <textarea id="questions" value={f.questions} onChange={set("questions")} required style={{ minHeight: 140 }} />
        <label htmlFor="criteria">Scoring criteria (one per line)</label>
        <textarea id="criteria" value={f.criteria} onChange={set("criteria")} />
        <p className="hint">The AI scores answers only on these criteria, never on name, gender, religion, region or language fluency.</p>
        {error && <p className="err">{error}</p>}
        <div style={{ marginTop: 12 }}>
          <button className="btn" disabled={busy !== ""}>{busy === "save" ? "Saving…" : "Publish job"}</button>
        </div>
      </form>
    </div>
  );
}
