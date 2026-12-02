// ฐานข้อมูล: Neon Postgres (ถ้ามี DATABASE_URL) ไม่งั้นเก็บในหน่วยความจำ (ไว้ทดลองบนเครื่อง)
import { neon } from "@neondatabase/serverless";
import { randomBytes } from "crypto";
import { stats } from "./checklist";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = url ? neon(url) : null;
export const storageMode = sql ? "neon" : "memory";

const mem = globalThis.__pd108 ?? (globalThis.__pd108 = new Map());

let ready = null;
function init() {
  if (!sql) return Promise.resolve();
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS pd108_checklists (
        id TEXT PRIMARY KEY,
        project_title TEXT NOT NULL DEFAULT '',
        project_no_akj TEXT NOT NULL DEFAULT '',
        project_no_akt TEXT NOT NULL DEFAULT '',
        booklet_no TEXT NOT NULL DEFAULT '',
        client TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'draft',
        done INT NOT NULL DEFAULT 0,
        ng INT NOT NULL DEFAULT 0,
        total INT NOT NULL DEFAULT 0,
        data JSONB NOT NULL,
        log JSONB NOT NULL DEFAULT '[]'::jsonb,
        version INT NOT NULL DEFAULT 1,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        created_by TEXT NOT NULL DEFAULT '',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_by TEXT NOT NULL DEFAULT '',
        completed_at TIMESTAMPTZ,
        completed_by TEXT NOT NULL DEFAULT ''
      )`;
      await sql`CREATE INDEX IF NOT EXISTS pd108_updated_idx ON pd108_checklists (updated_at DESC)`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

const iso = (v) => (v ? new Date(v).toISOString() : null);
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

function toSummary(r) {
  return {
    id: r.id,
    projectTitle: r.project_title,
    projectNoAKJ: r.project_no_akj,
    projectNoAKT: r.project_no_akt,
    bookletNo: r.booklet_no,
    client: r.client,
    status: r.status,
    done: r.done,
    ng: r.ng,
    total: r.total,
    createdAt: iso(r.created_at),
    createdBy: r.created_by,
    updatedAt: iso(r.updated_at),
    updatedBy: r.updated_by,
    completedAt: iso(r.completed_at),
    completedBy: r.completed_by,
  };
}

function toFull(r) {
  return { ...toSummary(r), version: r.version, data: parse(r.data), log: parse(r.log) || [] };
}

function rowFields(data) {
  const h = data.header;
  const s = stats(data);
  return {
    project_title: h.projectTitle.trim(),
    project_no_akj: h.projectNoAKJ.trim(),
    project_no_akt: h.projectNoAKT.trim(),
    booklet_no: h.bookletNo.trim(),
    client: h.client.trim(),
    done: s.done,
    ng: s.ng,
    total: s.total,
  };
}

const escLike = (s) => s.replace(/[\\%_]/g, (m) => "\\" + m);

/* ------------------------------------------------------------------ */

export async function listChecklists({ q = "", status = "all", limit = 200 } = {}) {
  q = q.trim().slice(0, 100);
  if (!["all", "draft", "completed"].includes(status)) status = "all";
  limit = Math.max(1, Math.min(500, Number(limit) || 200));

  if (!sql) {
    const ql = q.toLowerCase();
    const hit = (r) =>
      !ql ||
      [r.project_title, r.project_no_akj, r.project_no_akt, r.client, r.booklet_no].some((v) =>
        v.toLowerCase().includes(ql)
      );
    const prefix = (r) => (ql && (r.project_no_akj.toLowerCase().startsWith(ql) || r.project_no_akt.toLowerCase().startsWith(ql)) ? 1 : 0);
    return [...mem.values()]
      .filter((r) => hit(r) && (status === "all" || r.status === status))
      .sort((a, b) => prefix(b) - prefix(a) || new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, limit)
      .map(toSummary);
  }

  await init();
  const like = `%${escLike(q)}%`;
  const pre = `${escLike(q)}%`;
  const rows = await sql`
    SELECT id, project_title, project_no_akj, project_no_akt, booklet_no, client, status,
           done, ng, total, created_at, created_by, updated_at, updated_by, completed_at, completed_by
    FROM pd108_checklists
    WHERE (${q}::text = '' OR project_title ILIKE ${like} OR project_no_akj ILIKE ${like}
           OR project_no_akt ILIKE ${like} OR client ILIKE ${like} OR booklet_no ILIKE ${like})
      AND (${status}::text = 'all' OR status = ${status})
    ORDER BY (${q}::text <> '' AND (project_no_akj ILIKE ${pre} OR project_no_akt ILIKE ${pre})) DESC,
             updated_at DESC
    LIMIT ${limit}`;
  return rows.map(toSummary);
}

export async function getChecklist(id) {
  if (!sql) {
    const r = mem.get(id);
    return r ? toFull(r) : null;
  }
  await init();
  const rows = await sql`SELECT * FROM pd108_checklists WHERE id = ${id}`;
  return rows[0] ? toFull(rows[0]) : null;
}

export async function createChecklist(data, user) {
  const id = randomBytes(6).toString("base64url");
  const f = rowFields(data);
  const now = new Date().toISOString();
  const log = [{ a: "create", u: user, t: now }];

  if (!sql) {
    mem.set(id, {
      id, ...f, status: "draft", data, log, version: 1,
      created_at: now, created_by: user, updated_at: now, updated_by: user, completed_at: null, completed_by: "",
    });
    return toFull(mem.get(id));
  }
  await init();
  const rows = await sql`
    INSERT INTO pd108_checklists
      (id, project_title, project_no_akj, project_no_akt, booklet_no, client, done, ng, total,
       data, log, created_by, updated_by)
    VALUES (${id}, ${f.project_title}, ${f.project_no_akj}, ${f.project_no_akt}, ${f.booklet_no}, ${f.client},
            ${f.done}, ${f.ng}, ${f.total}, ${JSON.stringify(data)}::jsonb, ${JSON.stringify(log)}::jsonb,
            ${user}, ${user})
    RETURNING *`;
  return toFull(rows[0]);
}

/** บันทึก / Complete / เปิดแก้ไขใหม่  — ตรวจ version กันเขียนทับงานของคนอื่น */
export async function updateChecklist(id, { action, data, version, user }) {
  const cur = await getChecklist(id);
  if (!cur) return { error: "not_found" };
  if (cur.version !== version) return { error: "conflict", current: cur };
  if (action === "save" && cur.status === "completed") return { error: "locked", current: cur };

  const now = new Date().toISOString();
  const newData = data || cur.data;
  const f = rowFields(newData);
  let status = cur.status;
  let completedAt = cur.completedAt;
  let completedBy = cur.completedBy;
  if (action === "complete") {
    status = "completed";
    completedAt = now;
    completedBy = user;
  } else if (action === "reopen") {
    status = "draft";
    completedAt = null;
    completedBy = "";
  }

  // บันทึกประวัติ (รวมการกดบันทึกติดกันของคนเดิมภายใน 15 นาที)
  const log = [...cur.log];
  const last = log[log.length - 1];
  if (action === "save" && last && last.a === "save" && last.u === user && Date.parse(now) - Date.parse(last.t) < 15 * 60e3) {
    last.t = now;
  } else {
    log.push({ a: action, u: user, t: now });
  }
  const trimmed = log.slice(-200);

  if (!sql) {
    const r = mem.get(id);
    Object.assign(r, f, {
      data: newData, status, log: trimmed, version: r.version + 1,
      updated_at: now, updated_by: user, completed_at: completedAt, completed_by: completedBy,
    });
    return { item: toFull(r) };
  }

  const rows = await sql`
    UPDATE pd108_checklists SET
      project_title = ${f.project_title}, project_no_akj = ${f.project_no_akj}, project_no_akt = ${f.project_no_akt},
      booklet_no = ${f.booklet_no}, client = ${f.client}, done = ${f.done}, ng = ${f.ng}, total = ${f.total},
      data = ${JSON.stringify(newData)}::jsonb, log = ${JSON.stringify(trimmed)}::jsonb,
      status = ${status}, completed_at = ${completedAt}::timestamptz, completed_by = ${completedBy},
      updated_at = now(), updated_by = ${user}, version = version + 1
    WHERE id = ${id} AND version = ${version}
    RETURNING *`;
  if (!rows[0]) {
    const latest = await getChecklist(id);
    return latest ? { error: "conflict", current: latest } : { error: "not_found" };
  }
  return { item: toFull(rows[0]) };
}

export async function deleteChecklists(ids) {
  const list = [...new Set(ids)].filter((x) => typeof x === "string" && x).slice(0, 500);
  if (!sql) {
    list.forEach((id) => mem.delete(id));
    return list.length;
  }
  await init();
  for (const id of list) await sql`DELETE FROM pd108_checklists WHERE id = ${id}`;
  return list.length;
}
