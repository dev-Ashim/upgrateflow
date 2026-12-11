// unit: 'month' is a flat monthly price, 'user' is charged per extra user per month.
// grants: plan feature the add-on unlocks for an organization whose plan lacks it.
export const mockAddons = [
  { id: 'addon_webhooks', name: 'Advanced Webhooks', description: 'Webhook integrations with field mapping, retries and delivery logs.', price: 299, unit: 'month', grants: 'webhooks', active: true },
  { id: 'addon_users', name: 'Additional Users', description: 'Add seats beyond the plan limit.', price: 99, unit: 'user', grants: null, active: true },
  { id: 'addon_reports', name: 'Advanced Reports', description: 'Conversion and source reports with longer history.', price: 199, unit: 'month', grants: 'advanced_reports', active: true },
  { id: 'addon_support', name: 'Priority Support', description: 'Four-hour response time on working days.', price: 499, unit: 'month', grants: 'priority_support', active: true },
];
