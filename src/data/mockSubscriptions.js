// One subscription per organization. since = days before the demo starts.
// addons: [{ addonId, qty, since }]. history: plan changes, newest first.
export const mockSubscriptions = [
  { id: 'sub_skyline', orgId: 'org_skyline', planId: 'plan_business', status: 'active', since: 210, addons: [{ addonId: 'addon_users', qty: 2, since: 60 }], history: [{ from: 'plan_growth', to: 'plan_business', ago: 95, by: 'Meera Kulkarni' }, { from: null, to: 'plan_growth', ago: 210, by: 'Meera Kulkarni' }] },
  { id: 'sub_velocity', orgId: 'org_velocity', planId: 'plan_growth', status: 'active', since: 196, addons: [{ addonId: 'addon_reports', qty: 1, since: 40 }], history: [{ from: null, to: 'plan_growth', ago: 196, by: 'Rohan Desai' }] },
  { id: 'sub_brightpath', orgId: 'org_brightpath', planId: 'plan_growth', status: 'past_due', since: 181, addons: [{ addonId: 'addon_support', qty: 1, since: 70 }], history: [{ from: null, to: 'plan_growth', ago: 181, by: 'Anita Rao' }] },
  { id: 'sub_adcraft', orgId: 'org_adcraft', planId: 'plan_starter', status: 'active', since: 166, addons: [{ addonId: 'addon_webhooks', qty: 1, since: 50 }], history: [{ from: null, to: 'plan_starter', ago: 166, by: 'Kabir Sethi' }] },
  { id: 'sub_harbour', orgId: 'org_harbour', planId: 'plan_starter', status: 'trial', since: 9, addons: [], history: [{ from: null, to: 'plan_starter', ago: 9, by: 'Leena Thomas' }] },
  { id: 'sub_northwind', orgId: 'org_northwind', planId: 'plan_starter', status: 'suspended', since: 120, addons: [], history: [{ from: null, to: 'plan_starter', ago: 120, by: 'Imran Siddiqui' }] },
];

export const SUB_STATUS = {
  active: { label: 'Active', tone: 'success' },
  trial: { label: 'Trial', tone: 'info' },
  past_due: { label: 'Past due', tone: 'warning' },
  suspended: { label: 'Suspended', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};
