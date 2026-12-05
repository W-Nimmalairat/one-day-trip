'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import PlaceCard from './PlaceCard';
import PlaceDetail from './PlaceDetail';
const normalize = value => String(value).toLowerCase().replace(/phra nakhon si /, '').replace(/[^a-z]/g, '');
export default function Explorer() {
  const [provinces, setProvinces] = useState([]), [categories, setCategories] = useState([]), [map, setMap] = useState(null);
  const [province, setProvince] = useState(''), [category, setCategory] = useState(''), [query, setQuery] = useState(''),[zoom, setZoom] = useState(1);;
  const [places, setPlaces] = useState([]), [startPlaces, setStartPlaces] = useState([]), [trips, setTrips] = useState([]), [selected, setSelected] = useState(null);
  const [error, setError] = useState(''), [loading, setLoading] = useState(true), [tilt, setTilt] = useState(false), [plan, setPlan] = useState(null), [planning, setPlanning] = useState(false);
  useEffect(() => { Promise.all([api('/provinces'), api('/categories'), api('/map')]).then(([p,c,m]) => { setProvinces(p); setCategories(c); setMap(m.default || m); }).catch(e => setError(e.message)); }, []);
  useEffect(() => { let active = true; setLoading(true); setPlan(null);
    const params = new URLSearchParams({ province_id: province, category_id: category, q: query });
    const timer = setTimeout(() => { Promise.all([api(`/places?${params}`), api(`/trips?province_id=${province}`)]).then(([p,t]) => { if (active) { setPlaces(p); setTrips(t); setError(''); } }).catch(e => { if(active) setError(e.message); }).finally(() => { if(active) setLoading(false); }); }, 200);
    return () => { active = false; clearTimeout(timer); };
  }, [province, category, query]);
  useEffect(() => { let active = true; setStartPlaces([]); setPlan(null);
    if (!province) return () => { active = false; };
    api(`/places?province_id=${province}`).then(rows => { if (active) setStartPlaces(rows.filter(p => p.status === 'open')); }).catch(e => { if(active) setError(e.message); });
    return () => { active = false; };
  }, [province]);
  async function generate(event) { event.preventDefault(); setPlanning(true); setError('');
    const form = new FormData(event.currentTarget);
    try { setPlan(await api('/trips/generate', 'POST', { startPlaceId: form.get('startPlaceId'), timeWindow: form.get('timeWindow'), radiusKm: Number(form.get('radiusKm')), categoryIds: form.getAll('categoryIds').map(Number) })); } catch(e) { setError(e.message); } finally { setPlanning(false); }
  }
  function zoomIn() {
  setZoom(current =>
    Math.min(2.2, Number((current + 0.2).toFixed(1)))
  );
}
function zoomOut() {
  setZoom(current =>
    Math.max(0.8, Number((current - 0.2).toFixed(1)))
  );
}
function resetZoom() {
  setZoom(1);
}
  return <><section className="hero"><div><p className="eyebrow">SMALL TRIPS. GOOD MEMORIES.</p><h1>วันเดียว ก็เที่ยวได้ไกล<br/><em>กว่าที่คิด</em></h1><p>เลือกจังหวัดที่อยากไป ค้นพบจุดหมายใกล้ตัว<br/>แล้วออกแบบวันดี ๆ ของคุณ</p><Link className="button" href="/register">เริ่มต้นเป็นสมาชิก →</Link></div><div className="hero-stamp">77<small>จังหวัด<br/>ความสุขใกล้ตัว</small></div></section>
    {error && <p className="error" role="alert">{error}</p>}
    <section className="explore-layout"><div className="map-panel"><div className="section-heading"><div><h2>ประเทศไทย</h2><p className="muted">แตะจังหวัดเพื่อเริ่มสำรวจ</p></div><button
  type="button"
  className={`secondary map-view-button ${
    tilt ? 'active-3d' : ''
  }`}
  onClick={() => setTilt(current => !current)}
  aria-pressed={tilt}
>
  {tilt ? '2D' : '3D'}
</button></div>{map?.locations ? (
  <>
    <div className="map-controls">
      <button
        type="button"
        className="secondary zoom-button"
        onClick={zoomOut}
        disabled={zoom <= 0.8}
        aria-label="ซูมออก"
      >
        −
      </button>
      <button
        type="button"
        className="secondary zoom-level"
        onClick={resetZoom}
        title="กดเพื่อกลับเป็นขนาดปกติ"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        type="button"
        className="secondary zoom-button"
        onClick={zoomIn}
        disabled={zoom >= 2.2}
        aria-label="ซูมเข้า"
      >
        +
      </button>
    </div>
    <div
      className="map-viewport"
      onDoubleClick={zoomIn}
      title="ดับเบิลคลิกเพื่อซูมเข้า"
    >
      <div
        className="map-zoom-layer"
        style={{
          transform: `scale(${zoom})`,
        }}
      >
        <svg
          className={
            tilt
              ? 'thai-map tilted'
              : 'thai-map'
          }
          viewBox={map.viewBox}
          aria-label="แผนที่จังหวัดประเทศไทย"
        >
          {map.locations
            .filter(location => location.id !== 'lksg')
            .map(location => {
              const selectedProvince =
                provinces.find(
                  currentProvince =>
                    normalize(
                      currentProvince.nameEn
                    ) ===
                      normalize(location.name) ||
                    (location.id === 'aya' &&
                      currentProvince.slug ===
                        'ayutthaya')
                );
              const active =
                selectedProvince &&
                String(selectedProvince.id) ===
                  province;
              return (
                <path
                  key={location.id}
                  d={location.path}
                  className={active ? 'active' : ''}
                  tabIndex={
                    selectedProvince ? 0 : -1
                  }
                  role="button"
                  aria-label={
                    selectedProvince?.nameTh ||
                    location.name
                  }
                  onClick={() => {
                    if (!selectedProvince) return;
                    setProvince(
                      String(selectedProvince.id)
                    );
                  }}
                  onKeyDown={event => {
                    if (
                      selectedProvince &&
                      ['Enter', ' '].includes(
                        event.key
                      )
                    ) {
                      event.preventDefault();
                      setProvince(
                        String(
                          selectedProvince.id
                        )
                      );
                    }
                  }}
                >
                  <title>
                    {selectedProvince?.nameTh ||
                      location.name}
                  </title>
                </path>
              );
            })}
        </svg>
      </div>
    </div>
  </>
) : (
  <p>กำลังโหลดแผนที่…</p>
)}<small className="muted">ภาพมุมเอียงจำลองด้วย CSS ไม่ใช่แผนที่ภูมิประเทศ 3D</small></div><div className="card planner"><p className="eyebrow">MAKE IT YOUR DAY</p><h2>วันนี้ ไปจังหวัดไหนดี?</h2><label>จังหวัด<select value={province} onChange={e => setProvince(e.target.value)}><option value="">ทุกจังหวัด</option>{provinces.map(p => <option key={p.id} value={p.id}>{p.nameTh}</option>)}</select></label><label>ค้นหาสถานที่<input placeholder="ชื่อสถานที่ หรือกิจกรรม…" value={query} onChange={e => setQuery(e.target.value)}/></label><label>หมวดหมู่<select value={category} onChange={e => setCategory(e.target.value)}><option value="">ทั้งหมด</option>{categories.map(c => <option key={c.id} value={c.id}>{c.nameTh}</option>)}</select></label><hr/><h3>จัดทริปจากสถานที่เริ่มต้น</h3><form onSubmit={generate}><label>เริ่มต้นที่<select name="startPlaceId" required disabled={!province}><option value="">{province ? 'เลือกสถานที่' : 'กรุณาเลือกจังหวัดก่อน'}</option>{startPlaces.map(p=><option key={p.id} value={p.id}>{p.nameTh}</option>)}</select></label>{province && !startPlaces.length && <small className="error">จังหวัดนี้ยังไม่มีสถานที่ที่เปิดและเผยแพร่</small>}<div className="form-grid"><label>ช่วงเวลา<select name="timeWindow"><option value="full_day">เต็มวัน</option><option value="morning">เช้า</option><option value="afternoon">บ่าย</option></select></label><label>รัศมี (กม.)<input name="radiusKm" type="number" defaultValue={35} min={1} max={100}/></label></div><details><summary>สไตล์ที่สนใจ</summary>{categories.map(c=><label className="checkbox" key={c.id}><input type="checkbox" name="categoryIds" value={c.id}/>{c.nameTh}</label>)}</details><button disabled={planning || !province || !startPlaces.length}>{planning ? 'กำลังจัดทริป…' : 'ออกแบบทริปของฉัน →'}</button></form><small className="muted">สถานที่เริ่มต้นแสดงทุกแห่งในจังหวัด ไม่ถูกซ่อนตามหมวดหมู่หรือคำค้นหาด้านบน</small><small className="muted">เป็นคำแนะนำเบื้องต้น ใช้ระยะทางเส้นตรง ไม่รวมจราจรและเวลารอ</small></div></section>
    {plan && <section className="card"><p className="eyebrow">YOUR ONE DAY TRIP</p><h2>ทริปแนะนำ {plan.startTime}–{plan.endTime}</h2><ol className="stops">{plan.stops.map(p=><li key={p.id}><button className="text-button" onClick={()=>setSelected(p)}>{p.nameTh}</button><small>{p.leg_distance_km ? ` ${p.leg_distance_km} กม. จากจุดก่อนหน้า` : ' จุดเริ่มต้น'}</small></li>)}</ol><p className="muted">ตรวจสอบเวลาเปิดและระยะเวลาเดินทางจริงก่อนใช้แผน</p></section>}
    <section><div className="section-heading"><h2>จุดหมายที่รอคุณอยู่</h2><span className="badge">{loading ? 'กำลังโหลด…' : `${places.length} สถานที่`}</span></div>{!loading && !places.length && <p className="card">ยังไม่มีสถานที่ที่เผยแพร่ตรงกับตัวกรองนี้</p>}<div className="cards">{places.map(p=><PlaceCard key={p.id} place={p} onOpen={setSelected}/>)}</div></section>
    <section><h2>แพลนสำเร็จรูป</h2><div className="cards">{trips.map(t=><article key={t.id} className="card"><p className="eyebrow">{t.province?.nameTh} · {t.theme}</p><h3>{t.title}</h3><p>{t.description}</p><ol>{t.stops.map(s=><li key={s.placeId}>{s.place.nameTh}</li>)}</ol></article>)}</div>{!trips.length && <p className="muted">ยังไม่มีแพลนที่เผยแพร่สำหรับจังหวัดนี้</p>}</section>{selected && <PlaceDetail place={selected} onClose={()=>setSelected(null)}/>}</>};