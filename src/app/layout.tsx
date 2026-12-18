import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "KaamSetu – AI screening for frontline hiring",
  description:
    "Chat-based, multilingual AI screening that ranks frontline job applicants with explainable scores. Inspired by Hunar.AI.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await isAdmin();
  return (
    <html lang="en">
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" className="logo">
              Kaam<span>Setu</span>
            </Link>
            <nav>
              {admin ? (
                <>
                  <Link href="/dashboard">Dashboard</Link>
                  <form action="/api/logout" method="post">
                    <button className="btn ghost small">Log out</button>
                  </form>
                </>
              ) : (
                <Link href="/login">Recruiter login</Link>
              )}
            </nav>
          </div>
        </header>
        <main>
          <div className="wrap">{children}</div>
        </main>
      </body>
    </html>
  );
}
