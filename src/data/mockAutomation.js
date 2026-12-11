// Seed data for API integrations, pods, lead transfers, automation rules and their execution history.
// All endpoints use .example domains. Secrets are never stored: only a masked last-four hint.
import { DEFAULT_BODY, DEFAULT_HEADERS, renderBody } from '../utils/apiIntegrations';
import { leadSource } from '../services/automationEngine';

const REAL_ESTATE_BODY = `{
  "contact": {
    "name": "{{full_name}}",
    "mobile": "{{phone}}",
    "email": "{{email}}"
  },
  "enquiry": {
    "project": "{{interest}}",
    "channel": "{{platform}}",
    "campaign": "{{campaign}}"
  },
  "external_id": "{{lead_id}}"
}`;

const ERP_BODY = `{
  "customer_name": "{{full_name}}",
  "mobile_no": "{{phone}}",
  "email_id": "{{email}}",
  "model_interest": "{{interest}}",
  "lead_channel": "{{platform}}",
  "branch": "{{city}}"
}`;

/** since: days ago it was created. used: minutes ago it was last used (null = never). */
export const mockApiIntegrations = [
  { id: 'api_sky_crm', orgId: 'org_skyline', name: 'Skyline Sales CRM', description: 'Main sales CRM used by the Pune sales team.', category: 'real_estate_crm', url: 'https://crm.skyline.example/api/v2/leads', method: 'POST', authType: 'bearer', auth: { set: true, last4: '9f2a' }, headers: [...DEFAULT_HEADERS(), { id: 'h3', key: 'X-API-Version', value: 'v2', enabled: true }], body: REAL_ESTATE_BODY, timeout: 15, retries: 2, status: 'active', notes: 'Owner: Meera Kulkarni.', since: 64, used: 42, total: 214, failed: 3 },
  { id: 'api_sky_broker', orgId: 'org_skyline', name: 'Channel Partner Portal', description: 'Shares plot enquiries with channel partners.', category: 'lead_mgmt', url: 'https://partners.skyline.example/partial/enquiries', method: 'PUT', authType: 'api_key', auth: { set: true, last4: '71c0', headerName: 'X-Partner-Key', placement: 'header' }, headers: DEFAULT_HEADERS(), body: DEFAULT_BODY, timeout: 10, retries: 1, status: 'active', notes: 'Rejects duplicate phone numbers (shows partial failures).', since: 30, used: 60 * 26, total: 58, failed: 9 },
  { id: 'api_sky_legacy', orgId: 'org_skyline', name: 'Legacy Sheets Bridge', description: 'Old spreadsheet bridge. Kept for reference.', category: 'other', url: 'https://bridge.skyline.example/fail/import', method: 'POST', authType: 'none', auth: { set: false }, headers: DEFAULT_HEADERS(), body: DEFAULT_BODY, timeout: 20, retries: 0, status: 'inactive', notes: '', since: 150, used: 60 * 24 * 40, total: 31, failed: 31 },
  { id: 'api_vel_erp', orgId: 'org_velocity', name: 'Velocity Dealer ERP', description: 'Creates enquiries in the dealer management system.', category: 'erp', url: 'https://erp.velocity.example/v2/enquiries', method: 'PUT', authType: 'basic', auth: { set: true, username: 'uf_integration' }, headers: DEFAULT_HEADERS(), body: ERP_BODY, timeout: 20, retries: 3, status: 'active', notes: '', since: 90, used: 95, total: 402, failed: 12 },
  { id: 'api_bp_crm', orgId: 'org_brightpath', name: 'Admissions CRM', description: 'Counsellor queue for new admission enquiries.', category: 'crm', url: 'https://admissions.brightpath.example/api/leads', method: 'POST', authType: 'custom', auth: { set: true, last4: 'a1b2', headerName: 'X-BrightPath-Signature' }, headers: DEFAULT_HEADERS(), body: DEFAULT_BODY, timeout: 15, retries: 2, status: 'active', notes: '', since: 45, used: 180, total: 133, failed: 0 },
  { id: 'api_ad_report', orgId: 'org_adcraft', name: 'Client Reporting API', description: 'Pushes client leads to the reporting dashboard.', category: 'other', url: 'https://api.adcraft.example/leads', method: 'PATCH', authType: 'api_key', auth: { set: true, last4: '0c3d', headerName: 'api_key', placement: 'query' }, headers: DEFAULT_HEADERS(), body: DEFAULT_BODY, timeout: 15, retries: 2, status: 'inactive', notes: '', since: 20, used: null, total: 0, failed: 0 },
];

export const mockPods = [
  { id: 'pod_sky_west', orgId: 'org_skyline', name: 'West Pune Sales Pod', leadName: 'Arjun Mehta', members: 6, focus: 'Baner, Wakad, Hinjewadi' },
  { id: 'pod_sky_luxury', orgId: 'org_skyline', name: 'Luxury Villas Pod', leadName: 'Sana Shaikh', members: 4, focus: 'Villas and plots' },
  { id: 'pod_sky_tele', orgId: 'org_skyline', name: 'Telecalling Pod', leadName: 'Rahul Joshi', members: 9, focus: 'First call within 15 minutes' },
  { id: 'pod_vel_sales', orgId: 'org_velocity', name: 'New Car Sales Pod', leadName: 'Karan Patel', members: 7, focus: 'SUVs and sedans' },
  { id: 'pod_vel_service', orgId: 'org_velocity', name: 'Service Desk Pod', leadName: 'Nisha Shah', members: 5, focus: 'Service bookings' },
  { id: 'pod_bp_counsel', orgId: 'org_brightpath', name: 'Admissions Counsellors', leadName: 'Divya Iyer', members: 8, focus: 'Diploma and MBA prep' },
  { id: 'pod_ad_clients', orgId: 'org_adcraft', name: 'Client Success Pod', leadName: 'Tara Gill', members: 3, focus: 'FitNest and other clients' },
  { id: 'pod_hb_front', orgId: 'org_harbour', name: 'Front Desk Pod', leadName: 'Joseph Mathew', members: 4, focus: 'Appointments' },
];

export const mockRules = [
  { id: 'rule_sky_fb', orgId: 'org_skyline', name: 'Facebook Auto Transfer', description: 'New Facebook leads go to the sales CRM after 30 minutes, giving telecallers a head start.', trigger: 'lead_created', sources: ['facebook', 'instagram'], conditions: [{ id: 'c1', field: 'status', op: 'equals', value: 'new' }, { id: 'c2', field: 'phone', op: 'not_empty', value: '' }], logic: 'and', delay: { preset: '30', value: 30, unit: 'minutes' }, destination: { type: 'api', id: 'api_sky_crm' }, status: 'active', since: 21, triggered: 35 },
  { id: 'rule_sky_ga', orgId: 'org_skyline', name: 'Google Ads to Telecalling Pod', description: 'Google Ads enquiries are assigned to the telecalling pod straight away.', trigger: 'lead_from_source', sources: ['googleAds'], conditions: [], logic: 'and', delay: { preset: '0', value: 0, unit: 'minutes' }, destination: { type: 'pod', id: 'pod_sky_tele' }, status: 'active', since: 12, triggered: 60 * 3 },
  { id: 'rule_sky_partner', orgId: 'org_skyline', name: 'Plots to Channel Partners', description: 'Plot enquiries are shared with partners after one hour.', trigger: 'matches_conditions', sources: [], conditions: [{ id: 'c1', field: 'interest', op: 'contains', value: 'plot' }], logic: 'and', delay: { preset: '60', value: 60, unit: 'minutes' }, destination: { type: 'api', id: 'api_sky_broker' }, status: 'paused', since: 9, triggered: 60 * 30 },
  { id: 'rule_vel_all', orgId: 'org_velocity', name: 'All leads to Dealer ERP', description: '', trigger: 'lead_created', sources: [], conditions: [], logic: 'and', delay: { preset: '5', value: 5, unit: 'minutes' }, destination: { type: 'api', id: 'api_vel_erp' }, status: 'active', since: 40, triggered: 90 },
  { id: 'rule_bp_hot', orgId: 'org_brightpath', name: 'Interested leads to counsellors', description: 'When a lead is marked Interested, assign it to the counsellors pod.', trigger: 'status_changed', sources: [], conditions: [{ id: 'c1', field: 'status', op: 'equals', value: 'interested' }], logic: 'and', delay: { preset: '0', value: 0, unit: 'minutes' }, destination: { type: 'pod', id: 'pod_bp_counsel' }, status: 'active', since: 15, triggered: 60 * 8 },
];

/**
 * Builds seeded executions and transfers from real seed leads, so detail drawers show believable data.
 * Returns { executions, leadTransfers }.
 */
export function buildAutomationHistory(leads, apis, pods, rules, organizations, now) {
  const ago = m => new Date(now - m * 60000).toISOString();
  const orgOf = id => organizations.find(o => o.id === id);
  const apiOf = id => apis.find(a => a.id === id);
  const destName = d => (d.type === 'api' ? apiOf(d.id)?.name : d.type === 'pod' ? pods.find(p => p.id === d.id)?.name : d.id) ?? 'Removed destination';
  const executions = [];
  const leadTransfers = [];
  let n = 1;

  // Automated history for the Skyline Facebook rule and Velocity ERP rule.
  const plan = [
    ['rule_sky_fb', 'org_skyline', l => ['facebook', 'instagram'].includes(l.platform), 14],
    ['rule_sky_ga', 'org_skyline', l => l.platform === 'googleAds', 8],
    ['rule_vel_all', 'org_velocity', () => true, 10],
  ];
  for (const [ruleId, orgId, pickLead, count] of plan) {
    const rule = rules.find(r => r.id === ruleId);
    const list = leads.filter(l => l.orgId === orgId && pickLead(l)).slice(0, count);
    list.forEach((lead, i) => {
      const scheduledMin = 50 + i * 95;
      const failed = ruleId === 'rule_vel_all' && i % 4 === 3;
      const scheduled = i === 0 && ruleId === 'rule_sky_fb';
      const id = `exe_${String(n).padStart(4, '0')}`;
      const tid = `trf_${String(n).padStart(4, '0')}`;
      n += 1;
      const api = rule.destination.type === 'api' ? apiOf(rule.destination.id) : null;
      const exec = {
        id, orgId, ruleId, ruleName: rule.name, leadId: lead.id, leadName: lead.name, source: leadSource(lead),
        createdAt: ago(scheduledMin + 30), scheduledAt: scheduled ? new Date(now + 12 * 60000).toISOString() : ago(scheduledMin),
        executedAt: scheduled ? null : ago(scheduledMin - 1), destination: { ...rule.destination, name: destName(rule.destination) },
        status: scheduled ? 'scheduled' : failed ? 'failed' : 'completed', attempts: scheduled ? 0 : 1,
        transferId: scheduled ? null : tid, error: failed ? 'The destination returned a server error.' : null,
      };
      executions.push(exec);
      if (scheduled) return;
      leadTransfers.push({
        id: tid, orgId, type: 'automated', status: failed ? 'failed' : 'completed', at: exec.executedAt,
        destination: { type: rule.destination.type, id: rule.destination.id, name: exec.destination.name },
        endpoint: api?.url ?? null, method: api?.method ?? null, leadIds: [lead.id], leadNames: [lead.name],
        payload: api ? [renderBody(api.body, lead, orgOf(orgId))] : null,
        response: api ? (failed ? { httpStatus: 500, body: { error: 'internal_error' } } : { httpStatus: api.method === 'POST' ? 201 : 200, body: { status: 'created' } }) : { assignedTo: exec.destination.name },
        failed: failed ? [{ leadId: lead.id, leadName: lead.name, error: exec.error }] : [],
        ruleId, executionId: id, by: 'Automation',
      });
    });
  }

  // A few manual transfers.
  const sky = leads.filter(l => l.orgId === 'org_skyline');
  const manual = [
    { type: 'manual_api', api: 'api_sky_crm', list: sky.slice(20, 26), mins: 60 * 5, status: 'completed' },
    { type: 'manual_api', api: 'api_sky_broker', list: sky.slice(30, 36), mins: 60 * 20, status: 'partially_failed' },
    { type: 'pod', pod: 'pod_sky_west', list: sky.slice(40, 44), mins: 60 * 27, status: 'completed' },
  ];
  for (const m of manual) {
    const id = `trf_${String(n).padStart(4, '0')}`;
    n += 1;
    const api = m.api ? apiOf(m.api) : null;
    const failed = m.status === 'partially_failed' ? m.list.filter((_, i) => i % 3 === 2).map(l => ({ leadId: l.id, leadName: l.name, error: 'Rejected by the destination: duplicate phone number.' })) : [];
    leadTransfers.push({
      id, orgId: 'org_skyline', type: m.type, status: m.status, at: ago(m.mins),
      destination: api ? { type: 'api', id: api.id, name: api.name } : { type: 'pod', id: m.pod, name: pods.find(p => p.id === m.pod).name },
      endpoint: api?.url ?? null, method: api?.method ?? null, leadIds: m.list.map(l => l.id), leadNames: m.list.map(l => l.name),
      payload: api ? m.list.slice(0, 3).map(l => renderBody(api.body, l, orgOf('org_skyline'))) : null,
      response: api ? { httpStatus: failed.length ? 207 : 201, body: { accepted: m.list.length - failed.length, rejected: failed.length } } : { assignedTo: pods.find(p => p.id === m.pod).name },
      failed, by: 'Meera Kulkarni',
    });
  }

  executions.sort((a, b) => (a.scheduledAt < b.scheduledAt ? 1 : -1));
  leadTransfers.sort((a, b) => (a.at < b.at ? 1 : -1));
  return { executions, leadTransfers };
}
