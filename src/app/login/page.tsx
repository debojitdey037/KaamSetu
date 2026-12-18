export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="card" style={{ maxWidth: 420, margin: "40px auto" }}>
      <h2>Recruiter login</h2>
      <form action="/api/login" method="post">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required autoFocus />
        {error && <p className="err">{error === "rate" ? "Too many attempts. Wait a few minutes." : "Wrong password."}</p>}
        <div style={{ marginTop: 16 }}>
          <button className="btn">Log in</button>
        </div>
      </form>
    </div>
  );
}
