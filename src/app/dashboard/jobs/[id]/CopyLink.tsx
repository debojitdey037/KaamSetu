"use client";

import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link", window.location.origin + path);
    }
  }
  return (
    <button className="btn ghost" onClick={copy}>
      {copied ? "Copied!" : "Copy apply link"}
    </button>
  );
}
