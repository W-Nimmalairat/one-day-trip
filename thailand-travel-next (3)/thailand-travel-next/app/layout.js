import './globals.css';
import './enhancements.css';
import Navbar from '../components/Navbar';
export const metadata = { title: 'วันเดียว — เที่ยวไทย', description: 'ค้นหาสถานที่เที่ยวและวางแผน One Day Trip ทั่วไทย' };
export default function RootLayout({ children }) {
  return <html lang="th"><body><Navbar/><main>{children}</main><footer>วันเดียว · 77 จังหวัด ความสุขใกล้ตัว<br/><small>ข้อมูลตัวอย่างเพื่อการพัฒนา โปรดตรวจสอบเวลาเปิดและค่าเข้ากับสถานที่ก่อนเดินทาง</small></footer></body></html>;
}
