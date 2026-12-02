// ระบบเข้าสู่ระบบด้วย Login ID + Password ร่วม (ตั้งค่าใน Environment Variables)
//   SITE_LOGIN_ID   = ชื่อผู้ใช้สำหรับเข้าเว็บ
//   SITE_PASSWORD   = รหัสผ่าน
//   SESSION_SECRET  = ข้อความสุ่มยาว ๆ (เปลี่ยนเมื่ออยากให้ทุกคนล็อกอินใหม่)
export const AUTH_COOKIE = "pd108_auth";

export const loginId = () => process.env.SITE_LOGIN_ID || "";
export const authConfigured = () => Boolean(process.env.SITE_PASSWORD);
// บน Vercel บังคับล็อกอินเสมอ (ถ้ายังไม่ตั้งค่าจะเข้าเว็บไม่ได้) / บนเครื่องตัวเองถ้าไม่ตั้งค่าจะข้ามการล็อกอิน
export const authRequired = () => authConfigured() || Boolean(process.env.VERCEL);

export async function expectedToken() {
  const raw = `${loginId()}|${process.env.SITE_PASSWORD}|${process.env.SESSION_SECRET || "pd108"}`;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isLoggedIn(cookieValue) {
  if (!authRequired()) return true;
  if (!authConfigured() || !cookieValue) return false;
  return cookieValue === (await expectedToken());
}
