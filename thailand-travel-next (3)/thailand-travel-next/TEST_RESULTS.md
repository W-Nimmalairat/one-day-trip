# ผลตรวจชุดส่งมอบ — 25 กันยายน 2026

## ผ่าน

- Node.js 24.19.0; Next.js 16.3.6; Prisma 6.16.2
- `npm run build`: คอมไพล์หน้าแรก, login, register, member, admin/login และ admin
- `prisma validate`: schema ถูกต้อง โดยใช้ DATABASE_URL รูปแบบสำหรับ MySQL (ไม่ใช่การเชื่อมต่อ DB)
- `npm test`: 11 tests ผ่าน ได้แก่ สมัครเป็น Member เท่านั้น, hash รหัสผ่าน, ป้องกันอีเมลซ้ำ/รหัสสั้น, กั้น Member จาก Admin, กั้นผู้ไม่ล็อกอิน/การปลอม internal header, แยก login ตาม role, ตรวจรหัสลับ Admin, กั้น cross-origin, เปลี่ยน session หลัง login/ยกเลิกหลัง logout, ยกเลิกสิทธิ์ผู้ถูกระงับ และตัวช่วยวางทริป 2 tests
- `node test/next-smoke.js`: 7 checks ผ่าน — render HTTP ของหน้า public 4 หน้า, หน้าสงวนสิทธิ์ 2 หน้า และ redirect ผู้ไม่ล็อกอิน
- ตรวจ syntax ของ custom server และ Admin routes
- ข้อมูลแผนที่มี 78 shapes โดย UI ตัดรูปทะเลสาบออก 1 shape

## ยังไม่ได้ยืนยัน

- Import SQL และ CRUD จริงกับ MySQL/MariaDB ของ XAMPP: ไม่มี XAMPP ในสภาพแวดล้อมทดสอบนี้
- หน้าจอจริง/การคลิกใน browser: ตรวจ server-rendered HTML แล้ว แต่ยังไม่มี browser visual/E2E test
- การใช้งาน Production, HTTPS, reverse proxy และโหลดพร้อมกันหลายผู้ใช้
- ความถูกต้องล่าสุดของรูป ราคา เวลาเปิด และสถานที่ตัวอย่าง
- ความครบถ้วนเทียบชีต 385 สถานที่หรือ DOCX เดิมทุกข้อ

ทดสอบการเชื่อมต่อจริงตามรายการตรวจรับใน README.md ก่อนนำไปใช้กับผู้ใช้จริง
