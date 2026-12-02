import { NextResponse } from "next/server";
import { AUTH_COOKIE, authConfigured, authRequired, expectedToken, loginId } from "@/lib/auth";

// สถานะการตั้งค่า (ให้หน้า login แสดงข้อความถ้ายังไม่ได้ตั้งค่า)
export async function GET() {
  return NextResponse.json({ required: authRequired(), configured: authConfigured(), needsId: Boolean(loginId()) });
}

export async function POST(req) {
  if (!authRequired()) return NextResponse.json({ ok: true });
  if (!authConfigured())
    return NextResponse.json({ error: "ผู้ดูแลยังไม่ได้ตั้งค่า SITE_LOGIN_ID / SITE_PASSWORD บน Vercel" }, { status: 503 });

  const body = await req.json().catch(() => ({}));
  const idOk = !loginId() || String(body.loginId || "").trim() === loginId();
  const pwOk = String(body.password || "") === process.env.SITE_PASSWORD;
  if (!idOk || !pwOk) {
    await new Promise((r) => setTimeout(r, 700)); // ชะลอการเดารหัส
    return NextResponse.json({ error: "Login ID หรือ Password ไม่ถูกต้อง" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, await expectedToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

// ออกจากระบบ
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
