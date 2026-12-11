import { useEffect } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useApp } from '../context/useApp';
import { firstAllowed, homeFor } from '../utils/access';
import { Empty } from '../components/ui';

/** portal: 'admin' for the Super Admin portal, 'org' for the organization portal. */
export default function ProtectedRoute({ portal }) {
  const { isAuthenticated, logout } = useAuth();
  const { me } = useApp();
  const { pathname } = useLocation();
  const gone = isAuthenticated && (!me || me.status === 'inactive');
  useEffect(() => { if (gone) logout(); }, [gone, logout]);
  if (!isAuthenticated || gone) return <Navigate to="/login" replace state={{ from: pathname }} />;
  // Each account type only ever sees its own portal.
  if (portal === 'admin' && !me.platform) return <Navigate to={homeFor(me)} replace />;
  if (portal === 'org' && me.platform) return <Navigate to={homeFor(me)} replace />;
  return <Outlet />;
}

/** Shows the page only when the member's role in the active organization has the permission. */
export function RequirePerm({ perm, children }) {
  const { can, role, activeOrg } = useApp();
  if (!perm || can(perm)) return children;
  return (
    <section className="panel">
      <Empty icon={ShieldAlert} title="You do not have access to this page" text={`Your role in ${activeOrg?.name ?? 'this organization'} is ${role?.name ?? 'not set'}, which does not include this permission. Ask an organization owner to change your role.`}>
        <Link className="btn btn-primary" to={firstAllowed(can)}>Go to a page you can open</Link>
      </Empty>
    </section>
  );
}
