import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute, { RequirePerm } from './ProtectedRoute';
import PortalShell from '../components/layout/PortalShell';
import WelcomeScreen from '../pages/WelcomeScreen';
import { ForgotPassword, Login, Register } from '../pages/auth/AuthPages';
import Overview from '../pages/portal/Overview';
import Accounts from '../pages/portal/Accounts';
import Leads from '../pages/portal/Leads';
import Organizations from '../pages/portal/Organizations';
import Sources from '../pages/portal/Sources';
import Integrations from '../pages/portal/Integrations';
import Webhooks from '../pages/portal/Webhooks';
import ApiIntegrations from '../pages/portal/ApiIntegrations';
import LeadTransfers from '../pages/portal/LeadTransfers';
import AutomationRules from '../pages/portal/AutomationRules';
import AutomationHistory from '../pages/portal/AutomationHistory';
import WebhookLogs from '../pages/portal/WebhookLogs';
import Exports from '../pages/portal/Exports';
import Activity from '../pages/portal/Activity';
import Team from '../pages/portal/Team';
import Reports from '../pages/portal/Reports';
import Billing from '../pages/portal/Billing';
import Settings from '../pages/portal/Settings';
import Help from '../pages/portal/Help';
import AdminOverview from '../pages/admin/AdminOverview';
import AdminOrganizations from '../pages/admin/AdminOrganizations';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminRoles from '../pages/admin/AdminRoles';
import AdminPlans from '../pages/admin/AdminPlans';
import AdminAddons from '../pages/admin/AdminAddons';
import AdminBilling from '../pages/admin/AdminBilling';
import AdminActivity from '../pages/admin/AdminActivity';
import AdminWebhooks from '../pages/admin/AdminWebhooks';
import AdminIntegrations from '../pages/admin/AdminIntegrations';
import AdminSettings from '../pages/admin/AdminSettings';
import { Empty } from '../components/ui';
import { ROUTE_PERMS } from '../utils/access';

// Addresses used by the earlier version of the app.
const OLD_PATHS = { '/verify-otp': '/login', '/analytics': '/reports', '/notifications': '/dashboard', '/profile': '/settings', '/integrations/:platform': '/integrations', '/leads/:leadId': '/leads' };

const NotFound = ({ home }) => <section className="panel"><Empty title="Page not found" text="This page does not exist or has moved."><Link className="btn btn-primary" to={home}>Go to overview</Link></Empty></section>;

const ORG_PAGES = [
  ['/dashboard', Overview], ['/accounts', Accounts], ['/leads', Leads], ['/organizations', Organizations], ['/sources', Sources],
  ['/integrations', Integrations], ['/api-integrations', ApiIntegrations], ['/webhooks', Webhooks], ['/transfers', LeadTransfers], ['/automation', AutomationRules], ['/automation-history', AutomationHistory], ['/webhook-logs', WebhookLogs], ['/exports', Exports], ['/activity', Activity],
  ['/team', Team], ['/billing', Billing], ['/reports', Reports], ['/settings', Settings], ['/help', Help],
];

const ADMIN_PAGES = [
  ['dashboard', AdminOverview], ['organizations', AdminOrganizations], ['users', AdminUsers], ['roles', AdminRoles], ['plans', AdminPlans],
  ['addons', AdminAddons], ['billing', AdminBilling], ['activity', AdminActivity], ['webhooks', AdminWebhooks], ['integrations', AdminIntegrations], ['settings', AdminSettings],
];

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<WelcomeScreen />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      {Object.entries(OLD_PATHS).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}

      <Route element={<ProtectedRoute portal="admin" />}>
        <Route path="/admin" element={<PortalShell variant="admin" />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          {ADMIN_PAGES.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
          <Route path="*" element={<NotFound home="/admin/dashboard" />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute portal="org" />}>
        <Route element={<PortalShell variant="org" />}>
          {ORG_PAGES.map(([path, Page]) => <Route key={path} path={path} element={<RequirePerm perm={ROUTE_PERMS[path]}><Page /></RequirePerm>} />)}
          <Route path="*" element={<NotFound home="/dashboard" />} />
        </Route>
      </Route>
    </Routes>
  );
}
