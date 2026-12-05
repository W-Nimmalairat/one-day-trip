import Link from 'next/link';
import { getCurrentUser } from '../lib/session';
import LogoutButton from './LogoutButton';

export default async function Navbar() {
  const user = await getCurrentUser();
  return <header className={`topbar ${user?.role ? `topbar-${user.role}` : 'topbar-guest'}`}>
    <Link className="brand" href="/">◈ วันเดียว<span>THAILAND, ONE DAY AT A TIME</span></Link>
    {!user && <nav aria-label="เมนูหลัก">
      <Link href="/">สำรวจประเทศไทย</Link>
      <Link href="/login">เข้าสู่ระบบสมาชิก</Link>
      <Link href="/admin/login">ผู้ดูแลระบบ</Link>
    </nav>}
    {user?.role === 'member' && <nav aria-label="เมนูสมาชิก">
      <span className="nav-role member-role">MEMBER</span>
      <Link href="/">สำรวจที่เที่ยว</Link>
      <Link className="saved-link" href="/member">♡ รายการที่บันทึกไว้</Link>
      <span className="nav-user">{user.name}</span>
      <LogoutButton/>
    </nav>}
    {user?.role === 'admin' && <nav aria-label="เมนูผู้ดูแลระบบ">
      <span className="nav-role admin-role">ADMIN</span>
      <Link href="/admin">แดชบอร์ดผู้ดูแล</Link>
      <Link href="/">ดูหน้าเว็บไซต์</Link>
      <span className="nav-user">{user.name}</span>
      <LogoutButton admin/>
    </nav>}
  </header>;
}
