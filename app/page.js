"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar, NameModal, Confirm, useToast } from "./components";
import { useUser, api, fmtDateTime, monthsAgo } from "@/lib/client";
import { RETENTION_MONTHS } from "@/lib/checklist";

function Highlight({ text, q }) {
  if (!q || !text) return text || null;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

const projNo = (c) => [c.projectNoAKJ && `AKJ ${c.projectNoAKJ}`, c.projectNoAKT && `AKT ${c.projectNoAKT}`].filter(Boolean).join(" · ");

export default function Home() {
  const router = useRouter();
  const { user, setUser, loaded } = useUser();
  const [askName, setAskName] = useState(false);
  const [toastNode, toast] = useToast();

  const [all, setAll] = useState(null);
  const [storage, setStorage] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [filter, setFilter] = useState(""); // คำค้นที่ใช้กรองตาราง
  const [selected, setSelected] = useState(new Set());
  const [confirmDel, setConfirmDel] = useState(null);
  const [busy, setBusy] = useState(false);

  // ช่องค้นหา + คำแนะนำ
  const [q, setQ] = useState("");
  const [sugs, setSugs] = useState([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const j = await api(`/api/checklists?limit=500`);
      setAll(j.items);
      setStorage(j.storage);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 20000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (loaded && !user) setAskName(true);
  }, [loaded, user]);

  // ดึงคำแนะนำจาก server (debounce)
  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setSugs([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const j = await api(`/api/checklists?q=${encodeURIComponent(term)}&limit=8`);
        setSugs(j.items);
        setHi(-1);
      } catch {}
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const h = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const onKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHi((h) => Math.min(sugs.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => Math.max(-1, h - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (hi >= 0 && sugs[hi]) router.push(`/c/${sugs[hi].id}`);
      else {
        setFilter(q.trim());
        setOpen(false);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const rows = useMemo(() => {
    if (!all) return [];
    const f = filter.toLowerCase();
    return all.filter(
      (c) =>
        (tab === "all" || c.status === tab || (tab === "expired" && isExpired(c))) &&
        (!f || [c.projectTitle, c.projectNoAKJ, c.projectNoAKT, c.client, c.bookletNo].some((v) => (v || "").toLowerCase().includes(f)))
    );
  }, [all, tab, filter]);

  const counts = useMemo(() => {
    const a = all || [];
    return {
      all: a.length,
      draft: a.filter((c) => c.status === "draft").length,
      completed: a.filter((c) => c.status === "completed").length,
      expired: a.filter(isExpired).length,
    };
  }, [all]);

  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)));

  async function doDelete() {
    setBusy(true);
    try {
      await api("/api/checklists", { method: "DELETE", body: { ids: confirmDel.ids } });
      toast(`ลบแล้ว ${confirmDel.ids.length} รายการ`);
      setSelected(new Set());
      setConfirmDel(null);
      load();
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  }

  const delTargets = (ids) => (all || []).filter((c) => ids.includes(c.id));

  async function exportExcel(ids) {
    if (!ids.length) return toast("ไม่มีรายการให้ Export", true);
    try {
      const r = await fetch("/api/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
      if (r.status === 401) return (location.href = "/login");
      if (!r.ok) throw new Error("Export ไม่สำเร็จ");
      const blob = await r.blob();
      const name = /filename="([^"]+)"/.exec(r.headers.get("Content-Disposition") || "")?.[1] || "PD-108_list.xlsx";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      toast(e.message, true);
    }
  }

  return (
    <>
      <TopBar user={user} onChangeUser={() => setAskName(true)} />
      <main className="wrap">
        {storage === "memory" && (
          <div className="banner warn">
            ⚠ โหมดทดลอง: ยังไม่ได้เชื่อมฐานข้อมูล Neon ข้อมูลจะหายเมื่อเซิร์ฟเวอร์รีสตาร์ท (ดูวิธีเชื่อมใน README)
          </div>
        )}
        {error && <div className="banner warn">⚠ {error}</div>}

        <div className="page-head">
          <div>
            <h1>Printing Project Checklist</h1>
            <div className="muted small">PD-108 Ver 1.3 (Eff. 6 Jul 2026) · เก็บข้อมูล {RETENTION_MONTHS} เดือนหลังจบโปรเจกต์</div>
          </div>
          <div className="row">
            <button className="btn" onClick={() => exportExcel(rows.map((r) => r.id))} title="Export รายการที่แสดงอยู่เป็น Excel">
              ⬇ Export Excel
            </button>
            <a className="btn primary" href="/c/new">＋ สร้าง Checklist ใหม่</a>
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <div className="search" ref={boxRef}>
              <span className="ic">🔍</span>
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setOpen(true);
                  if (!e.target.value) setFilter("");
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKey}
                placeholder="ค้นหาเลขโปรเจกต์ (AKJ / AKT), ชื่อโปรเจกต์, ลูกค้า, Booklet No."
                aria-label="ค้นหา"
              />
              {open && q.trim() && (
                <div className="suggest" role="listbox">
                  {sugs.length === 0 && <div className="empty">ไม่พบรายการที่ตรงกับ “{q}”</div>}
                  {sugs.map((s, i) => (
                    <button key={s.id} className={i === hi ? "on" : ""} onMouseEnter={() => setHi(i)} onClick={() => router.push(`/c/${s.id}`)}>
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="no">
                          <Highlight text={projNo(s) || "ไม่มีเลขโปรเจกต์"} q={q.trim()} />
                        </span>
                        <span className={`badge ${s.status}`}>{s.status === "completed" ? "Complete" : "กำลังทำ"}</span>
                      </div>
                      <div className="t">
                        <Highlight text={s.projectTitle || "(ไม่มีชื่อ)"} q={q.trim()} />
                        {s.client && (
                          <span className="muted"> · <Highlight text={s.client} q={q.trim()} /></span>
                        )}
                      </div>
                    </button>
                  ))}
                  {sugs.length > 0 && (
                    <button onClick={() => { setFilter(q.trim()); setOpen(false); }} className="muted small">
                      ⏎ แสดงผลทั้งหมดที่ตรงกับ “{q.trim()}” ในตาราง
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="spacer" />
            <div className="tabs">
              {[
                ["all", "ทั้งหมด"],
                ["draft", "กำลังทำ"],
                ["completed", "Complete"],
                ["expired", `ครบ ${RETENTION_MONTHS} เดือน`],
              ].map(([k, label]) => (
                <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => { setTab(k); setSelected(new Set()); }}>
                  {label}<b>{counts[k]}</b>
                </button>
              ))}
            </div>
          </div>

          {filter && (
            <div className="card-b" style={{ paddingBottom: 0 }}>
              <span className="badge old">กรอง: “{filter}”</span>{" "}
              <button className="btn ghost sm" onClick={() => { setFilter(""); setQ(""); }}>ล้าง</button>
            </div>
          )}

          {selected.size > 0 && (
            <div className="card-b row" style={{ paddingBottom: 0 }}>
              <b>เลือก {selected.size} รายการ</b>
              <button className="btn sm" onClick={() => exportExcel(rows.filter((r) => selected.has(r.id)).map((r) => r.id))}>⬇ Export ที่เลือก</button>
              <button className="btn danger sm" onClick={() => setConfirmDel({ ids: [...selected] })}>🗑 ลบที่เลือก</button>
              <button className="btn ghost sm" onClick={() => setSelected(new Set())}>ยกเลิกเลือก</button>
            </div>
          )}

          {all === null ? (
            <div className="empty-box">กำลังโหลด…</div>
          ) : rows.length === 0 ? (
            <div className="empty-box">
              {all.length === 0 ? (
                <>
                  ยังไม่มี checklist<br /><br />
                  <a className="btn primary" href="/c/new">＋ สร้าง Checklist แรก</a>
                </>
              ) : (
                "ไม่พบรายการ"
              )}
            </div>
          ) : (
            <div className="table-wrap" style={{ marginTop: 10 }}>
              <table className="list">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}><input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="เลือกทั้งหมด" /></th>
                    <th>Project No.</th>
                    <th>Project Title</th>
                    <th>Client</th>
                    <th>สถานะ</th>
                    <th>ความคืบหน้า</th>
                    <th>อัปเดตล่าสุด</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
                    return (
                      <tr key={c.id}>
                        <td><input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} aria-label="เลือก" /></td>
                        <td className="nowrap small">
                          {c.projectNoAKJ && <div><span className="muted">AKJ</span> <b>{c.projectNoAKJ}</b></div>}
                          {c.projectNoAKT && <div><span className="muted">AKT</span> <b>{c.projectNoAKT}</b></div>}
                          {!c.projectNoAKJ && !c.projectNoAKT && <span className="muted">–</span>}
                        </td>
                        <td className="title">
                          <a href={`/c/${c.id}`}>{c.projectTitle || "(ไม่มีชื่อ)"}</a>
                          {c.bookletNo && <div className="muted small">Booklet {c.bookletNo}</div>}
                        </td>
                        <td>{c.client || <span className="muted">–</span>}</td>
                        <td>
                          <span className={`badge ${c.status}`}>{c.status === "completed" ? "✓ Complete" : "กำลังทำ"}</span>
                          {c.ng > 0 && <> <span className="badge ng">NG {c.ng}</span></>}
                          {isExpired(c) && <div style={{ marginTop: 4 }}><span className="badge old" title="Complete เกิน 3 เดือนแล้ว ลบได้">ครบ {RETENTION_MONTHS} เดือน</span></div>}
                        </td>
                        <td style={{ minWidth: 110 }}>
                          <div className={`progress ${pct === 100 ? "full" : ""}`}><i style={{ width: `${pct}%` }} /></div>
                          <div className="muted small">{c.done}/{c.total}</div>
                        </td>
                        <td className="small nowrap">
                          {fmtDateTime(c.updatedAt)}
                          <div className="muted">{c.updatedBy}</div>
                        </td>
                        <td className="nowrap">
                          <a className="btn sm" href={`/c/${c.id}`}>{c.status === "completed" ? "ดู" : "เปิด"}</a>{" "}
                          <a className="btn ghost sm" href={`/api/checklists/${c.id}/export`} title="ดาวน์โหลดแบบฟอร์ม Excel">⬇ xlsx</a>{" "}
                          <button className="btn ghost sm" title="ลบ" onClick={() => setConfirmDel({ ids: [c.id] })}>🗑</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {confirmDel && (
        <Confirm
          title={`ลบ ${confirmDel.ids.length} รายการ?`}
          okText="ลบถาวร"
          okClass="danger solid"
          busy={busy}
          onOk={doDelete}
          onCancel={() => setConfirmDel(null)}
        >
          <p>ข้อมูลจะถูกลบออกจากฐานข้อมูลถาวร กู้คืนไม่ได้</p>
          <ul className="small" style={{ maxHeight: 160, overflow: "auto", paddingLeft: 18 }}>
            {delTargets(confirmDel.ids).map((c) => (
              <li key={c.id}>{projNo(c) || "–"} — {c.projectTitle || "(ไม่มีชื่อ)"}</li>
            ))}
          </ul>
        </Confirm>
      )}
      {askName && (
        <NameModal initial={user} onSave={(n) => { setUser(n); setAskName(false); }} onClose={() => setAskName(false)} />
      )}
      {toastNode}
    </>
  );
}

function isExpired(c) {
  return c.status === "completed" && monthsAgo(c.completedAt) >= RETENTION_MONTHS;
}
