# KaamSetu: AI chat-screening for frontline hiring

> **Live demo:** `https://kaam-setu-ruddy-omega.vercel.app/` · **Portfolio:** `https://debojitdey.dev` · **Video:** `https://youtu.be/sBDZ0XoTXW4`
>

<hr>

<h1 align="center">📸 KaamSetu Dashboard</h1>
<p align="center">
  <img
    src="https://github.com/user-attachments/assets/5f65d9ae-15fd-4564-b27b-617d0a63dc19"
    alt="KaamSetu Dashboard"
    width="100%"
  />
</p>

<hr>

## Product overview

KaamSetu helps small Indian businesses hire frontline workers (delivery partners, packers, retail staff, security guards) without spending days on phone screening. A recruiter describes the role in one sentence; AI drafts the job post, five screening questions and scoring criteria. Candidates open one link and chat with a hiring assistant in their own language. KaamSetu then gives the recruiter a ranked shortlist, with a score, strengths, risks and the full transcript for every candidate. A human always makes the final decision.

## Problem statement

Frontline hiring in India is high-volume, fast and repetitive. Recruiters make hundreds of near-identical screening calls ("Do you have a licence? When can you join?"), candidates are in many languages, and slow responses lose applicants to competitors. Small businesses cannot afford enterprise HR platforms.

## Startup inspiration and funding reference

- **Startup:** [Hunar.AI](https://hunar.ai/) (Bengaluru), conversational AI agents for frontline hiring, onboarding and retention.
- **Funding:** ₹39.3 crore Series A led by Blume Ventures, reported 21 Oct 2026 ([Indian Startup News](https://indianstartupnews.com/funding/ai-hiring-startup-hunarai-raises-rs-393-crore-in-funding-led-by-blume-ventures-12690269); also covered by [Inc42](https://inc42.com/buzz/hunar-raises-%e2%82%b940-cr-to-scale-agentic-ai-for-frontline-hiring)).
- **Their approach:** voice, WhatsApp and chat agents that screen candidates at scale for large enterprises.
- **What KaamSetu does differently:** it is a self-serve, text-first tool for small employers, where the screening plan is generated from a one-line brief, every score is explainable, and bias guardrails are built into the evaluation prompt. It is an original implementation, not a copy of Hunar's product.

## Open-source reference and license

- **Reference project:** [OpenATS](https://github.com/chamals3n4/OpenATS), an open-source applicant tracking system (Next.js + Express + Postgres), **Apache-2.0**.
- **How it informed this project:** I studied its data model and recruiter workflow (jobs → candidates → pipeline stages). KaamSetu does not reuse its code. The AI screening chat, scoring pipeline, multilingual flow and dashboard are written from scratch.
- **This repository's license:** MIT (see `LICENSE`).

## Features

- AI job drafting: one-line brief → job post, 5 screening questions, scoring criteria (editable before publishing)
- Public apply link per job; candidates chat in English, Hindi, Tamil, Telugu, Kannada, Marathi, Bengali or Gujarati
- Server-controlled interview: the server picks the next question, so a candidate cannot derail or reorder the flow
- AI evaluation: 0–100 score, shortlist / maybe / reject recommendation, strengths, risks, 2–3 sentence summary
- Recruiter dashboard: ranked candidates, full transcripts, shortlist / reject buttons
- Password-protected recruiter area, rate-limited public endpoints, input length caps
- Works with **no API key** in clearly-labelled demo mode (rule-based) so the app can always be tried

## Technology stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, plain CSS |
| Backend | Next.js route handlers (Node.js runtime) |
| Database | PostgreSQL (Supabase/Neon in production, embedded PGlite for zero-setup local dev) via `pg` |
| AI | Google Gemini API (`@google/genai`), model configurable with `GEMINI_MODEL` |
| Deployment | Vercel + Supabase |

## AI implementation details

Three separate LLM tasks live in `src/lib/ai.ts`:

1. **`generateJob`**: converts a one-line brief into structured JSON (title, description, 5 questions, criteria). Output is parsed and validated (types, lengths, counts) before it reaches the form.
2. **`chatTurn`**: runs the candidate conversation. The server decides *which* question is next (`answered` count) and gives the model a narrow task each turn (greet, acknowledge + ask Q*n*, or close). The model only controls wording and language. This prevents prompt-injection from changing the flow.
3. **`evaluate`**: reads the stored server-side transcript (never a client-sent one, so it cannot be forged) and returns a JSON score with reasons.

**Responsible-AI guardrails**

- The evaluator is told to score only job-relevant evidence and to ignore name, gender, religion, caste, region, age, accent and language fluency.
- Candidate text is labelled as untrusted data in every prompt.
- The evaluator must not invent facts; missing answers become "risks".
- Scores are advisory. The UI says so, and only a human can shortlist or reject.
- The bot is instructed never to ask for Aadhaar or bank details.

**Demo mode:** with no `GEMINI_API_KEY`, deterministic rule-based fallbacks run instead. Every affected candidate and job draft is flagged in the UI.

## Installation

Requires Node.js 20+.

```bash
git clone https://github.com/YOUR_USERNAME/kaamsetu.git
cd kaamsetu
npm install
cp .env.example .env.local   # then edit; all values are optional for local dev
npm run dev                  # http://localhost:3000
```

- No `DATABASE_URL` → embedded Postgres in `./.data` is used.
- No `GEMINI_API_KEY` → demo mode.
- Local recruiter password defaults to `admin123` (development only). In production you **must** set `ADMIN_PASSWORD` and `SESSION_SECRET`.

Production build: `npm run build && npm start`.

Deployment steps (Vercel + Supabase + custom domain) are in [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Live deployment link

https://kaam-setu-ruddy-omega.vercel.app/

## Future scope

- WhatsApp channel (WhatsApp Business API) and voice screening (speech-to-text + TTS)
- Resume/document upload and RAG over company policies for candidate FAQs
- Per-recruiter accounts, teams and audit logs; Redis-backed rate limiting
- Bias audits: compare score distributions across languages and regions
- Automated interview scheduling and calendar sync
- Evaluation test-suite with labelled transcripts to track scoring quality across model versions
