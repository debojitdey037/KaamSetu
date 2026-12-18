import { NextResponse } from "next/server";
import { aiEnabled, generateJob } from "@/lib/ai";
import { isAdmin } from "@/lib/auth";

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const brief = String(b?.brief ?? "").trim();
  if (brief.length < 5) return NextResponse.json({ error: "Describe the role in a sentence" }, { status: 400 });
  try {
    const job = await generateJob(brief);
    return NextResponse.json({ job, mode: aiEnabled() ? "llm" : "mock" });
  } catch (e) {
    console.error("generateJob failed", e);
    return NextResponse.json({ error: "AI generation failed. Try again." }, { status: 502 });
  }
}
