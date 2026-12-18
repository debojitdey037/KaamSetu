import crypto from "crypto";
import fs from "fs";

type Result<T> = { rows: T[] };
export interface Db {
  query<T = any>(sql: string, params?: any[]): Promise<Result<T>>;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  pay TEXT NOT NULL DEFAULT '',
  questions JSONB NOT NULL DEFAULT '[]',
  criteria JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS candidates (
  id SERIAL PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'English',
  transcript JSONB NOT NULL DEFAULT '[]',
  done BOOLEAN NOT NULL DEFAULT FALSE,
  score INTEGER,
  recommendation TEXT,
  summary TEXT,
  strengths JSONB NOT NULL DEFAULT '[]',
  risks JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'new',
  ai_mode TEXT NOT NULL DEFAULT 'llm',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS candidates_job_idx ON candidates(job_id);
`;

const g = globalThis as unknown as { __kaamsetuDb?: Promise<Db> };

async function open(): Promise<Db> {
  let db: Db;
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const local = /localhost|127\.0\.0\.1/.test(url);
    const useSsl = process.env.DATABASE_SSL ? process.env.DATABASE_SSL !== "false" : !local;
    const pool = new Pool({
      connectionString: url,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 5,
    });
    await pool.query(SCHEMA);
    db = pool as unknown as Db;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = process.env.PGLITE_DIR || "./.data/pglite";
    fs.mkdirSync(dir, { recursive: true });
    const pg = new PGlite(dir);
    await pg.exec(SCHEMA);
    db = pg as unknown as Db;
  }
  await seedDemoJob(db);
  return db;
}

export function getDb(): Promise<Db> {
  if (!g.__kaamsetuDb) {
    g.__kaamsetuDb = open().catch((e) => {
      g.__kaamsetuDb = undefined;
      throw e;
    });
  }
  return g.__kaamsetuDb;
}

export function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "job"}-${crypto.randomBytes(2).toString("hex")}`;
}

async function seedDemoJob(db: Db) {
  const { rows } = await db.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM jobs");
  if (rows[0].n > 0) return;
  await db.query(
    `INSERT INTO jobs (slug, title, description, location, pay, questions, criteria)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb)`,
    [
      "delivery-partner-demo",
      "Delivery Partner",
      "Deliver food and grocery orders in your area. Flexible shifts, weekly payouts, fuel allowance.",
      "Gurugram, Haryana",
      "₹18,000 – ₹26,000 per month",
      JSON.stringify([
        "Do you own a two-wheeler and a valid driving licence?",
        "How many years have you worked in delivery or a similar field?",
        "Which areas of the city do you know best?",
        "Can you work evening shifts and weekends?",
        "When can you start working?",
      ]),
      JSON.stringify([
        "Has a two-wheeler and valid licence",
        "Prior delivery or driving experience",
        "Knows the local area",
        "Available for evening and weekend shifts",
        "Can join within 2 weeks",
      ]),
    ],
  );
}
