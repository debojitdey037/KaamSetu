"use client";

import { useEffect, useRef, useState } from "react";

const LANGS = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Marathi", "Bengali", "Gujarati"];
type Msg = { who: "bot" | "me"; text: string };

export default function ChatClient({ slug, total }: { slug: string; total: number }) {
  const [form, setForm] = useState({ name: "", phone: "", language: "English" });
  const [token, setToken] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [answered, setAnswered] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  async function call(body: object) {
    const r = await fetch(`/api/apply/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Something went wrong");
    return d;
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await call({ action: "start", ...form });
      setToken(d.token);
      setMsgs([{ who: "bot", text: d.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setText("");
    setMsgs((m) => [...m, { who: "me", text: t }]);
    setAnswered((n) => n + 1);
    setBusy(true);
    setError("");
    try {
      const d = await call({ action: "message", token, text: t });
      setMsgs((m) => [...m, { who: "bot", text: d.reply }]);
      if (d.done) setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
      setAnswered((n) => n - 1);
      setMsgs((m) => m.slice(0, -1));
      setText(t);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <form className="card" onSubmit={start}>
        <h2>Apply in about 3 minutes</h2>
        <label htmlFor="name">Your name</label>
        <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} maxLength={60} />
        <label htmlFor="phone">Phone (optional)</label>
        <input id="phone" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={15} />
        <label htmlFor="language">Chat language</label>
        <select id="language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
          {LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
        {error && <p className="err">{error}</p>}
        <div style={{ marginTop: 16 }}>
          <button className="btn" disabled={busy}>{busy ? "Starting…" : "Start chat"}</button>
        </div>
        <p className="hint" style={{ marginTop: 12 }}>
          Your answers are reviewed by an AI assistant and a human recruiter. Do not share Aadhaar or bank details.
        </p>
      </form>
    );
  }

  return (
    <div className="card">
      <div className="progress"><div style={{ width: `${Math.min(100, (answered / total) * 100)}%` }} /></div>
      <div className="chat" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={`bubble ${m.who}`}>{m.text}</div>)}
        {busy && <div className="bubble bot hint">typing…</div>}
        <div ref={endRef} />
      </div>
      {error && <p className="err">{error}</p>}
      {done ? (
        <p className="notice" style={{ marginTop: 12 }}>Application submitted. You can close this page.</p>
      ) : (
        <form className="row" style={{ marginTop: 12, flexWrap: "nowrap" }} onSubmit={send}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer…" maxLength={600} disabled={busy} autoFocus />
          <button className="btn" disabled={busy || !text.trim()}>Send</button>
        </form>
      )}
    </div>
  );
}
