// Permission catalogue. The keys are used for navigation, route guards and buttons.
export const PERMISSION_GROUPS = [
  ['Dashboard', [['dashboard.view', 'View dashboard']]],
  ['Leads', [['leads.view', 'View leads'], ['leads.create', 'Create leads'], ['leads.edit', 'Edit leads'], ['leads.delete', 'Delete leads'], ['leads.export', 'Export leads'], ['leads.transfer', 'Transfer leads']]],
  ['Accounts', [['accounts.view', 'View accounts'], ['accounts.connect', 'Connect accounts'], ['accounts.disconnect', 'Disconnect accounts']]],
  ['Integrations', [['integrations.view', 'View integrations'], ['integrations.create', 'Create integrations'], ['integrations.edit', 'Edit integrations'], ['integrations.delete', 'Delete integrations']]],
  ['Team', [['team.view', 'View members'], ['team.invite', 'Invite members'], ['team.roles', 'Manage roles']]],
  ['Billing', [['billing.view', 'View billing'], ['billing.manage', 'Manage subscription'], ['billing.addons', 'Purchase add-ons']]],
  ['Activity', [['activity.view', 'View activity logs']]],
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap(([, list]) => list.map(([k]) => k));
export const PERMISSION_LABEL = Object.fromEntries(PERMISSION_GROUPS.flatMap(([, list]) => list));

const except = (...keys) => ALL_PERMISSIONS.filter(k => !keys.includes(k));

// scope: platform roles belong to the UpgrateFlow team, org roles to customers.
// locked: permissions cannot be edited, so nobody can lock themselves out.
export const mockRoles = [
  { id: 'role_super', name: 'Super Admin', scope: 'platform', system: true, locked: true, description: 'UpgrateFlow staff. Full access to every organization, plan and system setting.', permissions: ALL_PERMISSIONS },
  { id: 'role_owner', name: 'Organization Owner', scope: 'org', system: true, locked: true, description: 'Owns the organization and its subscription. Has every organization permission.', permissions: ALL_PERMISSIONS },
  { id: 'role_admin', name: 'Organization Admin', scope: 'org', system: true, description: 'Runs day-to-day setup: accounts, integrations and team. Cannot change the plan.', permissions: except('billing.manage') },
  { id: 'role_manager', name: 'Manager', scope: 'org', system: true, description: 'Works the leads, exports and transfers them, and watches delivery.', permissions: ['dashboard.view', 'leads.view', 'leads.create', 'leads.edit', 'leads.export', 'leads.transfer', 'accounts.view', 'integrations.view', 'team.view', 'activity.view'] },
  { id: 'role_agent', name: 'Agent', scope: 'org', system: true, description: 'Calls customers and updates lead status and notes.', permissions: ['dashboard.view', 'leads.view', 'leads.create', 'leads.edit'] },
  { id: 'role_viewer', name: 'Viewer', scope: 'org', system: true, description: 'Read-only access to the dashboard, leads, accounts and integrations.', permissions: ['dashboard.view', 'leads.view', 'accounts.view', 'integrations.view'] },
];
