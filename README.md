# PD-108 Printing Project Checklist (Web)

เว็บสำหรับกรอก **PD-108 Ver 1.3 PRINTING PROJECT CHECKLIST (Eff. 6 Jul 2026)** แทนกระดาษ / Excel
ใช้ร่วมกันหลายคน ข้อมูลเก็บใน **Neon Postgres** (ฐานข้อมูลฟรีผ่าน Vercel)

## ความสามารถ

- กรอกครบทุกส่วนตามไฟล์: ส่วนหัว (Project Title, Project No. AKJ/AKT, Booklet No., Client, Lang, Print Type, Final Output, File Type, Size, Spine, Pages, Prints, Version/Joboption), 4 หมวดตรวจสอบ 68 ข้อ (FIRST / SECOND : OK · NG · DATE), Remark, Approved by (Production / Sales)
- กด OK/NG แล้ว **ใส่วันที่วันนี้ให้อัตโนมัติ** (แก้ได้) · กดซ้ำเพื่อยกเลิก · ปุ่ม “OK ทั้งหมด (FIRST)” ต่อหมวด
- **บันทึก** (หรือกด Ctrl+S) — บันทึกระหว่างทำ แก้ต่อได้
- **Complete** — จบ checklist บันทึกเก็บในฐานข้อมูลเป็นงานที่จบแล้ว (ล็อกไม่ให้แก้ไข / กด “เปิดแก้ไขอีกครั้ง” ได้ถ้าจำเป็น)
- หน้ารายการเก็บ checklist เก่าทั้งหมด แยกแท็บ กำลังทำ / Complete / ครบ 3 เดือน (ตามเงื่อนไขเก็บเอกสาร “3M after project ends”)
- **ค้นหาด้วยเลขโปรเจกต์ (AKJ/AKT) หรือชื่อ** มีคำแนะนำขึ้นระหว่างพิมพ์ (ใช้ปุ่มลูกศร + Enter ได้)
- **ลบ** ทีละรายการ หรือติ๊กเลือกหลายรายการแล้วลบพร้อมกัน
- ใช้ร่วมกันหลายคน: บันทึกชื่อผู้แก้ไข + ประวัติการแก้ไข, ถ้ามีคนอื่นบันทึกทับระหว่างที่เปิดอยู่ ระบบจะเตือนและให้เลือกว่าจะใช้ข้อมูลของใคร
- **Export Excel**: ดาวน์โหลด checklist เป็นไฟล์ Excel ตามแบบฟอร์มต้นฉบับ PD-108 (เติมข้อมูลลงไฟล์ `templates/PD-108_1.3.xlsx`) และ Export รายการทั้งหมด/ที่เลือกเป็นตารางสรุป
- **พิมพ์** / บันทึกเป็น PDF: A4 แนวตั้ง 2 หน้า เหมือนแบบฟอร์มกระดาษ
- **หน้า Login**: ต้องใส่ Login ID + Password ก่อนเข้าใช้งาน

---

## Deploy ขึ้น Vercel

1. อัปโหลดโฟลเดอร์นี้ขึ้น GitHub (repository ใหม่)
2. Vercel → **Add New… → Project** → เลือก repository → (Root Directory: ถ้า `package.json` อยู่ในโฟลเดอร์ย่อย ให้เลือกโฟลเดอร์นั้น)
3. ถ้าเห็น **Optional Integrations** ให้กด **Add** ที่ **Neon** → Create database (Free, Region: Singapore) → Connect
   - ถ้าไม่เห็น: Deploy ไปก่อน แล้วไปที่แท็บ **Storage → Create Database → Neon** → Connect กับโปรเจกต์ → **Redeploy**
4. เปิดเว็บ ถ้าไม่มีแถบเตือนสีส้ม “โหมดทดลอง” แปลว่าเชื่อมฐานข้อมูลสำเร็จ

ตารางในฐานข้อมูลถูกสร้างให้อัตโนมัติตอนใช้งานครั้งแรก ไม่ต้องรันคำสั่งอะไรเพิ่ม

### Environment Variables

| ชื่อ | จำเป็น | คำอธิบาย |
|---|---|---|
| `DATABASE_URL` | ✅ | Vercel ใส่ให้อัตโนมัติเมื่อ Connect Neon (หรือ `POSTGRES_URL` ก็ใช้ได้) |
| `SITE_LOGIN_ID` | ✅ | Login ID สำหรับเข้าเว็บ (ใช้ร่วมกันทั้งทีม) |
| `SITE_PASSWORD` | ✅ | Password สำหรับเข้าเว็บ |
| `SESSION_SECRET` | แนะนำ | ข้อความสุ่มยาว ๆ อะไรก็ได้ (เปลี่ยนเมื่ออยากให้ทุกคนต้องล็อกอินใหม่) |

> บน Vercel ถ้ายังไม่ได้ตั้ง `SITE_LOGIN_ID` / `SITE_PASSWORD` จะเข้าเว็บไม่ได้ (หน้า Login จะแจ้งเตือน) — ตั้งค่าที่ Settings → Environment Variables แล้ว Redeploy
> บนเครื่องตัวเอง (npm run dev) ถ้าไม่ตั้งค่า จะข้ามหน้า Login

ตั้งค่าเพิ่ม/แก้แล้วต้อง **Redeploy** ทุกครั้ง

## รันบนเครื่อง

```bash
npm install
npm run dev
```
เปิด http://localhost:3000 (ถ้าไม่มี `DATABASE_URL` จะเก็บข้อมูลในหน่วยความจำชั่วคราว)
ใช้ฐานข้อมูลจริงบนเครื่อง: `npx vercel link` แล้ว `npx vercel env pull .env.local`

## แก้ไขแบบฟอร์ม

ข้อความหัวข้อทั้งหมดอยู่ใน `lib/checklist.js` ไฟล์เดียว
- แก้ข้อความได้เลย
- เพิ่มข้อใหม่: ใส่ `id` ใหม่ที่ไม่ซ้ำ (ห้ามเปลี่ยน `id` ของข้อเดิม เพราะข้อมูลเก่าผูกกับ id)

## โครงสร้าง

```
app/page.js                  หน้ารายการ + ค้นหา + ลบ
app/c/ChecklistForm.js       ฟอร์ม checklist (บันทึก / Complete / พิมพ์)
app/login/page.js            หน้าเข้าสู่ระบบ (Login ID + Password)
app/c/PrintSheet.js          แบบฟอร์มสำหรับพิมพ์ A4 2 หน้า
lib/excel.js                 Export Excel
templates/PD-108_1.3.xlsx    ไฟล์แม่แบบ Excel ต้นฉบับ
app/api/checklists/...       API
lib/checklist.js             โครงสร้างแบบฟอร์ม PD-108
lib/db.js                    Neon Postgres
proxy.js                     ตรวจรหัสผ่าน
```
