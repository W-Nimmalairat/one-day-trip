import { requireRole } from '../../lib/session';
import AdminDashboard from '../../components/AdminDashboard';
export const dynamic = 'force-dynamic';
export default async function AdminPage() { const user = await requireRole('admin'); return <AdminDashboard user={user}/>; }
