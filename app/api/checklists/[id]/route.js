import { NextResponse } from "next/server";
import { getChecklist, updateChecklist, deleteChecklists } from "@/lib/db";
import { sanitize } from "@/lib/checklist";

export const dynamic = "force-dynamic";

const userOf = (b) => String(b?.user || "").trim().slice(0, 60) || "ไม่ระบุชื่อ";

export async function GET(_req, { params }) {
  const { id } = await params;
  const item = await getChecklist(id);
  if (!item) return NextResponse.json({ error: "ไม่พบ checklist นี้" }, { status: 404 });
  return NextResponse.json(item, { headers: { "Cache-Control": "no-store" } });
}

// { action: "save" | "complete" | "reopen", data, version, user }
export async function PUT(req, { params }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action = ["save", "complete", "reopen"].includes(body.action) ? body.action : "save";
  const data = action === "reopen" ? undefined : sanitize(body.data);

  const r = await updateChecklist(id, { action, data, version: Number(body.version), user: userOf(body) });
  if (r.error === "not_found") return NextResponse.json({ error: "ไม่พบ checklist นี้ (อาจถูกลบไปแล้ว)" }, { status: 404 });
  if (r.error === "conflict")
    return NextResponse.json(
      { error: `มีการแก้ไขโดย ${r.current.updatedBy || "ผู้ใช้อื่น"} หลังจากที่คุณเปิดไว้`, current: r.current },
      { status: 409 }
    );
  if (r.error === "locked")
    return NextResponse.json({ error: "Checklist นี้ Complete แล้ว กด “เปิดแก้ไขอีกครั้ง” ก่อน", current: r.current }, { status: 423 });
  return NextResponse.json(r.item);
}

export async function DELETE(_req, { params }) {
  const { id } = await params;
  await deleteChecklists([id]);
  return NextResponse.json({ ok: true });
}
