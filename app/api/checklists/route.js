import { NextResponse } from "next/server";
import { listChecklists, createChecklist, deleteChecklists, storageMode } from "@/lib/db";
import { sanitize } from "@/lib/checklist";

export const dynamic = "force-dynamic";

const userOf = (b) => String(b?.user || "").trim().slice(0, 60) || "ไม่ระบุชื่อ";

// รายการ + ค้นหา  ?q=&status=all|draft|completed&limit=
export async function GET(req) {
  const p = new URL(req.url).searchParams;
  try {
    const items = await listChecklists({ q: p.get("q") || "", status: p.get("status") || "all", limit: p.get("limit") });
    return NextResponse.json({ items, storage: storageMode }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "เชื่อมต่อฐานข้อมูลไม่ได้" }, { status: 500 });
  }
}

// สร้าง checklist ใหม่
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const data = sanitize(body.data);
  const item = await createChecklist(data, userOf(body));
  return NextResponse.json(item, { status: 201 });
}

// ลบหลายรายการ  { ids: [] }
export async function DELETE(req) {
  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body.ids) || !body.ids.length) return NextResponse.json({ error: "ไม่ได้เลือกรายการ" }, { status: 400 });
  const n = await deleteChecklists(body.ids);
  return NextResponse.json({ deleted: n });
}
