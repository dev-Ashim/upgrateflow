import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PortalShell from '../components/layout/PortalShell';
import WelcomeScreen from '../pages/WelcomeScreen';
import { ForgotPassword, Login, Register } from '../pages/auth/AuthPages';
import Overview from '../pages/portal/Overview';
import Accounts from '../pages/portal/Accounts';
import Leads from '../pages/portal/Leads';
import Organizations from '../pages/portal/Organizations';
import Sources from '../pages/portal/Sources';
import Integrations from '../pages/portal/Integrations';
import Exports from '../pages/portal/Exports';
import Reports from '../pages/portal/Reports';
import Billing from '../pages/portal/Billing';
import Settings from '../pages/portal/Settings';
import Help from '../pages/portal/Help';
import { Empty } from '../components/ui';

// Addresses used by the earlier version of the app.
const OLD_PATHS = { '/verify-otp': '/login', '/analytics': '/reports', '/activity': '/dashboard', '/notifications': '/dashboard', '/profile': '/settings', '/integrations/:platform': '/integrations', '/leads/:leadId': '/leads' };

const NotFound = () => <section className="panel"><Empty title="Page not found" text="This page does not exist or has moved."><Link className="btn btn-primary" to="/dashboard">Go to overview</Link></Empty></section>;

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<WelcomeScreen />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      {Object.entries(OLD_PATHS).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}

      <Route element={<ProtectedRoute />}>
        <Route element={<PortalShell />}>
          <Route path="/dashboard" element={<Overview />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/sources" element={<Sources />} />
          <Route path="/integrations" element={<Integrations />} />
          <Route path="/exports" element={<Exports />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<Help />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
