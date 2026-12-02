// Export Excel: เติมข้อมูลลงไฟล์ต้นฉบับ templates/PD-108_1.3.xlsx (รูปแบบเหมือนแบบฟอร์มจริง)
import ExcelJS from "exceljs";
import path from "path";
import { PRINT_TYPES, FINAL_OUTPUTS, FILE_TYPES } from "./checklist";

const TEMPLATE = path.join(process.cwd(), "templates", "PD-108_1.3.xlsx");
const CHECK = "✓";
const BOX_ON = "■";

// แถวใน Excel ของแต่ละข้อ
const ROWS = {};
const range = (prefix, from, to, startRow) => {
  for (let i = from; i <= to; i++) ROWS[`${prefix}${String(i).padStart(2, "0")}`] = startRow + (i - from);
};
range("pre", 1, 12, 14);
range("file", 1, 7, 27);
range("file", 8, 9, 35);
range("file", 10, 23, 38);
range("proof", 1, 12, 58);
range("final", 1, 21, 70);

// ตำแหน่งช่องติ๊กของส่วนหัว
const HEADER_BOXES = {
  printType: { ondemand: "A7", offset: "C7", banner: "A8", other: "C8" },
  finalOutput: { leaflet: "F7", pamphlet: "I7", perfect: "F8", saddle: "I8", thread: "F9", other: "I9" },
  fileType: { pdf: "A10", psd: "C10", ai: "F10", indd: "I10" },
};

const DOTS = /\.{5,}/;

function toDate(s) {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function tick(ws, addr, on, otherText) {
  if (!on) return;
  const c = ws.getCell(addr);
  let v = String(c.value || "").replace("□", BOX_ON);
  if (otherText) v = v.replace(/_+/, `: ${otherText}`);
  c.value = v;
}

function fillDots(ws, addr, text) {
  if (!text) return;
  const c = ws.getCell(addr);
  c.value = String(c.value || "").replace(DOTS, ` ${text} `);
}

function choice(ws, cells, value) {
  // cells: { "มี": "H23", "ไม่มี": "J23" }
  if (value && cells[value]) tick(ws, cells[value], true);
}

export async function checklistToXlsx(item) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(TEMPLATE);
  const ws = wb.worksheets[0];
  const { header: h, items, remark, approval } = item.data;

  // ---- ส่วนหัว ----
  ws.getCell("C2").value = h.projectTitle || null;
  ws.getCell("O2").value = h.projectNoAKJ || null;
  ws.getCell("O3").value = h.projectNoAKT || null;
  ws.getCell("C4").value = h.bookletNo || null;
  ws.getCell("N4").value = h.client || null;
  ws.getCell("Q4").value = h.lang || null;
  ws.getCell("P6").value = h.sizeFinished || null;
  ws.getCell("P7").value = h.spineSize || null;
  ws.getCell("P8").value = h.pages || null;
  ws.getCell("P9").value = h.prints || null;
  ws.getCell("O10").value = h.joboption || null;

  for (const [key, list] of [["printType", PRINT_TYPES], ["finalOutput", FINAL_OUTPUTS], ["fileType", FILE_TYPES]]) {
    for (const o of list) {
      const addr = HEADER_BOXES[key][o.id];
      tick(ws, addr, h[key].includes(o.id), o.other ? h[`${key}Other`] : "");
    }
  }

  // ---- รายการตรวจสอบ ----
  for (const [id, row] of Object.entries(ROWS)) {
    const v = items[id];
    if (!v) continue;
    if (v.f === "OK") ws.getCell(`L${row}`).value = CHECK;
    if (v.f === "NG") ws.getCell(`M${row}`).value = CHECK;
    if (v.fd) { ws.getCell(`N${row}`).value = toDate(v.fd); ws.getCell(`N${row}`).numFmt = "dd/mm/yy"; }
    if (v.s === "OK") ws.getCell(`O${row}`).value = CHECK;
    if (v.s === "NG") ws.getCell(`P${row}`).value = CHECK;
    if (v.sd) { ws.getCell(`Q${row}`).value = toDate(v.sd); ws.getCell(`Q${row}`).numFmt = "dd/mm/yy"; }
    for (const col of "LMOP") ws.getCell(`${col}${row}`).alignment = { horizontal: "center", vertical: "middle" };
  }

  // ช่อง "ระบุ" / ตัวเลือก
  const it = (id) => items[id] || {};
  fillDots(ws, "C19", it("pre06").t);
  choice(ws, { "ตรวจ": "H22", "ไม่ตรวจ": "J22" }, it("pre09").c);
  choice(ws, { "มี": "H23", "ไม่มี": "J23" }, it("pre10").c);
  fillDots(ws, "C24", it("pre11").t);
  choice(ws, { "มี": "J24", "ไม่มี": "K24" }, it("pre11").c);
  {
    // Pantone: "ไฟล์งานมีการใช้สี Pantone □ มี (ระบุ....) □ ไม่มี"
    const p = it("file07");
    const c = ws.getCell("C33");
    let s = String(c.value || "");
    if (p.t) s = s.replace(DOTS, ` ${p.t} `);
    if (p.c === "มี") s = s.replace("□ มี", `${BOX_ON} มี`);
    if (p.c === "ไม่มี") s = s.replace("□ ไม่มี", `${BOX_ON} ไม่มี`);
    c.value = s;
  }
  fillDots(ws, "E69", it("proof12").t);
  fillDots(ws, "C72", it("final03").t);
  fillDots(ws, "C80", it("final11").t);
  fillDots(ws, "C90", it("final21").t);

  // ---- Remark (บรรทัดละแถว A93–A104) ----
  const lines = String(remark || "").split(/\r?\n/);
  const maxLines = 12;
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) shown[maxLines - 1] = lines.slice(maxLines - 1).join(" / ");
  shown.forEach((line, i) => (ws.getCell(`A${93 + i}`).value = line || null));

  // ---- Approved by ----
  const sign = (name, date) => [name, date ? date.split("-").reverse().join("/") : ""].filter(Boolean).join("\n") || null;
  for (const [addr, name, date] of [["N107", approval.production, approval.productionDate], ["P107", approval.sales, approval.salesDate]]) {
    const c = ws.getCell(addr);
    c.value = sign(name, date);
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  }

  // ExcelJS ไม่เก็บตัวแบ่งหน้าเดิม — ใส่กลับ (หน้า 2 เริ่มที่ Color Proof)
  ws.getRow(54).addPageBreak();

  return wb.xlsx.writeBuffer();
}

const STATUS_TH = { draft: "กำลังทำ", completed: "Complete" };
const dt = (s) => (s ? new Date(s) : null);

/** สรุปรายการหลาย checklist เป็นตาราง */
export async function listToXlsx(rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Checklists", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Project No. (AKJ)", key: "akj", width: 16 },
    { header: "Project No. (AKT)", key: "akt", width: 16 },
    { header: "Project Title", key: "title", width: 40 },
    { header: "Client", key: "client", width: 18 },
    { header: "Booklet No.", key: "booklet", width: 12 },
    { header: "สถานะ", key: "status", width: 11 },
    { header: "ตรวจแล้ว", key: "done", width: 9 },
    { header: "ทั้งหมด", key: "total", width: 8 },
    { header: "NG", key: "ng", width: 6 },
    { header: "สร้างโดย", key: "createdBy", width: 14 },
    { header: "วันที่สร้าง", key: "createdAt", width: 16, style: { numFmt: "dd/mm/yyyy hh:mm" } },
    { header: "แก้ไขล่าสุดโดย", key: "updatedBy", width: 14 },
    { header: "แก้ไขล่าสุด", key: "updatedAt", width: 16, style: { numFmt: "dd/mm/yyyy hh:mm" } },
    { header: "Complete โดย", key: "completedBy", width: 14 },
    { header: "วันที่ Complete", key: "completedAt", width: 16, style: { numFmt: "dd/mm/yyyy hh:mm" } },
  ];
  for (const r of rows) {
    ws.addRow({
      akj: r.projectNoAKJ, akt: r.projectNoAKT, title: r.projectTitle, client: r.client, booklet: r.bookletNo,
      status: STATUS_TH[r.status] || r.status, done: r.done, total: r.total, ng: r.ng,
      createdBy: r.createdBy, createdAt: dt(r.createdAt), updatedBy: r.updatedBy, updatedAt: dt(r.updatedAt),
      completedBy: r.completedBy, completedAt: dt(r.completedAt),
    });
  }
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D4ED8" } };
  head.alignment = { vertical: "middle" };
  ws.autoFilter = { from: "A1", to: `O${Math.max(1, rows.length + 1)}` };
  return wb.xlsx.writeBuffer();
}
