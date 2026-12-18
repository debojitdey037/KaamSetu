"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function StatusButtons({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function set(next: string) {
    setBusy(true);
    await fetch(`/api/candidates/${id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="row" style={{ gap: 8 }}>
      <button className="btn small" disabled={busy || status === "shortlisted"} onClick={() => set("shortlisted")}>
        Shortlist
      </button>
      <button className="btn ghost small" disabled={busy || status === "rejected"} onClick={() => set("rejected")}>
        Reject
      </button>
      {status !== "new" && (
        <button className="btn ghost small" disabled={busy} onClick={() => set("new")}>
          Reset
        </button>
      )}
    </div>
  );
}
