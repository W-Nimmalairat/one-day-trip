const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/prisma');

const router = express.Router();

const sessionUser = (user) => ({
  id: user.id.toString(), name: user.name, email: user.email, role: user.role
});

const saveSession = (req, user) => new Promise((resolve, reject) => {
  req.session.regenerate((error) => {
    if (error) return reject(error);
    req.session.user = sessionUser(user);
    req.session.save((saveError) => saveError ? reject(saveError) : resolve(req.session.user));
  });
});

const accessCodeMatches = (received) => {
  const expected = String(process.env.ADMIN_ACCESS_CODE || '');
  const actual = String(received || '');
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  if (!expected || expected.length < 8 || actualBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
};

const registerMember = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!name || name.length > 120 || email.length > 190 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'ชื่อไม่เกิน 120 ตัว อีเมลไม่เกิน 190 ตัว และรหัสผ่านอย่างน้อย 8 ตัวอักษร (ไม่เกิน 72 ไบต์)' });
    }
    const hash = await bcrypt.hash(password, 12);
    const created = await prisma.user.create({
      data: { name, email, passwordHash: hash, role: 'member', status: 'active' }
    });
    const user = await saveSession(req, created);
    res.status(201).json({ user });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ message: 'อีเมลนี้ถูกใช้งานแล้ว' });
    next(error);
  }
};

const loginMember = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await prisma.user.findFirst({ where: { email, status: 'active', role: 'member' } });
    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) {
      return res.status(401).json({ message: 'อีเมลหรือรหัสผ่านสมาชิกไม่ถูกต้อง' });
    }
    res.json({ user: await saveSession(req, user) });
  } catch (error) { next(error); }
};

router.post('/member/register', registerMember);
router.post('/member/login', loginMember);

// Compatibility aliases: both remain member-only and can never create/login an admin.
router.post('/register', registerMember);
router.post('/login', loginMember);

router.post('/admin/login', async (req, res, next) => {
  try {
    if (!process.env.ADMIN_ACCESS_CODE || process.env.ADMIN_ACCESS_CODE.length < 8) {
      return res.status(503).json({ message: 'ยังไม่ได้ตั้งค่า ADMIN_ACCESS_CODE ในไฟล์ .env' });
    }
    if (!accessCodeMatches(req.body.accessCode)) {
      return res.status(401).json({ message: 'รหัสเข้าถึง Admin ไม่ถูกต้อง' });
    }
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await prisma.user.findFirst({ where: { email, status: 'active', role: 'admin' } });
    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) {
      return res.status(401).json({ message: 'บัญชีหรือรหัสผ่าน Admin ไม่ถูกต้อง' });
    }
    res.json({ user: await saveSession(req, user) });
  } catch (error) { next(error); }
});

router.post('/logout', (req, res, next) => req.session.destroy((error) => {
  if (error) return next(error);
  res.clearCookie('thailand.travel.sid');
  res.json({ message: 'ออกจากระบบแล้ว' });
}));
router.get('/me', (req, res) => res.json({ user: req.session.user || null }));

module.exports = router;
