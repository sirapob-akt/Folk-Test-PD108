"use client";
// ตัวช่วยฝั่ง browser
import { useEffect, useState } from "react";

const KEY = "pd108_user";

export function useUser() {
  const [user, setUserState] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      setUserState(localStorage.getItem(KEY) || "");
    } catch {
      setUserState("");
    }
    setLoaded(true);
  }, []);
  const setUser = (name) => {
    const v = name.trim().slice(0, 60);
    try {
      localStorage.setItem(KEY, v);
    } catch {}
    setUserState(v);
  };
  return { user: user || "", setUser, loaded };
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtDateTime(isoStr) {
  if (!isoStr) return "";
  return new Date(isoStr).toLocaleString("th-TH", {
    day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

export function fmtDate(isoStr) {
  if (!isoStr) return "";
  return new Date(isoStr).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
}

export function monthsAgo(isoStr) {
  if (!isoStr) return 0;
  const d = new Date(isoStr);
  const n = new Date();
  return (n.getFullYear() - d.getFullYear()) * 12 + (n.getMonth() - d.getMonth()) - (n.getDate() < d.getDate() ? 1 : 0);
}

export async function api(url, opts = {}) {
  const r = await fetch(url, {
    cache: "no-store",
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    body: opts.body && typeof opts.body !== "string" ? JSON.stringify(opts.body) : opts.body,
  });
  if (r.status === 401) {
    window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
    throw new Error("กรุณาเข้าสู่ระบบ");
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(j.error || `เกิดข้อผิดพลาด (${r.status})`);
    e.status = r.status;
    e.data = j;
    throw e;
  }
  return j;
}
