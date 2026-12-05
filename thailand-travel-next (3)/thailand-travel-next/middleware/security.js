const { rateLimit } = require('express-rate-limit');
const prisma = require('../config/prisma');

function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // JSON-only mutation + exact Origin prevents cross-site form and fetch requests.
  if (req.headers.origin !== process.env.APP_ORIGIN || !req.is('application/json')) {
    return res.status(403).json({ message: 'คำขอไม่ถูกต้อง กรุณาเปิดเว็บจาก APP_ORIGIN ที่กำหนด' });
  }
  next();
}

async function refreshUser(req, res, next) {
  try {
    if (req.session?.user) {
      const user = await prisma.user.findUnique({ where: { id: BigInt(req.session.user.id) } });
      if (!user || user.status !== 'active') delete req.session.user;
      else req.session.user = { id: String(user.id), name: user.name, email: user.email, role: user.role };
    }
    next();
  } catch (e) { next(e); }
}

function pageGuard(req, res, next) {
  // Never trust a header supplied by the browser. Only this server can set it.
  delete req.headers['x-internal-user'];
  const path = req.path;
  const role = path === '/member' || path.startsWith('/member/') ? 'member'
    : (path === '/admin' || path.startsWith('/admin/')) && path !== '/admin/login' && path !== '/admin/login/' ? 'admin' : null;
  if (role && req.session?.user?.role !== role) return res.redirect(303, role === 'admin' ? '/admin/login' : '/login');
  if (role) res.setHeader('Cache-Control', 'private, no-store');
  if (req.session?.user) req.headers['x-internal-user'] = Buffer.from(JSON.stringify(req.session.user)).toString('base64');
  next();
}

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { message: 'ลองเข้าสู่ระบบบ่อยเกินไป กรุณารอ 15 นาที' } });
module.exports = { sameOrigin, refreshUser, pageGuard, authLimiter };
