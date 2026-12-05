'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
export default function AuthForm({ mode }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const register = mode === 'register'; const admin = mode === 'admin';
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (register && values.password !== values.confirmPassword) { setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน'); setBusy(false); return; }
    try { await api(`/auth/${admin ? 'admin/login' : register ? 'member/register' : 'member/login'}`, 'POST', values); window.location.assign(admin ? '/admin' : '/member'); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return <div className="auth-shell"><aside><p className="eyebrow">{admin ? 'ADMIN WORKSPACE' : 'YOUR NEXT LITTLE JOURNEY'}</p><h1>{admin ? 'ดูแลทุกเส้นทาง\nให้พร้อมออกเดินทาง' : 'วันดี ๆ\nเริ่มต้นได้ใกล้ตัว'}</h1><p>{admin ? 'สำหรับบัญชีผู้ดูแลที่สร้างโดยเจ้าของระบบเท่านั้น' : 'บันทึกสถานที่ที่ชอบ แล้วออกแบบทริปสั้น ๆ ในแบบของคุณ'}</p><div className="sun">☀</div></aside><section className="card"><h2>{admin ? 'เข้าสู่ระบบ Admin' : register ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ Member'}</h2><p className="muted">{admin ? 'ใช้อีเมล รหัสผ่าน และรหัสเข้าถึงเฉพาะ' : 'บัญชีสมาชิกสำหรับสำรวจและบันทึกสถานที่'}</p><form onSubmit={submit}>
    {register && <label>ชื่อที่แสดง<input name="name" required maxLength={120} autoComplete="name"/></label>}
    <label>อีเมล<input name="email" type="email" required maxLength={190} autoComplete="username"/></label>
    <label>รหัสผ่าน<input name="password" type="password" required minLength={8} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'}/></label>
    {register && <label>ยืนยันรหัสผ่าน<input name="confirmPassword" type="password" required autoComplete="new-password"/></label>}
    {admin && <label>รหัสเข้าถึง Admin<input name="accessCode" type="password" required autoComplete="off"/><small>ขอรหัสนี้จากเจ้าของระบบ ไม่ใช่รหัสสมัครสมาชิก</small></label>}
    {error && <p className="error" role="alert">{error}</p>}<button disabled={busy}>{busy ? 'กำลังดำเนินการ…' : register ? 'สร้างบัญชี Member' : 'เข้าสู่ระบบ'}</button>
  </form><p>{!admin && <Link href={register ? '/login' : '/register'}>{register ? 'มีบัญชีแล้ว? เข้าสู่ระบบ' : 'ยังไม่มีบัญชี? สมัครสมาชิก'}</Link>}</p><Link className="muted" href={admin ? '/login' : '/admin/login'}>{admin ? 'เข้าสู่ระบบสำหรับ Member' : 'สำหรับผู้ดูแลระบบ →'}</Link></section></div>;
}
