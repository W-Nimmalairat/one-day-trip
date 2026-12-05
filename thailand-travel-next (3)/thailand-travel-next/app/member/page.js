import { requireRole } from '../../lib/session';
import MemberDashboard from '../../components/MemberDashboard';
export const dynamic = 'force-dynamic';
export default async function MemberPage() { const user = await requireRole('member'); return <MemberDashboard user={user}/>; }
