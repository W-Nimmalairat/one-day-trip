function validatePlace(req,res,next) {
  const p=req.body;
  if (!String(p.name_th||'').trim() || String(p.name_th).length>190 || !Number.isInteger(Number(p.province_id)) || Number(p.province_id)<1 || !Number.isInteger(Number(p.category_id)) || Number(p.category_id)<1 || p.latitude==null || p.latitude==='' || !Number.isFinite(Number(p.latitude)) || Math.abs(Number(p.latitude))>90 || p.longitude==null || p.longitude==='' || !Number.isFinite(Number(p.longitude)) || Math.abs(Number(p.longitude))>180 || Number(p.entry_fee||0)<0 || !Number.isFinite(Number(p.entry_fee||0))) {
    return res.status(400).json({message:'กรอกชื่อ จังหวัด หมวดหมู่ พิกัด และค่าเข้าให้ถูกต้อง'});
  }
  next();
}
module.exports={validatePlace};
