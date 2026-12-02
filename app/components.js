"use client";
// ส่วนประกอบที่ใช้ร่วมกัน: แถบด้านบน, หน้าต่างถามชื่อ, กล่องยืนยัน, toast
import { useEffect, useState } from "react";

export function TopBar({ user, onChangeUser, children }) {
  return (
    <header className="topbar">
      <div className="topbar-in">
        <a href="/" className="brand">
          <img src="/icon.svg" alt="" />
          <span>
            PD-108 Checklist
            <small>Printing Project Checklist · Ver 1.3</small>
          </span>
        </a>
        <div className="spacer" />
        {children}
        {user && (
          <button className="btn ghost sm no-print" onClick={onChangeUser} title="เปลี่ยนชื่อผู้ใช้">
            👤 {user}
          </button>
        )}
        <LogoutButton />
      </div>
    </header>
  );
}

export function LogoutButton() {
  return (
    <button
      className="btn ghost sm no-print"
      title="ออกจากระบบ"
      onClick={async () => {
        if (!confirm("ออกจากระบบ?")) return;
        await fetch("/api/login", { method: "DELETE" }).catch(() => {});
        location.href = "/login";
      }}
    >
      ⏻ <span className="lbl">ออกจากระบบ</span>
    </button>
  );
}

export function NameModal({ initial = "", onSave, onClose }) {
  const [name, setName] = useState(initial);
  return (
    <div className="overlay">
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave(name);
        }}
      >
        <h3>ชื่อผู้ใช้งาน</h3>
        <p className="muted small">ชื่อนี้จะถูกบันทึกว่าใครเป็นคนกรอก / บันทึก / Complete checklist</p>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น สมชาย (Production)" maxLength={60} />
        <div className="row">
          {onClose && initial && (
            <button type="button" className="btn ghost" onClick={onClose}>ยกเลิก</button>
          )}
          <button className="btn primary" disabled={!name.trim()}>ตกลง</button>
        </div>
      </form>
    </div>
  );
}

export function Confirm({ title, children, okText = "ยืนยัน", okClass = "primary", onOk, onCancel, busy }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCancel]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal">
        <h3>{title}</h3>
        {children}
        <div className="row">
          <button className="btn ghost" onClick={onCancel} disabled={busy}>ยกเลิก</button>
          <button className={`btn ${okClass}`} onClick={onOk} disabled={busy}>{busy ? "กำลังดำเนินการ…" : okText}</button>
        </div>
      </div>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.err ? 4500 : 2200);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast ? <div className={`toast ${toast.err ? "err" : ""}`}>{toast.msg}</div> : null;
  return [node, (msg, err = false) => setToast({ msg, err, k: Date.now() })];
}
