require('dotenv').config();
const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
process.env.NODE_ENV = production ? 'production' : 'development';
const express = require('express');
const next = require('next');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const helmet = require('helmet');
const prisma = require('./config/prisma');
const { sameOrigin, refreshUser, pageGuard, authLimiter } = require('./middleware/security');

async function main() {
  for (const [key, min] of [['SESSION_SECRET', 32], ['ADMIN_ACCESS_CODE', 12]]) {
    if (!process.env[key] || process.env[key].length < min || process.env[key].startsWith('REPLACE_')) throw new Error(`ตั้งค่า ${key} ใน .env อย่างน้อย ${min} ตัวอักษร`);
  }
  const origin = new URL(process.env.APP_ORIGIN);
  if (production && origin.protocol !== 'https:') throw new Error('Production ต้องใช้ APP_ORIGIN เป็น HTTPS');
  const port = Number(process.env.PORT || 3000);
  const app = next({ dev: !production, dir: __dirname });
  await app.prepare();
  const server = express();
  server.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') server.set('trust proxy', 1);
  server.set('json replacer', (_key, value) => typeof value === 'bigint' ? value.toString() : value);
  server.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false,
    strictTransportSecurity: production ? undefined : false }));
  const store = new MySQLStore({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD || '', database: process.env.DB_NAME, createDatabaseTable: true });
  await store.onReady();
  const sessions = session({ name: 'thailand.travel.sid', secret: process.env.SESSION_SECRET, store,
    resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 7 * 86400000 } });
  server.use((req, res, nextMiddleware) => req.path.startsWith('/_next/') ? nextMiddleware() : sessions(req, res, nextMiddleware));
  server.use('/api', express.json({ limit: '1mb' }), sameOrigin, refreshUser);
  server.use('/api/auth', (req, res, nextMiddleware) => req.method === 'POST' && req.path !== '/logout' ? authLimiter(req, res, nextMiddleware) : nextMiddleware(), require('./routes/auth'));
  server.use('/api/admin', require('./routes/admin'));
  server.use('/api', require('./routes/api'));
  server.get('/api/health', async (_req, res) => {
    try { await prisma.$queryRaw`SELECT 1`; res.json({ status: 'ok' }); }
    catch { res.status(503).json({ status: 'database-unavailable' }); }
  });
  server.use('/api', (_req, res) => res.status(404).json({ message: 'ไม่พบ API' }));
  server.use((req, res, nextMiddleware) => req.path.startsWith('/_next/') ? nextMiddleware() : refreshUser(req, res, nextMiddleware));
  server.use(pageGuard);
  server.use((req, res) => app.getRequestHandler()(req, res));
  server.use((error, _req, res, _next) => {
    console.error(error.code || error.name);
    const bad = ['P2002', 'P2003', 'P2025'].includes(error.code) || error.name === 'PrismaClientValidationError' || error instanceof SyntaxError;
    res.status(bad ? 400 : 500).json({ message: bad ? 'ข้อมูลไม่ถูกต้อง ซ้ำ หรือยังถูกอ้างอิงอยู่ กรุณาตรวจสอบอีกครั้ง' : 'เชื่อมต่อระบบไม่สำเร็จ ตรวจสอบเซิร์ฟเวอร์และฐานข้อมูล' });
  });
  server.listen(port, () => console.log(`เปิดเว็บที่ ${process.env.APP_ORIGIN}`));
}
main().catch(error => { console.error(error.message); process.exit(1); });
