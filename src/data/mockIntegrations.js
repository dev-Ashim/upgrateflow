export const LEAD_FIELDS = [
  { key: 'name', label: 'Customer name', target: 'full_name' },
  { key: 'phone', label: 'Phone number', target: 'mobile' },
  { key: 'email', label: 'Email', target: 'email' },
  { key: 'platform', label: 'Platform', target: 'lead_source' },
  { key: 'account', label: 'Account', target: 'source_account' },
  { key: 'organization', label: 'Organization', target: 'company' },
  { key: 'campaign', label: 'Campaign', target: 'campaign_name' },
  { key: 'form', label: 'Lead form', target: 'form_name' },
  { key: 'interest', label: 'Interested in', target: 'product_interest' },
  { key: 'callTime', label: 'Preferred call time', target: 'call_time' },
  { key: 'requirements', label: 'Requirements', target: 'remarks' },
  { key: 'date', label: 'Date received', target: 'created_at' },
  { key: 'status', label: 'Lead status', target: 'stage' },
];

export const INTEGRATION_TYPES = {
  rest: { label: 'REST API', hint: 'Post each lead to any HTTP endpoint', method: 'POST' },
  webhook: { label: 'Webhook', hint: 'Notify a URL the moment a lead arrives', method: 'POST' },
  crm: { label: 'Custom CRM', hint: 'Match lead fields to your CRM', method: 'POST' },
  erp: { label: 'Custom ERP', hint: 'Create enquiries in your ERP', method: 'PUT' },
  external: { label: 'External software', hint: 'Telecalling, email or other tools', method: 'POST' },
};

export const AUTH_TYPES = ['API key', 'Bearer token', 'Basic auth', 'None'];

// accountIds: null sends leads from every account. A list sends only those accounts.
const mapping = keys => LEAD_FIELDS.map(f => ({ field: f.key, target: f.target, on: keys.includes(f.key) }));
export const defaultMapping = () => mapping(['name', 'phone', 'email', 'platform', 'campaign', 'form', 'date']);

export const mockIntegrations = [
  { id: 'int_sky', name: 'Skyline Sales CRM', type: 'crm', orgId: 'org_skyline', url: 'https://crm.skyline.example/api/leads', method: 'POST', auth: 'Bearer token', enabled: true, accountIds: null, mapping: mapping(['name', 'phone', 'email', 'platform', 'campaign', 'interest', 'callTime', 'date']) },
  { id: 'int_vel', name: 'Velocity Dealer ERP', type: 'erp', orgId: 'org_velocity', url: 'https://erp.velocity.example/v2/enquiries', method: 'PUT', auth: 'API key', enabled: true, accountIds: null, mapping: mapping(['name', 'phone', 'email', 'platform', 'account', 'interest', 'date']) },
  { id: 'int_bp', name: 'BrightPath Admissions Webhook', type: 'webhook', orgId: 'org_brightpath', url: 'https://hooks.brightpath.example/new-lead', method: 'POST', auth: 'API key', enabled: true, accountIds: null, mapping: defaultMapping() },
  { id: 'int_ad', name: 'AdCraft Client Reporting', type: 'rest', orgId: 'org_adcraft', url: 'https://api.adcraft.example/leads', method: 'POST', auth: 'None', enabled: false, accountIds: null, mapping: defaultMapping() },
];
