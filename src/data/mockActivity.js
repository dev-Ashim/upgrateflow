// Audit history at the start of the demo. New entries are added by the context actions.
// [minutes ago, action, module, userId, orgId, status, target, details]
const H = 60;
const D = 24 * H;
const RAW = [
  [2, 'Login', 'Auth', 'u_admin', null, 'success', 'Super Admin portal'],
  [3, 'Account synced', 'Accounts', 'u_meera', 'org_skyline', 'success', 'Skyline Realty Ads'],
  [9, 'Webhook delivery succeeded', 'Webhooks', null, 'org_skyline', 'success', 'Skyline Sales CRM'],
  [18, 'Leads exported', 'Exports', 'u_nikhil', 'org_skyline', 'success', 'skyline_leads_today.csv', { records: 14, format: 'CSV' }],
  [35, 'Login', 'Auth', 'u_demo', null, 'success', 'Organization portal'],
  [52, 'Webhook delivery failed', 'Webhooks', null, 'org_velocity', 'failed', 'Dealer ERP Enquiries', { httpStatus: 500 }],
  [75, 'Lead updated', 'Leads', 'u_priya', 'org_skyline', 'success', 'Status changed to Contacted'],
  [2 * H, 'User invited', 'Users', 'u_anita', 'org_brightpath', 'success', 'vivek@brightpath.example', { role: 'Manager' }],
  [3 * H, 'Webhook updated', 'Webhooks', 'u_demo', 'org_skyline', 'success', 'Telecalling Queue'],
  [4 * H, 'Integration updated', 'Integrations', 'u_rohan', 'org_velocity', 'success', 'Velocity Dealer ERP'],
  [5 * H, 'Payment received', 'Billing', null, 'org_skyline', 'success', 'Invoice paid by UPI'],
  [7 * H, 'Login', 'Auth', 'u_rohan', null, 'success', 'Organization portal'],
  [9 * H, 'Leads exported', 'Exports', 'u_tanvi', 'org_adcraft', 'success', 'adcraft_fitnest_week.csv', { records: 32, format: 'CSV' }],
  [14 * H, 'Login failed', 'Auth', null, null, 'failed', 'unknown@example.com'],
  [20 * H, 'Organization created', 'Organizations', 'u_ops', 'org_harbour', 'success', 'Harbour Clinics'],
  [22 * H, 'Leads exported', 'Exports', 'u_meera', 'org_skyline', 'success', 'skyline_last_7_days.csv', { records: 96, format: 'CSV' }],
  [23 * H, 'Account sync failed', 'Accounts', null, 'org_velocity', 'failed', 'Velocity Service Centre'],
  [26 * H, 'Role updated', 'Roles', 'u_admin', null, 'success', 'Manager', { change: 'Added Export leads' }],
  [30 * H, 'Subscription changed', 'Billing', 'u_ops', 'org_velocity', 'success', 'Reports add-on reviewed'],
  [D + 8 * H, 'Webhook activated', 'Webhooks', 'u_anita', 'org_brightpath', 'success', 'Admissions Portal'],
  [D + 20 * H, 'Account expired', 'Accounts', null, 'org_brightpath', 'warning', '@brightpath.academy'],
  [2 * D, 'Integration created', 'Integrations', 'u_meera', 'org_skyline', 'success', 'Skyline Sales CRM'],
  [2 * D + 5 * H, 'User removed', 'Users', 'u_meera', 'org_skyline', 'success', 'former.agent@skyline.example'],
  [2 * D + 22 * H, 'Account connected', 'Accounts', 'u_demo', 'org_adcraft', 'success', 'FitNest Gyms (client)'],
  [3 * D, 'Organization updated', 'Organizations', 'u_admin', 'org_brightpath', 'success', 'BrightPath Academy', { change: 'Billing email updated' }],
  [3 * D + 6 * H, 'Payment reminder sent', 'Billing', 'u_ops', 'org_brightpath', 'warning', 'Overdue invoice'],
  [4 * D, 'Account expired', 'Accounts', null, 'org_skyline', 'warning', 'Skyline Plots & Land'],
  [5 * D, 'Webhook deactivated', 'Webhooks', 'u_rohan', 'org_velocity', 'success', 'Legacy Service CRM'],
  [6 * D, 'Add-on purchased', 'Billing', 'u_meera', 'org_skyline', 'success', 'Additional Users x 2'],
  [8 * D, 'Organization suspended', 'Organizations', 'u_admin', 'org_northwind', 'warning', 'Northwind Interiors', { reason: 'Two invoices overdue for more than 30 days.' }],
  [9 * D, 'Role created', 'Roles', 'u_admin', null, 'success', 'Viewer'],
  [10 * D, 'Account disconnected', 'Accounts', 'u_anita', 'org_brightpath', 'success', 'BrightPath Online'],
  [12 * D, 'Webhook created', 'Webhooks', 'u_demo', 'org_adcraft', 'success', 'Client Reporting Sheet'],
  [14 * D, 'Add-on removed', 'Billing', 'u_ops', 'org_velocity', 'success', 'Priority Support'],
  [18 * D, 'Integration created', 'Integrations', 'u_rohan', 'org_velocity', 'success', 'Velocity Dealer ERP'],
  [21 * D, 'Subscription changed', 'Billing', 'u_meera', 'org_skyline', 'success', 'Growth to Business'],
  [25 * D, 'Webhook created', 'Webhooks', 'u_anita', 'org_brightpath', 'success', 'Admissions Portal'],
  [30 * D, 'Add-on purchased', 'Billing', 'u_demo', 'org_adcraft', 'success', 'Advanced Webhooks'],
  [34 * D, 'Webhook created', 'Webhooks', 'u_demo', 'org_skyline', 'success', 'Telecalling Queue'],
  [40 * D, 'Add-on purchased', 'Billing', 'u_rohan', 'org_velocity', 'success', 'Advanced Reports'],
];

// IP addresses come from the ranges reserved for documentation, so they never point at a real machine.
export const mockIp = key => {
  let h = 0;
  for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${['203.0.113', '198.51.100', '192.0.2'][h % 3]}.${(h % 200) + 20}`;
};

export function buildActivity(users, now) {
  return RAW.map(([mins, action, module, userId, orgId, status, target, details], i) => {
    const u = users.find(x => x.id === userId);
    return {
      id: `act_seed_${i + 1}`,
      at: new Date(now - mins * 60000).toISOString(),
      action, module, orgId, status, target, details: details || null,
      userId: u?.id ?? null,
      userName: u?.name ?? 'System',
      userEmail: u?.email ?? '',
      ip: u ? mockIp(u.id) : 'internal',
    };
  });
}
