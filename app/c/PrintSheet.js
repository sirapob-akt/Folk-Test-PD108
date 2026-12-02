// แบบฟอร์มสำหรับพิมพ์ (แสดงเฉพาะตอนสั่งพิมพ์) — จัดให้พอดี A4 แนวตั้ง 2 หน้า เหมือนไฟล์ Excel ต้นฉบับ
import { SECTIONS, PRINT_TYPES, FINAL_OUTPUTS, FILE_TYPES, SPEC_FIELDS, FORM_TITLE, FORM_FOOTER } from "@/lib/checklist";

const box = (on) => (on ? "■" : "□");
const d = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}` : "");

function Boxes({ options, value, other }) {
  return options.map((o) => (
    <span key={o.id} className="ps-box">
      {box(value.includes(o.id))} {o.label}
      {o.other && (value.includes(o.id) && other ? `: ${other}` : o.other ? " ________" : "")}
    </span>
  ));
}

function ItemText({ it, v }) {
  return (
    <>
      {it.text}
      {it.choices && (
        <span className="ps-choices">
          {it.choices.map((c) => (
            <span key={c}>{box(v.c === c)} {c}</span>
          ))}
        </span>
      )}
      {it.input && <span className="ps-fill"> ({it.input.label}: {v.t || "...................."})</span>}
    </>
  );
}

function SectionRows({ sec, data, startNo }) {
  const rows = sec.items;
  let n = startNo;
  return rows.map((it, idx) => {
    const process = idx === 0 ? <td className="ps-proc" rowSpan={rows.length}>{sec.title}</td> : null;
    if (it.sub)
      return (
        <tr key={`s${idx}`} className="ps-sub">
          {process}
          <td colSpan={2}>{it.sub}</td>
          <td /><td /><td /><td /><td /><td />
        </tr>
      );
    n++;
    const v = data.items[it.id] || {};
    return (
      <tr key={it.id} className={it.note ? "ps-note" : ""}>
        {process}
        <td className="ps-no">{n}</td>
        <td className="ps-item"><ItemText it={it} v={v} /></td>
        <td className="ps-c">{v.f === "OK" ? "✓" : ""}</td>
        <td className="ps-c ps-ng">{v.f === "NG" ? "✓" : ""}</td>
        <td className="ps-d">{d(v.fd)}</td>
        <td className="ps-c">{v.s === "OK" ? "✓" : ""}</td>
        <td className="ps-c ps-ng">{v.s === "NG" ? "✓" : ""}</td>
        <td className="ps-d">{d(v.sd)}</td>
      </tr>
    );
  });
}

function ItemsTable({ sections, data, numbering }) {
  return (
    <table className="ps-t">
      <colgroup>
        <col style={{ width: "17mm" }} />
        <col style={{ width: "6mm" }} />
        <col />
        <col style={{ width: "7mm" }} /><col style={{ width: "7mm" }} /><col style={{ width: "13mm" }} />
        <col style={{ width: "7mm" }} /><col style={{ width: "7mm" }} /><col style={{ width: "13mm" }} />
      </colgroup>
      <thead>
        <tr className="ps-th">
          <th rowSpan={2}>PROCESS</th>
          <th rowSpan={2} colSpan={2}>ITEMS</th>
          <th colSpan={3}>FIRST</th>
          <th colSpan={3}>SECOND</th>
        </tr>
        <tr className="ps-th">
          <th>OK</th><th>NG</th><th>DATE</th><th>OK</th><th>NG</th><th>DATE</th>
        </tr>
      </thead>
      <tbody>
        {sections.map((sec) => (
          <SectionRows key={sec.id} sec={sec} data={data} startNo={numbering[sec.id]} />
        ))}
      </tbody>
    </table>
  );
}

export default function PrintSheet({ data }) {
  const h = data.header;
  // เลขข้อเริ่มต้นของแต่ละหมวด (นับต่อกันแบบหน้าเว็บ: เริ่ม 1 ใหม่ทุกหมวด)
  const numbering = Object.fromEntries(SECTIONS.map((s) => [s.id, 0]));
  const page1 = SECTIONS.filter((s) => s.id === "pre" || s.id === "file");
  const page2 = SECTIONS.filter((s) => s.id === "proof" || s.id === "final");
  const spec = (id) => SPEC_FIELDS.find((f) => f.id === id);

  return (
    <div className="print-sheet">
      {/* ---------- หน้า 1 ---------- */}
      <div className="ps-title">{FORM_TITLE}</div>
      <table className="ps-t ps-head">
        <colgroup>
          <col style={{ width: "24mm" }} /><col /><col style={{ width: "30mm" }} /><col style={{ width: "34mm" }} /><col style={{ width: "10mm" }} /><col style={{ width: "14mm" }} />
        </colgroup>
        <tbody>
          <tr>
            <th rowSpan={2}>Project Title</th>
            <td rowSpan={2} className="ps-v">{h.projectTitle}</td>
            <th>Project No. (AKJ)</th>
            <td colSpan={3} className="ps-v">{h.projectNoAKJ}</td>
          </tr>
          <tr>
            <th>Project No. (AKT)</th>
            <td colSpan={3} className="ps-v">{h.projectNoAKT}</td>
          </tr>
          <tr>
            <th>Booklet No.</th>
            <td className="ps-v">{h.bookletNo}</td>
            <th>Client</th>
            <td className="ps-v">{h.client}</td>
            <th>Lang</th>
            <td className="ps-v">{h.lang}</td>
          </tr>
        </tbody>
      </table>

      <table className="ps-t ps-spec">
        <colgroup>
          <col style={{ width: "30%" }} /><col style={{ width: "36%" }} /><col style={{ width: "22%" }} /><col />
        </colgroup>
        <tbody>
          <tr>
            <td rowSpan={2}>
              <div className="ps-lbl">รูปแบบงานพิมพ์ (Print Type)</div>
              <Boxes options={PRINT_TYPES} value={h.printType} other={h.printTypeOther} />
            </td>
            <td rowSpan={4}>
              <div className="ps-lbl">งานพิมพ์สำเร็จ (Final Output)</div>
              <Boxes options={FINAL_OUTPUTS} value={h.finalOutput} other={h.finalOutputOther} />
            </td>
            <th>{spec("sizeFinished").label}</th>
            <td className="ps-v">{h.sizeFinished} <small>mm</small></td>
          </tr>
          <tr>
            <th>{spec("spineSize").label}</th>
            <td className="ps-v">{h.spineSize} <small>mm</small></td>
          </tr>
          <tr>
            <td rowSpan={3}>
              <div className="ps-lbl">ไฟล์งานพิมพ์ (Printing File Type)</div>
              <Boxes options={FILE_TYPES} value={h.fileType} />
            </td>
            <th>{spec("pages").label}</th>
            <td className="ps-v">{h.pages} <small>page(s)</small></td>
          </tr>
          <tr>
            <th>{spec("prints").label}</th>
            <td className="ps-v">{h.prints} <small>pc(s)</small></td>
          </tr>
          <tr>
            <td />
            <th>Version / Joboption</th>
            <td className="ps-v">{h.joboption}</td>
          </tr>
        </tbody>
      </table>

      <ItemsTable sections={page1} data={data} numbering={numbering} />

      {/* ---------- หน้า 2 ---------- */}
      <div className="ps-page2">
        <div className="ps-title">{FORM_TITLE}</div>
        <ItemsTable sections={page2} data={data} numbering={numbering} />

        <table className="ps-t ps-remark">
          <tbody>
            <tr><th>Remark</th></tr>
            <tr><td>{data.remark}</td></tr>
          </tbody>
        </table>

        <table className="ps-t ps-approve">
          <tbody>
            <tr><th colSpan={2}>Approved by</th></tr>
            <tr><th>Production</th><th>Sales</th></tr>
            <tr>
              <td>{data.approval.production}<br /><small>{d(data.approval.productionDate)}</small></td>
              <td>{data.approval.sales}<br /><small>{d(data.approval.salesDate)}</small></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="ps-footer">{FORM_FOOTER}</div>
    </div>
  );
}
