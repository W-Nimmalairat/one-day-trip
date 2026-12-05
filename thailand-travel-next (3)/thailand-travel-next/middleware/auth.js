function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: 'กรุณาเข้าสู่ระบบ' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: 'กรุณาเข้าสู่ระบบ' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ message: 'สำหรับผู้ดูแลระบบเท่านั้น' });
  next();
}

module.exports = { requireLogin, requireAdmin };
