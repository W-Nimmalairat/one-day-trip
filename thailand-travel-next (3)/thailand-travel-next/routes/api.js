const express = require('express');
const prisma = require('../config/prisma');
const { requireLogin } = require('../middleware/auth');
const { buildDynamicTrip, distanceKm } = require('../services/tripPlanner');
const router = express.Router();

const placeInclude = {
  province: { select: { nameTh: true } },
  category: { select: { nameTh: true, icon: true } },
  images: { orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }] }
};

router.get('/map', async (_req, res, next) => {
  try {
    const mapModule = await import('@svg-maps/thailand');
    res.json(mapModule.default);
  } catch (e) { next(e); }
});

router.get('/provinces', async (_req, res, next) => {
  try { res.json(await prisma.province.findMany({ orderBy: { nameTh: 'asc' } })); } catch (e) { next(e); }
});
router.get('/categories', async (_req, res, next) => {
  try { res.json(await prisma.category.findMany({ orderBy: { nameTh: 'asc' } })); } catch (e) { next(e); }
});
router.get('/places', async (req, res, next) => {
  try {
    const where = { publishStatus: 'published' };
    if (req.query.province_id) where.provinceId = Number(req.query.province_id);
    if (req.query.category_id) where.categoryId = Number(req.query.category_id);
    if (req.query.q) where.OR = [{ nameTh: { contains: String(req.query.q) } }, { description: { contains: String(req.query.q) } }];
    res.json(await prisma.place.findMany({ where, include: placeInclude, orderBy: [{ verifiedAt: 'desc' }, { nameTh: 'asc' }], take: 200 }));
  } catch (e) { next(e); }
});
router.get('/places/:id', async (req, res, next) => {
  try {
    const place = await prisma.place.findUnique({ where: { id: BigInt(req.params.id) }, include: placeInclude });
    if (!place || place.publishStatus !== 'published') return res.status(404).json({ message: 'ไม่พบสถานที่' });
    res.json(place);
  } catch (e) { next(e); }
});
router.get('/places/:id/nearby', async (req, res, next) => {
  try {
    const start = await prisma.place.findUnique({ where: { id: BigInt(req.params.id) } });
    if (!start || start.publishStatus !== 'published') return res.status(404).json({ message: 'ไม่พบสถานที่เริ่มต้น' });
    const rows = await prisma.place.findMany({ where: { provinceId: start.provinceId, id: { not: start.id }, status: 'open', publishStatus: 'published' }, include: placeInclude });
    const radius = Math.min(Number(req.query.radius || 20), 100);
    res.json(rows.map((p) => ({ ...p, distance_km: Number(distanceKm(start, p).toFixed(2)) })).filter((p) => p.distance_km <= radius).sort((a,b) => a.distance_km-b.distance_km).slice(0,12));
  } catch (e) { next(e); }
});
router.post('/trips/generate', async (req, res, next) => {
  try {
    if (!/^\d+$/.test(String(req.body.startPlaceId)) || (req.body.categoryIds && !Array.isArray(req.body.categoryIds))) return res.status(400).json({ message: 'กรุณาเลือกสถานที่เริ่มต้นและหมวดหมู่ให้ถูกต้อง' });
    const start = await prisma.place.findFirst({ where: { id: BigInt(req.body.startPlaceId), publishStatus: 'published', status: 'open' }, include: placeInclude });
    if (!start) return res.status(404).json({ message: 'ไม่พบสถานที่เริ่มต้น' });
    const candidates = await prisma.place.findMany({ where: { provinceId: start.provinceId, publishStatus: 'published' }, include: placeInclude });
    res.json(buildDynamicTrip(start, candidates, { timeWindow: req.body.timeWindow, radiusKm: req.body.radiusKm, categoryIds: req.body.categoryIds }));
  } catch (e) { next(e); }
});
router.get('/trips', async (req, res, next) => {
  try {
    const where = { publishStatus: 'published' };
    if (req.query.province_id) where.provinceId = Number(req.query.province_id);
    res.json(await prisma.oneDayTrip.findMany({ where, include: { province: true, stops: { orderBy: { stopOrder: 'asc' }, include: { place: { include: placeInclude } } } }, orderBy: { id: 'desc' } }));
  } catch (e) { next(e); }
});
router.get('/favorites', requireLogin, async (req, res, next) => {
  try {
    const rows = await prisma.favorite.findMany({ where: { userId: BigInt(req.session.user.id) }, include: { place: { include: placeInclude } }, orderBy: { createdAt: 'desc' } });
    res.json(rows.map(row => row.place).filter(place => place.publishStatus === 'published'));
  } catch (e) { next(e); }
});
router.post('/favorites/:placeId', requireLogin, async (req, res, next) => {
  try {
    const key = { userId: BigInt(req.session.user.id), placeId: BigInt(req.params.placeId) };
    const place = await prisma.place.findFirst({ where: { id: key.placeId, publishStatus: 'published' } });
    if (!place) return res.status(404).json({ message: 'ไม่พบสถานที่' });
    await prisma.favorite.upsert({ where: { userId_placeId: key }, update: {}, create: key });
    res.status(201).json({ message: 'บันทึกสถานที่โปรดแล้ว' });
  } catch (e) { next(e); }
});
router.delete('/favorites/:placeId', requireLogin, async (req, res, next) => {
  try { await prisma.favorite.deleteMany({ where: { userId: BigInt(req.session.user.id), placeId: BigInt(req.params.placeId) } }); res.json({ message: 'นำออกจากรายการโปรดแล้ว' }); } catch (e) { next(e); }
});
router.post('/reports', requireLogin, async (req, res, next) => {
  try {
    if (!req.body.placeId || !String(req.body.message || '').trim()) return res.status(400).json({ message: 'กรุณาระบุสถานที่และรายละเอียด' });
    if (String(req.body.message).length > 2000 || !['hours','closure','location','price','duplicate','other'].includes(req.body.reportType || 'other')) return res.status(400).json({ message: 'รายละเอียดหรือประเภทไม่ถูกต้อง' });
    const place = await prisma.place.findFirst({ where: { id: BigInt(req.body.placeId), publishStatus: 'published' } });
    if (!place) return res.status(404).json({ message: 'ไม่พบสถานที่' });
    const report = await prisma.report.create({ data: { userId: BigInt(req.session.user.id), placeId: BigInt(req.body.placeId), reportType: req.body.reportType || 'other', message: String(req.body.message).trim() } });
    res.status(201).json({ id: report.id, message: 'ส่งรายงานแล้ว' });
  } catch (e) { next(e); }
});
module.exports = router;
