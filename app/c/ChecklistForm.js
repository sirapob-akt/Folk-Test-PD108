"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar, NameModal, Confirm, useToast, LogoutButton } from "../components";
import PrintSheet from "./PrintSheet";
import { useUser, api, today, fmtDateTime } from "@/lib/client";
import {
  SECTIONS, PRINT_TYPES, FINAL_OUTPUTS, FILE_TYPES, SPEC_FIELDS,
  FORM_TITLE, FORM_FOOTER, emptyData, stats, sectionStats, latestResult,
} from "@/lib/checklist";

const ACTION_TH = { create: "สร้าง", save: "บันทึก", complete: "Complete", reopen: "เปิดแก้ไขอีกครั้ง" };

export default function ChecklistForm({ id }) {
  const router = useRouter();
  const { user, setUser, loaded } = useUser();
  const [askName, setAskName] = useState(false);
  const [toastNode, toast] = useToast();

  const [meta, setMeta] = useState(null); // ข้อมูลจาก server (ไม่รวม data)
  const [data, setData] = useState(id ? null : emptyData());
  const [savedJson, setSavedJson] = useState(id ? null : JSON.stringify(emptyData()));
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null); // complete | delete | conflict | reopen
  const [remoteChange, setRemoteChange] = useState(null);

  const dirty = data && savedJson !== null && JSON.stringify(data) !== savedJson;
  const readOnly = meta?.status === "completed";
  const versionRef = useRef(null);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  const applyServer = useCallback((item) => {
    const { data: d, ...m } = item;
    setMeta(m);
    versionRef.current = m.version;
    const merged = { ...emptyData(), ...d, header: { ...emptyData().header, ...d.header }, approval: { ...emptyData().approval, ...d.approval } };
    setData(merged);
    setSavedJson(JSON.stringify(merged));
    setRemoteChange(null);
  }, []);

  // โหลดข้อมูล
  useEffect(() => {
    if (!id) return;
    api(`/api/checklists/${id}`)
      .then(applyServer)
      .catch((e) => (e.status === 404 ? setNotFound(true) : toast(e.message, true)));
  }, [id, applyServer]); // eslint-disable-line react-hooks/exhaustive-deps

  // ตรวจว่ามีคนอื่นแก้ไขหรือไม่ ทุก 15 วินาที
  useEffect(() => {
    if (!id) return;
    const t = setInterval(async () => {
      if (document.visibilityState !== "visible" || versionRef.current == null) return;
      try {
        const item = await api(`/api/checklists/${id}`);
        if (item.version !== versionRef.current) {
          if (!dirtyRef.current) {
            applyServer(item);
            toast(`อัปเดตข้อมูลล่าสุดจาก ${item.updatedBy || "ผู้ใช้อื่น"}`);
          } else setRemoteChange(item);
        }
      } catch {}
    }, 15000);
    return () => clearInterval(t);
  }, [id, applyServer]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loaded && !user) setAskName(true);
  }, [loaded, user]);

  // เตือนก่อนออกจากหน้าเมื่อยังไม่บันทึก
  useEffect(() => {
    const h = (e) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  /* ---------------- บันทึก / Complete ---------------- */

  async function send(action, { force = false } = {}) {
    if (!user) return setAskName(true);
    setSaving(true);
    try {
      let item;
      if (!id) {
        item = await api("/api/checklists", { method: "POST", body: { data, user } });
        if (action === "complete") {
          item = await api(`/api/checklists/${item.id}`, { method: "PUT", body: { action, data, version: item.version, user } });
        }
        applyServer(item);
        router.replace(`/c/${item.id}`);
      } else {
        const version = force && remoteChange ? remoteChange.version : force && dialog?.current ? dialog.current.version : versionRef.current;
        item = await api(`/api/checklists/${id}`, {
          method: "PUT",
          body: { action, data: action === "reopen" ? undefined : data, version, user },
        });
        applyServer(item);
      }
      setDialog(null);
      toast(action === "complete" ? "Complete แล้ว ✓ บันทึกเก็บในฐานข้อมูลเรียบร้อย" : action === "reopen" ? "เปิดแก้ไขแล้ว" : "บันทึกแล้ว ✓");
      return item;
    } catch (e) {
      if (e.status === 409) setDialog({ type: "conflict", action, current: e.data.current, msg: e.message });
      else if (e.status === 423) {
        applyServer(e.data.current);
        toast(e.message, true);
      } else toast(e.message, true);
    } finally {
      setSaving(false);
    }
  }

  // Export Excel (ตามแบบฟอร์ม PD-108) — ถ้ายังไม่บันทึกจะบันทึกให้ก่อน
  async function exportExcel() {
    let targetId = id;
    if (!id || (dirty && !readOnly)) {
      const item = await send("save");
      if (!item) return;
      targetId = item.id;
    }
    window.location.href = `/api/checklists/${targetId}/export`;
  }

  async function doDelete() {
    setSaving(true);
    try {
      await api(`/api/checklists/${id}`, { method: "DELETE" });
      dirtyRef.current = false;
      router.push("/");
    } catch (e) {
      toast(e.message, true);
      setSaving(false);
    }
  }

  // Ctrl+S
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!readOnly && !saving) send("save");
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  /* ---------------- แก้ไขข้อมูล ---------------- */

  const setHeader = (k, v) => setData((d) => ({ ...d, header: { ...d.header, [k]: v } }));
  const toggleList = (k, v) =>
    setData((d) => {
      const list = d.header[k];
      return { ...d, header: { ...d.header, [k]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] } };
    });
  const setItem = (itemId, patch) =>
    setData((d) => ({ ...d, items: { ...d.items, [itemId]: { ...(d.items[itemId] || {}), ...patch } } }));
  const setResult = (itemId, round, value) => {
    const cur = data.items[itemId] || {};
    const k = round === 1 ? "f" : "s";
    const dk = round === 1 ? "fd" : "sd";
    if (cur[k] === value) setItem(itemId, { [k]: "", [dk]: "" });
    else setItem(itemId, { [k]: value, [dk]: cur[dk] || today() });
  };
  const markAllOk = (section) =>
    setData((d) => {
      const items = { ...d.items };
      const t = today();
      section.items.forEach((it) => {
        if (!it.id) return;
        const cur = items[it.id] || {};
        if (!cur.f) items[it.id] = { ...cur, f: "OK", fd: cur.fd || t };
      });
      return { ...d, items };
    });

  const total = useMemo(() => (data ? stats(data) : null), [data]);

  /* ---------------- render ---------------- */

  if (notFound)
    return (
      <>
        <TopBar user={user} onChangeUser={() => setAskName(true)} />
        <main className="wrap"><div className="card empty-box" style={{ marginTop: 30 }}>
          <h2>ไม่พบ checklist นี้</h2><p>อาจถูกลบไปแล้ว</p><a className="btn primary" href="/">กลับหน้ารายการ</a>
        </div></main>
      </>
    );
  if (!data) return (<><TopBar user={user} /><main className="wrap"><div className="empty-box">กำลังโหลด…</div></main></>);

  const h = data.header;
  const titleText = [h.projectNoAKJ && `AKJ ${h.projectNoAKJ}`, h.projectNoAKT && `AKT ${h.projectNoAKT}`].filter(Boolean).join(" / ") || "Checklist ใหม่";
  let no = 0;

  return (
    <>
      <header className="topbar formbar">
        <div className="topbar-in">
          <a className="btn ghost sm" href="/" onClick={(e) => { if (dirty && !confirm("ยังไม่ได้บันทึก ออกจากหน้านี้หรือไม่?")) e.preventDefault(); else dirtyRef.current = false; }}>
            ← รายการ
          </a>
          <div className="title">
            <h1>{titleText}{h.projectTitle ? ` — ${h.projectTitle}` : ""}</h1>
            <div className="row" style={{ gap: 6 }}>
              {meta && <span className={`badge ${meta.status}`}>{meta.status === "completed" ? "✓ Complete" : "กำลังทำ"}</span>}
              {!meta && <span className="badge draft">ยังไม่บันทึก</span>}
              <span className={`save-state ${dirty ? "dirty" : ""}`}>
                {dirty ? "● มีการแก้ไขที่ยังไม่บันทึก" : meta ? `บันทึกล่าสุด ${fmtDateTime(meta.updatedAt)} โดย ${meta.updatedBy}` : ""}
              </span>
            </div>
          </div>
          <div className="actions">
            {!readOnly ? (
              <>
                <button className="btn primary" onClick={() => send("save")} disabled={saving || (!dirty && !!meta)} title="Ctrl+S">
                  💾 <span className="lbl">บันทึก</span>
                </button>
                <button className="btn success" onClick={() => setDialog({ type: "complete" })} disabled={saving}>
                  ✓ <span className="lbl">Complete</span>
                </button>
              </>
            ) : (
              <button className="btn" onClick={() => setDialog({ type: "reopen" })} disabled={saving}>✎ <span className="lbl">เปิดแก้ไขอีกครั้ง</span></button>
            )}
            <button className="btn" onClick={exportExcel} disabled={saving} title="ดาวน์โหลดเป็นไฟล์ Excel ตามแบบฟอร์ม PD-108">⬇ <span className="lbl">Excel</span></button>
            <button className="btn" onClick={() => window.print()} title="พิมพ์ / บันทึกเป็น PDF (A4 แนวตั้ง 2 หน้า)">🖨 <span className="lbl">พิมพ์</span></button>
            {id && <button className="btn danger" onClick={() => setDialog({ type: "delete" })} title="ลบ">🗑</button>}
            {user && <button className="btn ghost sm" onClick={() => setAskName(true)}>👤 {user}</button>}
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="wrap screen-only">
        {readOnly && (
          <div className="banner ok">
            ✓ Checklist นี้ Complete แล้วโดย <b>{meta.completedBy}</b> เมื่อ {fmtDateTime(meta.completedAt)} — แสดงแบบอ่านอย่างเดียว
          </div>
        )}
        {remoteChange && (
          <div className="banner info">
            ⓘ {remoteChange.updatedBy || "ผู้ใช้อื่น"} เพิ่งบันทึก checklist นี้ ({fmtDateTime(remoteChange.updatedAt)}) ขณะที่คุณยังไม่ได้บันทึก
            <button className="btn sm" onClick={() => applyServer(remoteChange)}>โหลดของเขา (ทิ้งที่ฉันแก้)</button>
            <button className="btn sm" onClick={() => send("save", { force: true })}>บันทึกของฉันทับ</button>
          </div>
        )}

        {/* สรุปความคืบหน้า */}
        <div className="summary no-print">
          <a href="#header">
            <div className="n">ภาพรวม</div>
            <div className="p">
              <div className={`progress ${total.done === total.total ? "full" : ""}`}><i style={{ width: `${(total.done / total.total) * 100}%` }} /></div>
              {total.done}/{total.total}
              {total.ng > 0 && <span className="badge ng">NG {total.ng}</span>}
            </div>
          </a>
          {SECTIONS.map((s) => {
            const st = sectionStats(s, data);
            return (
              <a key={s.id} href={`#sec-${s.id}`}>
                <div className="n">{s.title}</div>
                <div className="p">
                  <div className={`progress ${st.done === st.total ? "full" : ""}`}><i style={{ width: `${(st.done / st.total) * 100}%` }} /></div>
                  {st.done}/{st.total}
                  {st.ng > 0 && <span className="badge ng">NG {st.ng}</span>}
                </div>
              </a>
            );
          })}
        </div>

        <fieldset disabled={readOnly}>
          {/* ---------- ส่วนหัว ---------- */}
          <div className="card section" id="header">
            <div className="form-title">
              <h2>{FORM_TITLE}</h2>
            </div>
            <div className="card-b">
              <div className="hgrid">
                <label className="c8"><span>Project Title</span>
                  <input value={h.projectTitle} onChange={(e) => setHeader("projectTitle", e.target.value)} />
                </label>
                <label className="c4"><span>Project No. (AKJ)</span>
                  <input value={h.projectNoAKJ} onChange={(e) => setHeader("projectNoAKJ", e.target.value)} />
                </label>
                <label className="c4"><span>Booklet No.</span>
                  <input value={h.bookletNo} onChange={(e) => setHeader("bookletNo", e.target.value)} />
                </label>
                <label className="c4"><span>Client</span>
                  <input value={h.client} onChange={(e) => setHeader("client", e.target.value)} />
                </label>
                <label className="c4"><span>Project No. (AKT)</span>
                  <input value={h.projectNoAKT} onChange={(e) => setHeader("projectNoAKT", e.target.value)} />
                </label>
                <label className="c4"><span>Lang</span>
                  <input value={h.lang} onChange={(e) => setHeader("lang", e.target.value)} />
                </label>
              </div>

              <div className="hsep" />

              <div className="hgrid">
                <div className="c6">
                  <div className="group-title">รูปแบบงานพิมพ์ (Print Type)</div>
                  <Checks options={PRINT_TYPES} value={h.printType} onToggle={(v) => toggleList("printType", v)}
                    other={h.printTypeOther} onOther={(v) => setHeader("printTypeOther", v)} />
                  <div className="group-title" style={{ marginTop: 14 }}>ไฟล์งานพิมพ์ (Printing File Type)</div>
                  <Checks options={FILE_TYPES} value={h.fileType} onToggle={(v) => toggleList("fileType", v)} />
                  <div className="group-title" style={{ marginTop: 14 }}>งานพิมพ์สำเร็จ (Final Output)</div>
                  <Checks options={FINAL_OUTPUTS} value={h.finalOutput} onToggle={(v) => toggleList("finalOutput", v)}
                    other={h.finalOutputOther} onOther={(v) => setHeader("finalOutputOther", v)} />
                </div>
                <div className="c6">
                  <div className="hgrid">
                    {SPEC_FIELDS.map((f) => (
                      <label key={f.id} className="c12">
                        <span>{f.label}</span>
                        <div className="unit">
                          <input value={h[f.id]} onChange={(e) => setHeader(f.id, e.target.value)} inputMode={f.unit ? "decimal" : undefined} />
                          {f.unit && <em>{f.unit}</em>}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- รายการตรวจสอบ ---------- */}
          {SECTIONS.map((sec) => {
            const st = sectionStats(sec, data);
            return (
              <section className="section" id={`sec-${sec.id}`} key={sec.id}>
                <div className="sec-head">
                  <h2>{sec.title}</h2>
                  <span className="meta">{st.done}/{st.total} ข้อ{st.ng ? ` · NG ${st.ng}` : ""}</span>
                  <div className="spacer" />
                  {!readOnly && <button type="button" className="btn sm" onClick={() => markAllOk(sec)} title="ตั้งค่า FIRST = OK ให้ทุกข้อที่ยังว่าง">OK ทั้งหมด (FIRST)</button>}
                </div>
                <div className="sec-body">
                  <div className="it-head">
                    <div />
                    <div>ITEMS</div>
                    <div className="rc">FIRST · OK / NG / DATE</div>
                    <div className="rc">SECOND · OK / NG / DATE</div>
                  </div>
                  {sec.items.map((it, idx) => {
                    if (it.sub) return <div className="sub-h" key={`sub${idx}`}>{it.sub}</div>;
                    no++;
                    const v = data.items[it.id] || {};
                    const isNg = latestResult(v) === "NG";
                    return (
                      <div className={`it ${isNg ? "is-ng" : ""} ${it.note ? "is-note" : ""}`} key={it.id}>
                        <div className="no">{no}.</div>
                        <div className="txt">
                          {it.text}
                          {(it.choices || it.input) && (
                            <div className="extra">
                              {it.choices?.map((c) => (
                                <button type="button" key={c} className={`chip ${v.c === c ? "on" : ""}`}
                                  onClick={() => setItem(it.id, { c: v.c === c ? "" : c })}>
                                  {v.c === c ? "☑" : "☐"} {c}
                                </button>
                              ))}
                              {it.input && (
                                <input type="text" placeholder={it.input.label} value={v.t || ""} onChange={(e) => setItem(it.id, { t: e.target.value })} aria-label={it.input.label} />
                              )}
                            </div>
                          )}
                        </div>
                        <ResultCell label="FIRST" value={v.f} date={v.fd} onSet={(r) => setResult(it.id, 1, r)} onDate={(d) => setItem(it.id, { fd: d })} />
                        <ResultCell label="SECOND" value={v.s} date={v.sd} onSet={(r) => setResult(it.id, 2, r)} onDate={(d) => setItem(it.id, { sd: d })} />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* ---------- Remark / Approved ---------- */}
          <div className="card section">
            <div className="card-h"><h2>Remark</h2></div>
            <div className="card-b">
              <textarea value={data.remark} onChange={(e) => setData((d) => ({ ...d, remark: e.target.value }))} placeholder="หมายเหตุเพิ่มเติม" />
            </div>
          </div>

          <div className="card section">
            <div className="card-h"><h2>Approved by</h2></div>
            <div className="card-b approve">
              {[["production", "Production"], ["sales", "Sales"]].map(([k, label]) => (
                <div className="box" key={k}>
                  <b>{label}</b>
                  <div className="row" style={{ flexWrap: "nowrap" }}>
                    <input placeholder="ชื่อผู้อนุมัติ" value={data.approval[k]} onChange={(e) => setData((d) => ({ ...d, approval: { ...d.approval, [k]: e.target.value } }))} />
                    <input type="date" value={data.approval[`${k}Date`]} onChange={(e) => setData((d) => ({ ...d, approval: { ...d.approval, [`${k}Date`]: e.target.value } }))} aria-label={`วันที่ ${label}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </fieldset>

        {meta?.log?.length > 0 && (
          <div className="card section no-print">
            <div className="card-h"><h2>ประวัติการแก้ไข</h2></div>
            <div className="card-b">
              <ul className="log">
                {[...meta.log].reverse().map((l, i) => (
                  <li key={i}><span className="muted nowrap">{fmtDateTime(l.t)}</span> <b>{ACTION_TH[l.a] || l.a}</b> <span>โดย {l.u}</span></li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="form-foot">{FORM_FOOTER}</div>
      </main>

      <PrintSheet data={data} />

      {/* ---------- dialogs ---------- */}
      {dialog?.type === "complete" && (
        <Confirm title="Complete checklist นี้?" okText="✓ ยืนยัน Complete" okClass="success" busy={saving}
          onOk={() => send("complete")} onCancel={() => setDialog(null)}>
          <p>ระบบจะบันทึก checklist และเก็บไว้ในฐานข้อมูลเป็นงานที่จบแล้ว (แก้ไขไม่ได้ จนกว่าจะกด “เปิดแก้ไขอีกครั้ง”)</p>
          {total.done < total.total && <p className="banner warn" style={{ margin: "8px 0" }}>ยังไม่ได้ตรวจ {total.total - total.done} ข้อ (จาก {total.total})</p>}
          {total.ng > 0 && <p className="banner warn" style={{ margin: "8px 0", color: "var(--ng)", background: "var(--ng-soft)" }}>มีข้อที่เป็น NG {total.ng} ข้อ</p>}
          {!h.projectNoAKJ && !h.projectNoAKT && !h.projectTitle && <p className="banner warn" style={{ margin: "8px 0" }}>ยังไม่ได้กรอกเลขโปรเจกต์หรือชื่อโปรเจกต์</p>}
        </Confirm>
      )}
      {dialog?.type === "reopen" && (
        <Confirm title="เปิดแก้ไขอีกครั้ง?" okText="เปิดแก้ไข" busy={saving} onOk={() => send("reopen")} onCancel={() => setDialog(null)}>
          <p>สถานะจะกลับเป็น “กำลังทำ” และต้องกด Complete ใหม่เมื่อแก้ไขเสร็จ</p>
        </Confirm>
      )}
      {dialog?.type === "delete" && (
        <Confirm title="ลบ checklist นี้?" okText="ลบถาวร" okClass="danger solid" busy={saving} onOk={doDelete} onCancel={() => setDialog(null)}>
          <p><b>{titleText}</b>{h.projectTitle ? ` — ${h.projectTitle}` : ""}</p>
          <p>ข้อมูลจะถูกลบออกจากฐานข้อมูลถาวร กู้คืนไม่ได้</p>
        </Confirm>
      )}
      {dialog?.type === "conflict" && (
        <Confirm title="มีคนอื่นแก้ไข checklist นี้ไปแล้ว" okText="บันทึกของฉันทับ" okClass="danger solid" busy={saving}
          onOk={() => send(dialog.action, { force: true })}
          onCancel={() => setDialog(null)}>
          <p>{dialog.msg} ({fmtDateTime(dialog.current.updatedAt)})</p>
          <p className="small muted">เลือก “บันทึกของฉันทับ” เพื่อใช้ข้อมูลของคุณ หรือ</p>
          <button className="btn sm" onClick={() => { applyServer(dialog.current); setDialog(null); }}>โหลดข้อมูลล่าสุดของเขา (ทิ้งที่ฉันแก้)</button>
        </Confirm>
      )}
      {askName && <NameModal initial={user} onSave={(n) => { setUser(n); setAskName(false); }} onClose={() => setAskName(false)} />}
      {toastNode}
    </>
  );
}

function Checks({ options, value, onToggle, other, onOther }) {
  return (
    <div className="checks">
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <span key={o.id} className="row" style={{ gap: 4 }}>
            <label className={`check ${on ? "on" : ""}`}>
              <input type="checkbox" checked={on} onChange={() => onToggle(o.id)} />
              {o.label}
            </label>
            {o.other && on && (
              <input className="check-other" placeholder="ระบุ" value={other} onChange={(e) => onOther(e.target.value)} />
            )}
          </span>
        );
      })}
    </div>
  );
}

function ResultCell({ label, value, date, onSet, onDate }) {
  return (
    <div className="rc">
      <span className="rc-label">{label}</span>
      <button type="button" className={`res ok ${value === "OK" ? "on" : ""}`} onClick={() => onSet("OK")}>OK</button>
      <button type="button" className={`res ng ${value === "NG" ? "on" : ""}`} onClick={() => onSet("NG")}>NG</button>
      <input type="date" value={date || ""} onChange={(e) => onDate(e.target.value)} aria-label={`วันที่ ${label}`} />
    </div>
  );
}
