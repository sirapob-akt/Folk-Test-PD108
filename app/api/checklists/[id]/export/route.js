import { NextResponse } from "next/server";
import { getChecklist } from "@/lib/db";
import { checklistToXlsx } from "@/lib/excel";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ดาวน์โหลด checklist เป็นไฟล์ Excel ตามแบบฟอร์ม PD-108
export async function GET(_req, { params }) {
  const { id } = await params;
  const item = await getChecklist(id);
  if (!item) return NextResponse.json({ error: "ไม่พบ checklist นี้" }, { status: 404 });

  const buf = await checklistToXlsx(item);
  const no = (item.projectNoAKJ || item.projectNoAKT || id).replace(/[^\w.-]+/g, "_");
  const name = `PD-108_${no}.xlsx`;
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
