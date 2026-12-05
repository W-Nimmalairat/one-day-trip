require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

(async () => {
  const [email, password, name = 'ผู้ดูแลระบบ'] = process.argv.slice(2);
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || email.length > 190 || !password || password.length < 8 || Buffer.byteLength(password) > 72 || name.length > 120) throw new Error('ใช้: npm run create-admin -- admin@email.com "รหัสผ่านอย่างน้อย8ตัวไม่เกิน72ไบต์" "ชื่อแอดมิน"');
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing && existing.role !== 'admin') throw new Error('อีเมลนี้เป็น Member อยู่แล้ว กรุณาใช้อีเมลใหม่สำหรับ Admin');
  const hash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({ where: { email: email.toLowerCase() }, update: { name, passwordHash: hash, role: 'admin', status: 'active' }, create: { name, email: email.toLowerCase(), passwordHash: hash, role: 'admin' } });
  console.log(`สร้าง/อัปเดต Admin: ${email}`);
  await prisma.$disconnect();
})().catch((error) => { console.error(error.message); process.exit(1); });
