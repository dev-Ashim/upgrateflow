// Who can open what. Used by the sidebars, the route guards and the buttons on each page.
export const homeFor = user => (user?.platform ? '/admin/dashboard' : '/dashboard');

/** The permission each organization route needs. Routes not listed are open to every member. */
export const ROUTE_PERMS = {
  '/dashboard': 'dashboard.view',
  '/accounts': 'accounts.view',
  '/leads': 'leads.view',
  '/sources': 'accounts.view',
  '/integrations': 'integrations.view',
  '/api-integrations': 'integrations.view',
  '/webhooks': 'integrations.view',
  '/transfers': 'leads.view',
  '/automation': 'integrations.view',
  '/automation-history': 'integrations.view',
  '/webhook-logs': 'integrations.view',
  '/exports': 'leads.export',
  '/activity': 'activity.view',
  '/team': 'team.view',
  '/billing': 'billing.view',
  '/reports': 'dashboard.view',
};

/** First organization page this member is allowed to open. */
export function firstAllowed(can) {
  const hit = Object.entries(ROUTE_PERMS).find(([, p]) => can(p));
  return hit ? hit[0] : '/organizations';
}
