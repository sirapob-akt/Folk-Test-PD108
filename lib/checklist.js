// โครงสร้างแบบฟอร์ม PD-108 Ver 1.3 PRINTING PROJECT CHECKLIST (Eff. 6 Jul 2026)
// แก้ข้อความ / เพิ่มหัวข้อ ได้ที่ไฟล์นี้ไฟล์เดียว (ห้ามเปลี่ยน id ของข้อที่มีข้อมูลแล้ว)

export const FORM_CODE = "PD-108";
export const FORM_VERSION = "1.3";
export const FORM_TITLE = "PRINTING PROJECT CHECKLIST";
export const FORM_FOOTER = "PD-108 Ver 1.3 / 06 Jul 2026 / 3M after project ends";
export const RETENTION_MONTHS = 3;

/* ---------- ส่วนหัวของฟอร์ม ---------- */

export const PRINT_TYPES = [
  { id: "ondemand", label: "On Demand" },
  { id: "offset", label: "Offset" },
  { id: "banner", label: "Banner" },
  { id: "other", label: "Other", other: true },
];

export const FINAL_OUTPUTS = [
  { id: "leaflet", label: "ใบปลิว (Leaflet)" },
  { id: "pamphlet", label: "แผ่นพับ (Pamphlet)" },
  { id: "perfect", label: "ไสกาว (Perfect Binding)" },
  { id: "saddle", label: "เย็บแม็ก (Saddle Stitch)" },
  { id: "thread", label: "เย็บกี่ (Thread Sewing)" },
  { id: "other", label: "Other", other: true },
];

export const FILE_TYPES = [
  { id: "pdf", label: "PDF" },
  { id: "psd", label: "Photoshop (psd)" },
  { id: "ai", label: "Illustrator (ai)" },
  { id: "indd", label: "InDesign (indd)" },
];

export const SPEC_FIELDS = [
  { id: "sizeFinished", label: "ขนาดสำเร็จ (Size Finished)", unit: "mm" },
  { id: "spineSize", label: "ขนาดสัน (Spine Size)", unit: "mm" },
  { id: "pages", label: "จำนวนหน้า (No. of Page(s))", unit: "page(s)" },
  { id: "prints", label: "จำนวนงานพิมพ์ (No. of Print(s))", unit: "pc(s)" },
  { id: "joboption", label: "Version / Joboption", unit: "" },
];

/* ---------- รายการตรวจสอบ ----------
   item: { id, text, input?: {label}, choices?: [..] }
   sub:  หัวข้อย่อย (ไม่มีช่อง OK/NG)                 */

export const SECTIONS = [
  {
    id: "pre",
    title: "ตรวจสอบก่อนเริ่มงาน",
    items: [
      { id: "pre01", text: "ได้รับเอกสารถูกต้องครบถ้วน" },
      { id: "pre02", text: "ได้รับ Genkou for Print ถูกต้องครบถ้วน" },
      { id: "pre03", text: "ข้อมูลใน ABS / PRINT ครบถ้วน" },
      { id: "pre04", text: "ตารางเวลาการทำงานเหมาะสม" },
      { id: "pre05", text: "มีใบเสนอราคางานจาก Outsource" },
      { id: "pre06", text: "Outsource ที่จัดการงานพิมพ์", input: { label: "ระบุ" } },
      { id: "pre07", text: "Spec งานพิมพ์บนใบเสนอราคาของ Outsource ตรงกับ ABS" },
      { id: "pre08", text: "ตำแหน่งข้อมูล File for Print / Label ครบถ้วน" },
      { id: "pre09", text: "จำเป็นต้องตรวจสอบไฟล์งานพิมพ์หรือไม่ *1", choices: ["ตรวจ", "ไม่ตรวจ"] },
      { id: "pre10", text: "มีตัวอย่างงานพิมพ์จากลูกค้า", choices: ["มี", "ไม่มี"] },
      { id: "pre11", text: "มีตัวอย่างงานพิมพ์จากโปรเจคเก่า", input: { label: "โปรเจคหมายเลข" }, choices: ["มี", "ไม่มี"] },
      { id: "pre12", text: "*1 หากไม่ต้องตรวจสอบไฟล์งานพิมพ์ ได้ตรวจสอบแล้วว่ามีผลการตรวจสอบไฟล์งานพิมพ์มาให้เรียบร้อยแล้ว", note: true },
    ],
  },
  {
    id: "file",
    title: "ตรวจสอบไฟล์งานพิมพ์",
    items: [
      { sub: "หัวข้อในการตรวจสอบไฟล์ PDF / Photoshop (psd) / Illustrator (ai) / InDesign (indd)" },
      { id: "file01", text: "มี Crop Mark" },
      { id: "file02", text: "มี Bleed ขนาด 3mm หรือมากกว่า" },
      { id: "file03", text: "ขนาดสำเร็จของหน้ากระดาษถูกต้อง" },
      { id: "file04", text: "ลำดับหน้าถูกต้องตาม Genkou for Print" },
      { id: "file05", text: "ตัวอักษรสีดำมีค่าสี C=0, M=0, Y=0, K=100" },
      { id: "file06", text: "ไฟล์งานใช้โหมด CMYK" },
      { id: "file07", text: "ไฟล์งานมีการใช้สี Pantone", choices: ["มี", "ไม่มี"], input: { label: "ระบุ (กรณีมี)" } },
      { sub: "หัวข้อในการตรวจสอบไฟล์ Photoshop (psd) / Illustrator (ai) / InDesign (indd)" },
      { id: "file08", text: "Outline Text เรียบร้อยแล้ว" },
      { id: "file09", text: "กรณีเป็นงานสติ๊กเกอร์ : ได้แยกเลเยอร์สำหรับทำแบบตัดแล้วหรือไม่" },
      { sub: "หัวข้อในการตรวจสอบไฟล์ PDF" },
      { id: "file10", text: "ตรวจสอบ PDF-X (ใช้ Adobe Acrobat กด Ctrl+D)" },
      { id: "file11", text: "ตรวจสอบ Color Profile" },
      { id: "file12", text: "ตรวจสอบขนาดสันปก รวมทั้งระยะจากสันถึงเนื้องานว่ามีขนาด ≥ 10mm" },
      { id: "file13", text: "กรณีต้องเจาะรู : เว้นระยะเจาะรู 12 ถึง 15mm" },
      { id: "file14", text: "กรณีเป็นงานเข้าเล่มแบบเย็บแม็กมีแถบสี : ตรวจสอบว่าเสี่ยงต่อการตัดขาดหรือไม่" },
      { id: "file15", text: "ตรวจสอบ Preflight (Ctrl+Shift+X)" },
      { id: "file16", text: "มีการใช้ Overprint หรือไม่" },
      { id: "file17", text: "มีสีขาวที่ใช้ Overprint หรือไม่" },
      { id: "file18", text: "ความหนาของเส้นไม่ต่ำกว่า 0.25pt" },
      { id: "file19", text: "ค่าความละเอียดของรูปภาพไม่ต่ำกว่า 300dpi" },
      { id: "file20", text: "มีการใช้ Transparency หรือไม่" },
      { id: "file21", text: "มีการ Embed Font ลงใน PDF ครบถ้วน" },
      { id: "file22", text: "มีการ Optimize (บีบอัด) ไฟล์รูปภาพ จนทำให้ความละเอียดรูปภาพลดลง" },
      { id: "file23", text: "ใช้เครื่องมือ Edit Object ตรวจสอบว่ามีการรวมพื้นหลังกับรูปภาพหรือตัวอักษรหรือไม่" },
    ],
  },
  {
    id: "proof",
    title: "ตรวจสอบ Color Proof",
    items: [
      { id: "proof01", text: "ความครบถ้วนของข้อมูล" },
      { id: "proof02", text: "Layout เปลี่ยนหรือไม่" },
      { id: "proof03", text: "จำนวนหน้าถูกต้อง" },
      { id: "proof04", text: "ลำดับหน้าถูกต้องตาม Genkou for Print" },
      { id: "proof05", text: "ขนาดสำเร็จของหน้ากระดาษถูกต้อง" },
      { id: "proof06", text: "สีของ Color Proof ถูกต้อง หรือใกล้เคียงกับตัวอย่างงานพิมพ์จากลูกค้าหรือจากโปรเจคเก่า" },
      { id: "proof07", text: "ตรวจสอบขนาดสันปก รวมทั้งระยะจากสันถึงเนื้องานว่ามีขนาด ≥ 10mm" },
      { id: "proof08", text: "ระยะตัดตกถูกต้องหรือไม่" },
      { id: "proof09", text: "กรณีมีเลขที่ยก : เรียงถูกต้องหรือไม่" },
      { id: "proof10", text: "กรณีงานมีแถบสี หรือแถบ Index : ตรวจสอบสี ขนาดและ Layout ให้ถูกต้องตาม Genkou" },
      { id: "proof11", text: "กรณีตรวจสอบสีหน้าเครื่องพิมพ์ : ตรวจสอบโทนสีให้เป็นไปตาม Color Proof / งานพิมพ์ตัวอย่าง" },
      { id: "proof12", text: "ข้อผิดพลาดอื่นๆ", input: { label: "ระบุ" } },
    ],
  },
  {
    id: "final",
    title: "การตรวจสอบก่อนส่งงาน (Final Check)",
    items: [
      { id: "final01", text: "ขนาดสำเร็จ" },
      { id: "final02", text: "จำนวนหน้า" },
      { id: "final03", text: "รูปแบบการเคลือบ", input: { label: "ระบุ" } },
      { id: "final04", text: "การเข้าเล่มถูกต้อง" },
      { id: "final05", text: "ขนาดของสัน" },
      { id: "final06", text: "ความสะอาดของเนื้องาน" },
      { id: "final07", text: "ไม่พบการพิมพ์เหลื่อมหรือขาดหาย (จนไม่สามารถยอมรับได้)" },
      { id: "final08", text: "ไม่พบการยับของกระดาษในเนื้อใน (จนไม่สามารถยอมรับได้)" },
      { id: "final09", text: "สีของงานพิมพ์ถูกต้องตามตัวอย่างงานพิมพ์จากลูกค้าหรือจากโปรเจคเก่า" },
      { id: "final10", text: "รอยตัดกระดาษเรียบเสมอกัน" },
      { id: "final11", text: "ขนาดของรูเจาะ", input: { label: "ระบุ" } },
      { id: "final12", text: "รูที่เจาะไม่ทำให้ข้อมูลในเล่มขาดหาย" },
      { id: "final13", text: "การบรรจุหีบห่อ / กล่อง ถูกต้อง (หีบห่อ / กล่องไม่พิมพ์ลาย และไม่ระบุถึง Outsource ที่เป็นผู้จัดทำ)" },
      { id: "final14", text: "Label ของหีบห่อถูกต้อง" },
      { id: "final15", text: "กรณีสติ๊กเกอร์ : Die Cut ของงานถูกต้อง" },
      { id: "final16", text: "กรณีสติ๊กเกอร์ : การ Die Cut ไม่โดนเนื้องานอื่นๆ" },
      { id: "final17", text: "กรณีเป็นงาน Banner : ความสะอาดของเนื้องาน Photo PP" },
      { id: "final18", text: "กรณีเป็นงาน Banner : อุปกรณ์ติดตั้ง Banner อยู่ในสภาพสมบูรณ์" },
      { id: "final19", text: "กรณีเป็นงาน Desk Calendar : สีของฐานปฏิทินถูกต้อง" },
      { id: "final20", text: "กรณีเป็นงาน Desk Calendar : รอยพับของฐานปฏิทินถูกต้อง" },
      { id: "final21", text: "กรณีเป็นงานเจาะรูร้อยห่วง : ห่วงที่ใช้เข้าเล่มถูกต้อง", input: { label: "ระบุ" } },
    ],
  },
];

export const ALL_ITEMS = SECTIONS.flatMap((s) => s.items.filter((i) => i.id));
export const ITEM_IDS = new Set(ALL_ITEMS.map((i) => i.id));

/* ---------- ข้อมูลเปล่า ---------- */

export function emptyData() {
  return {
    header: {
      projectTitle: "", projectNoAKJ: "", projectNoAKT: "", bookletNo: "", client: "", lang: "",
      printType: [], printTypeOther: "",
      finalOutput: [], finalOutputOther: "",
      fileType: [],
      sizeFinished: "", spineSize: "", pages: "", prints: "", joboption: "",
    },
    items: {}, // { [id]: { f: "OK"|"NG"|"", fd: "YYYY-MM-DD", s, sd, c: choice, t: text } }
    remark: "",
    approval: { production: "", productionDate: "", sales: "", salesDate: "" },
  };
}

/** ผลล่าสุดของข้อ: ถ้ามีครั้งที่ 2 ใช้ครั้งที่ 2 */
export const latestResult = (st) => (st?.s ? st.s : st?.f || "");

export function stats(data) {
  let done = 0;
  let ng = 0;
  for (const it of ALL_ITEMS) {
    const r = latestResult(data?.items?.[it.id]);
    if (r) done++;
    if (r === "NG") ng++;
  }
  return { done, ng, total: ALL_ITEMS.length };
}

export function sectionStats(section, data) {
  const items = section.items.filter((i) => i.id);
  let done = 0;
  let ng = 0;
  for (const it of items) {
    const r = latestResult(data?.items?.[it.id]);
    if (r) done++;
    if (r === "NG") ng++;
  }
  return { done, ng, total: items.length };
}

/* ---------- ทำความสะอาดข้อมูลที่รับจาก browser ---------- */

const str = (v, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const date = (v) => (typeof v === "string" && DATE_RE.test(v) ? v : "");
const res = (v) => (v === "OK" || v === "NG" ? v : "");
const pick = (arr, allowed) =>
  Array.isArray(arr) ? [...new Set(arr.filter((x) => allowed.some((a) => a.id === x)))] : [];

export function sanitize(input) {
  const base = emptyData();
  const h = input?.header || {};
  const header = {};
  for (const k of Object.keys(base.header)) header[k] = str(h[k], 200);
  header.projectTitle = str(h.projectTitle, 300);
  header.printType = pick(h.printType, PRINT_TYPES);
  header.finalOutput = pick(h.finalOutput, FINAL_OUTPUTS);
  header.fileType = pick(h.fileType, FILE_TYPES);

  const items = {};
  const src = input?.items || {};
  for (const it of ALL_ITEMS) {
    const v = src[it.id];
    if (!v) continue;
    const o = { f: res(v.f), fd: date(v.fd), s: res(v.s), sd: date(v.sd) };
    if (it.choices && it.choices.includes(v.c)) o.c = v.c;
    if (it.input) o.t = str(v.t, 200);
    if (o.f || o.fd || o.s || o.sd || o.c || o.t) items[it.id] = o;
  }

  const a = input?.approval || {};
  return {
    header,
    items,
    remark: str(input?.remark, 5000),
    approval: {
      production: str(a.production, 100),
      productionDate: date(a.productionDate),
      sales: str(a.sales, 100),
      salesDate: date(a.salesDate),
    },
  };
}
