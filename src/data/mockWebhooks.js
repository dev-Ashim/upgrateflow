// Demo webhook destinations. The endpoints use .example domains, so they can never be real.
// Secrets are never stored: auth.set says one was saved, auth.last4 is shown masked.
import { defaultWebhookMapping } from '../utils/webhooks';

const map = pairs => pairs.map(([source, target, value = ''], i) => ({ id: `m${i + 1}`, source, target, value }));

export const mockWebhooks = [
  {
    id: 'wh_sky_crm', orgId: 'org_skyline', name: 'Skyline Sales CRM', description: 'Creates a contact in the sales CRM for every new property enquiry.',
    url: 'https://crm.skyline.example/hooks/leads', method: 'POST', authType: 'bearer', auth: { set: true, last4: '9f2c' },
    headers: [{ key: 'X-Source', value: 'upgrateflow' }], timeout: 10, retries: 3, autoDelivery: true, status: 'active',
    mapping: defaultWebhookMapping(), since: 80, createdBy: 'u_meera',
  },
  {
    id: 'wh_sky_call', orgId: 'org_skyline', name: 'Telecalling Queue', description: 'Pushes hot leads to the call-centre dialler.',
    url: 'https://dialer.callhub.example/api/v1/queue', method: 'POST', authType: 'api_key', auth: { set: true, last4: 'a71d', headerName: 'X-API-Key' },
    headers: [], timeout: 8, retries: 2, autoDelivery: true, status: 'active',
    mapping: map([['full_name', 'name'], ['phone', 'phone'], ['interest', 'product'], ['call_time', 'preferred_slot'], ['custom', 'queue', 'skyline-sales']]), since: 34, createdBy: 'u_demo',
  },
  {
    id: 'wh_vel_erp', orgId: 'org_velocity', name: 'Dealer ERP Enquiries', description: 'Creates an enquiry in the dealership ERP.',
    url: 'https://erp.velocity.example/v2/enquiries', method: 'POST', authType: 'basic', auth: { set: true, username: 'uf_integration' },
    headers: [{ key: 'X-Branch', value: 'AHM-01' }], timeout: 15, retries: 3, autoDelivery: true, status: 'active',
    mapping: map([['full_name', 'customer_name'], ['phone', 'mobile'], ['email', 'email'], ['interest', 'model_interest'], ['platform', 'source'], ['lead_id', 'ref_id']]), since: 120, createdBy: 'u_rohan',
  },
  {
    id: 'wh_vel_old', orgId: 'org_velocity', name: 'Legacy Service CRM', description: 'Old service-booking endpoint. Kept for reference.',
    url: 'https://service-crm.velocity.example/invalid/endpoint', method: 'POST', authType: 'none', auth: { set: false },
    headers: [], timeout: 10, retries: 1, autoDelivery: false, status: 'inactive',
    mapping: map([['full_name', 'name'], ['phone', 'phone']]), since: 150, createdBy: 'u_rohan',
  },
  {
    id: 'wh_bp_adm', orgId: 'org_brightpath', name: 'Admissions Portal', description: 'Sends counselling requests to the admissions team.',
    url: 'https://admissions.brightpath.example/webhook', method: 'POST', authType: 'api_key', auth: { set: true, last4: '3e8b', headerName: 'X-Admissions-Key' },
    headers: [], timeout: 10, retries: 3, autoDelivery: true, status: 'active',
    mapping: map([['full_name', 'student_name'], ['phone', 'contact_no'], ['email', 'email'], ['interest', 'course'], ['campaign', 'utm_campaign']]), since: 95, createdBy: 'u_anita',
  },
  {
    id: 'wh_ad_report', orgId: 'org_adcraft', name: 'Client Reporting Sheet', description: 'Appends each lead to the client reporting service.',
    url: 'https://reports.adcraft.example/ingest', method: 'POST', authType: 'bearer', auth: { set: true, last4: '55e0' },
    headers: [], timeout: 10, retries: 2, autoDelivery: false, status: 'active',
    mapping: map([['full_name', 'lead_name'], ['phone', 'lead_phone'], ['account', 'client_account'], ['campaign', 'campaign'], ['created_at', 'received_at']]), since: 48, createdBy: 'u_demo',
  },
];
