'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, logout } from '../lib/api';
import PlaceCard from './PlaceCard';
import PlaceDetail from './PlaceDetail';
export default function MemberDashboard({ user }) {
  const [places, setPlaces] = useState(null); const [error, setError] = useState(''); const [selected, setSelected] = useState(null);
  useEffect(() => { api('/favorites').then(setPlaces).catch(e => setError(e.message)); }, []);
  async function remove(id) { try { await api(`/favorites/${id}`, 'DELETE'); setPlaces(old => old.filter(p => p.id !== id)); } catch(e) { setError(e.message); } }
  return <><section className="hero compact member-hero"><div><p className="eyebrow">MEMBER SPACE</p><h1>สวัสดี {user.name}</h1><p>{user.email} · สมาชิกทั่วไป</p><div className="row"><a className="button" href="#saved-places">♡ ดูรายการที่บันทึกไว้</a><Link className="button secondary" href="/">ค้นหาที่เที่ยวเพิ่ม</Link></div></div><button className="secondary" onClick={() => logout().catch(e => setError(e.message))}>ออกจากระบบ</button></section><section id="saved-places" className="saved-section"><div className="section-heading"><div><p className="eyebrow">SAVED FOR LATER</p><h2>รายการที่บันทึกไว้ <span className="badge">{places?.length ?? '…'}</span></h2></div><Link href="/">ค้นหาที่เที่ยวเพิ่ม →</Link></div>{error && <p className="error" role="alert">{error}</p>}{!places && !error && <p>กำลังโหลด…</p>}{places?.length === 0 && <div className="card empty"><h3>เก็บจุดหมายแรกของคุณ</h3><p>กด “บันทึกเป็นสถานที่โปรด” ในหน้ารายละเอียดสถานที่</p><Link href="/">เริ่มสำรวจประเทศไทย</Link></div>}<div className="cards">{places?.map(place => <PlaceCard key={place.id} place={place} onOpen={setSelected} action={<button className="text-button" onClick={() => remove(place.id)}>นำออก</button>}/>)}</div></section>{selected && <PlaceDetail place={selected} onClose={() => setSelected(null)}/>}</>;
}
