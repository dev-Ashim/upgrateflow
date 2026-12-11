// Illustrative demo prices only. They are not confirmed commercial pricing.
export const PLAN_FEATURES = [
  ['csv_export', 'CSV exports'],
  ['basic_integrations', 'Basic integrations'],
  ['advanced_integrations', 'Advanced integrations'],
  ['webhooks', 'Webhook integrations'],
  ['advanced_reports', 'Advanced reports'],
  ['priority_support', 'Priority support'],
];
export const FEATURE_LABEL = Object.fromEntries(PLAN_FEATURES);

export const mockPlans = [
  { id: 'plan_starter', name: 'Starter', description: 'For a single business getting started with lead collection.', monthly: 999, perLead: 0.5, maxUsers: 3, features: ['csv_export', 'basic_integrations'], active: true },
  { id: 'plan_growth', name: 'Growth', description: 'For growing teams that send leads to their CRM automatically.', monthly: 2499, perLead: 0.4, maxUsers: 10, features: ['csv_export', 'basic_integrations', 'advanced_integrations', 'webhooks'], active: true },
  { id: 'plan_business', name: 'Business', description: 'For larger teams that need reporting and faster support.', monthly: 4999, perLead: 0.3, maxUsers: 25, features: ['csv_export', 'basic_integrations', 'advanced_integrations', 'webhooks', 'advanced_reports', 'priority_support'], active: true },
];
