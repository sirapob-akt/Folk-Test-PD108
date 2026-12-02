"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/lib/client";

export default function Login() {
  const { user, setUser } = useUser();
  const [status, setStatus] = useState(null);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/login").then((r) => r.json()).then(setStatus).catch(() => setStatus({ required: true, configured: true, needsId: true }));
  }, []);
  useEffect(() => {
    if (user && !name) setName(user);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, password }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "เข้าสู่ระบบไม่สำเร็จ");
      setUser(name);
      const next = new URLSearchParams(location.search).get("next") || "/";
      location.href = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const notConfigured = status && status.required && !status.configured;

  return (
    <main className="login-page">
      <form className="card login" onSubmit={submit}>
        <div className="form-title">
          <img src="/icon.svg" alt="" width={44} height={44} />
          <h2 style={{ marginTop: 10 }}>PD-108 Checklist</h2>
          <div className="muted small">Printing Project Checklist · Ver 1.3</div>
        </div>
        <div className="card-b">
          {notConfigured ? (
            <div className="banner warn" style={{ margin: 0 }}>
              ยังไม่ได้ตั้งค่าการเข้าสู่ระบบ — ผู้ดูแลต้องเพิ่ม Environment Variables <b>SITE_LOGIN_ID</b> และ <b>SITE_PASSWORD</b> บน Vercel แล้ว Redeploy
            </div>
          ) : (
            <>
              {(!status || status.needsId) && (
                <label>
                  <span>Login ID</span>
                  <input value={loginId} onChange={(e) => setLoginId(e.target.value)} autoComplete="username" autoFocus required />
                </label>
              )}
              <label>
                <span>Password</span>
                <div className="pw">
                  <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                  <button type="button" className="btn ghost sm" onClick={() => setShowPw((v) => !v)} tabIndex={-1}>
                    {showPw ? "ซ่อน" : "แสดง"}
                  </button>
                </div>
              </label>
              <label>
                <span>ชื่อของคุณ <em className="muted" style={{ fontStyle: "normal", fontWeight: 400 }}>(แสดงในประวัติว่าใครบันทึก / Complete)</em></span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น สมชาย (Production)" maxLength={60} required />
              </label>
              {error && <div className="banner warn" style={{ margin: "0 0 12px" }}>{error}</div>}
              <button className="btn primary" style={{ width: "100%", padding: "10px" }} disabled={busy}>
                {busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
              </button>
            </>
          )}
        </div>
      </form>
    </main>
  );
}
