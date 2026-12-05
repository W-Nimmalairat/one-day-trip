const express = require('express');
const prisma = require('../config/prisma');
const { requireAdmin } = require('../middleware/auth');
const { validatePlace } = require('../middleware/validate');
const router = express.Router();
router.use(requireAdmin);

const toTime = (value) => value ? new Date(`1970-01-01T${String(value).slice(0,5)}:00.000Z`) : null;
const placeData = (p, userId) => ({
  provinceId: Number(p.province_id), categoryId: Number(p.category_id), nameTh: p.name_th, nameEn: p.name_en || null,
  description: p.description || null, highlights: p.highlights || null, openDays: p.open_days || null,
  openTime: toTime(p.open_time), closeTime: toTime(p.close_time), status: p.status || 'open', entryFee: p.entry_fee || 0,
  ticketNote: p.ticket_note || null,
  visitDurationMinutes: Number(p.visit_duration_minutes || 60), transportation: p.transportation || null,
  accessibility: p.accessibility || null, parkingInfo: p.parking_info || null,
  facilities: JSON.stringify(Array.isArray(p.facilities) ? p.facilities : String(p.facilities || '').split(',').map(x => x.trim()).filter(Boolean)),
  bestVisitTime: p.best_visit_time || null, latitude: p.latitude, longitude: p.longitude,
  googleMapsUrl: p.google_maps_url || null, publishStatus: p.publish_status || 'draft', updatedBy: BigInt(userId)
});

router.get('/summary', async (_req, res, next) => {
  try {
    const [places, users, pendingReports, drafts, trips] = await Promise.all([
      prisma.place.count(), prisma.user.count(), prisma.report.count({ where: { status: 'pending' } }),
      prisma.place.count({ where: { publishStatus: 'draft' } }), prisma.oneDayTrip.count()
    ]);
    res.json({ places, users, pendingReports, drafts, trips });
  } catch (e) { next(e); }
});

router.get('/places', async (_req, res, next) => {
  try { res.json(await prisma.place.findMany({ include: { province: true, category: true, images: true }, orderBy: { updatedAt: 'desc' } })); } catch (e) { next(e); }
});
router.get('/places/:id', async (req, res, next) => {
  try { res.json(await prisma.place.findUnique({ where: { id: BigInt(req.params.id) }, include: { province: true, category: true, images: true } })); } catch (e) { next(e); }
});
router.post('/places', validatePlace, async (req, res, next) => {
  try {
    const data = placeData(req.body, req.session.user.id); data.createdBy = BigInt(req.session.user.id);
    const place = await prisma.place.create({ data }); res.status(201).json({ id: place.id });
  } catch (e) { next(e); }
});
router.patch('/places/:id', validatePlace, async (req, res, next) => {
  try { await prisma.place.update({ where: { id: BigInt(req.params.id) }, data: placeData(req.body, req.session.user.id) }); res.json({ message: 'บันทึกแล้ว' }); } catch (e) { next(e); }
});
router.delete('/places/:id', async (req, res, next) => {
  try { await prisma.place.delete({ where: { id: BigInt(req.params.id) } }); res.json({ message: 'ลบสถานที่แล้ว' }); } catch (e) { next(e); }
});
router.post('/places/:id/images', async (req, res, next) => {
  try {
    const image = await prisma.placeImage.create({ data: { placeId: BigInt(req.params.id), imageUrl: req.body.image_url, altText: req.body.alt_text || null, isCover: Boolean(req.body.is_cover), sortOrder: Number(req.body.sort_order || 0) } });
    res.status(201).json(image);
  } catch (e) { next(e); }
});
router.delete('/images/:id', async (req, res, next) => {
  try { await prisma.placeImage.delete({ where: { id: BigInt(req.params.id) } }); res.json({ message: 'ลบรูปแล้ว' }); } catch (e) { next(e); }
});

router.post('/provinces', async (req, res, next) => {
  try { res.status(201).json(await prisma.province.create({ data: { nameTh:req.body.name_th,nameEn:req.body.name_en,slug:req.body.slug,region:req.body.region,heroImage:req.body.hero_image||null,description:req.body.description||null,geometry:req.body.geometry||null } })); } catch (e) { next(e); }
});
router.patch('/provinces/:id', async (req, res, next) => {
  try { res.json(await prisma.province.update({ where:{id:Number(req.params.id)},data:{nameTh:req.body.name_th,nameEn:req.body.name_en,slug:req.body.slug,region:req.body.region,heroImage:req.body.hero_image||null,description:req.body.description||null,geometry:req.body.geometry||null} })); } catch(e){ next(e); }
});
router.delete('/provinces/:id', async (req,res,next) => { try { await prisma.province.delete({where:{id:Number(req.params.id)}}); res.json({message:'ลบจังหวัดแล้ว'}); } catch(e){ next(e); } });

router.post('/categories', async (req,res,next) => { try { res.status(201).json(await prisma.category.create({data:{nameTh:req.body.name_th,nameEn:req.body.name_en,icon:req.body.icon||null,color:req.body.color||'#177966'}})); } catch(e){ next(e); } });
router.patch('/categories/:id', async (req,res,next) => { try { res.json(await prisma.category.update({where:{id:Number(req.params.id)},data:{nameTh:req.body.name_th,nameEn:req.body.name_en,icon:req.body.icon||null,color:req.body.color||'#177966'}})); } catch(e){ next(e); } });
router.delete('/categories/:id', async (req,res,next) => { try { await prisma.category.delete({where:{id:Number(req.params.id)}}); res.json({message:'ลบหมวดหมู่แล้ว'}); } catch(e){ next(e); } });

router.get('/trips', async (_req,res,next) => { try { res.json(await prisma.oneDayTrip.findMany({include:{province:true,stops:{orderBy:{stopOrder:'asc'},include:{place:true}}},orderBy:{updatedAt:'desc'}})); } catch(e){ next(e); } });
router.post('/trips', async (req,res,next) => {
  try {
    const trip = await prisma.$transaction(async tx => {
      const created = await tx.oneDayTrip.create({ data:{provinceId:Number(req.body.province_id),title:req.body.title,description:req.body.description||null,theme:req.body.theme||null,timeWindow:req.body.time_window||'full_day',startTime:toTime(req.body.start_time||'08:00'),estimatedMinutes:Number(req.body.estimated_minutes||480),estimatedBudget:req.body.estimated_budget||0,travelMode:req.body.travel_mode||'driving',publishStatus:req.body.publish_status||'draft',createdBy:BigInt(req.session.user.id)} });
      if (Array.isArray(req.body.stops) && req.body.stops.length) await tx.oneDayTripStop.createMany({data:req.body.stops.map((s,i)=>({tripId:created.id,placeId:BigInt(s.place_id),stopOrder:i+1,arrivalTime:toTime(s.arrival_time),stayMinutes:Number(s.stay_minutes||60),note:s.note||null}))});
      return created;
    });
    res.status(201).json({id:trip.id});
  } catch(e){ next(e); }
});
router.patch('/trips/:id', async (req,res,next) => {
  try {
    const tripId=BigInt(req.params.id);
    await prisma.$transaction(async tx => {
      await tx.oneDayTrip.update({where:{id:tripId},data:{provinceId:Number(req.body.province_id),title:req.body.title,description:req.body.description||null,theme:req.body.theme||null,timeWindow:req.body.time_window||'full_day',startTime:toTime(req.body.start_time||'08:00'),estimatedMinutes:Number(req.body.estimated_minutes||480),estimatedBudget:req.body.estimated_budget||0,travelMode:req.body.travel_mode||'driving',publishStatus:req.body.publish_status||'draft'}});
      if(Array.isArray(req.body.stops)){await tx.oneDayTripStop.deleteMany({where:{tripId}});if(req.body.stops.length)await tx.oneDayTripStop.createMany({data:req.body.stops.map((s,i)=>({tripId,placeId:BigInt(s.place_id),stopOrder:i+1,arrivalTime:toTime(s.arrival_time),stayMinutes:Number(s.stay_minutes||60),note:s.note||null}))});}
    });
    res.json({message:'บันทึกแพลนแล้ว'});
  } catch(e){ next(e); }
});
router.delete('/trips/:id', async (req,res,next) => { try { await prisma.oneDayTrip.delete({where:{id:BigInt(req.params.id)}});res.json({message:'ลบแพลนแล้ว'}); } catch(e){next(e);} });

router.get('/reports', async (_req,res,next) => { try { res.json(await prisma.report.findMany({include:{user:{select:{name:true,email:true}},place:{select:{nameTh:true}}},orderBy:{createdAt:'desc'}})); } catch(e){next(e);} });
router.patch('/reports/:id', async (req,res,next) => { try { await prisma.report.update({where:{id:BigInt(req.params.id)},data:{status:req.body.status,adminNote:req.body.admin_note||null,reviewedBy:BigInt(req.session.user.id),reviewedAt:new Date()}});res.json({message:'อัปเดตรายงานแล้ว'}); } catch(e){next(e);} });

router.get('/validation', async (_req,res,next) => {
  try {
    const places=await prisma.place.findMany({include:{images:true,province:true,category:true}});
    const issues=places.map(p=>{const missing=[];if(!p.description)missing.push('คำอธิบาย');if(!p.openTime||!p.closeTime)missing.push('เวลาเปิดปิด');if(!p.latitude||!p.longitude)missing.push('พิกัด');if(!p.googleMapsUrl)missing.push('Google Maps');if(!p.images.length)missing.push('รูปภาพ');if(p.entryFee===null)missing.push('ค่าเข้า');return{id:p.id,name:p.nameTh,province:p.province.nameTh,missing};}).filter(x=>x.missing.length);
    res.json({total:places.length,invalid:issues.length,issues});
  } catch(e){next(e);}
});
module.exports = router;
