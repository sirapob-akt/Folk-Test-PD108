import { NextResponse } from "next/server";
import { listChecklists } from "@/lib/db";
import { listToXlsx } from "@/lib/excel";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Export รายการ checklist (ตามที่เลือก / ที่กรองไว้) เป็นตารางสรุป  { ids?: [] }
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  let rows = await listChecklists({ limit: 500 });
  if (Array.isArray(body.ids) && body.ids.length) {
    const order = new Map(body.ids.map((id, i) => [id, i]));
    rows = rows.filter((r) => order.has(r.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
  }
  const buf = await listToXlsx(rows);
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="PD-108_list_${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
