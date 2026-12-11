// Webhook helpers: payload mapping, credential masking and the simulated HTTP outcome.
// No network request is ever made.
import { PLATFORMS, LEAD_STATUS } from '../config/brand';

export const AUTH_TYPES = {
  none: 'None',
  bearer: 'Bearer token',
  api_key: 'API key',
  basic: 'Basic authentication',
};

/** UpgrateFlow fields a webhook can send. value(lead, org) returns what goes in the payload. */
export const SOURCE_FIELDS = [
  ['full_name', 'Full name', l => l.name],
  ['phone', 'Phone', l => l.phone.replace(/\s/g, '')],
  ['email', 'Email', l => l.email],
  ['campaign', 'Campaign', l => l.campaign],
  ['platform', 'Platform', l => PLATFORMS[l.platform]?.name ?? l.platform],
  ['organization', 'Organization', (l, org) => org?.name ?? ''],
  ['lead_id', 'Lead ID', l => l.id],
  ['city', 'City', (l, org) => org?.city ?? ''],
  ['account', 'Ad account', l => l.accountName],
  ['form', 'Lead form', l => l.formName],
  ['interest', 'Interested in', l => l.interest],
  ['call_time', 'Preferred call time', l => l.callTime],
  ['requirements', 'Requirements', l => l.requirements],
  ['status', 'Lead status', l => LEAD_STATUS[l.status]?.label ?? l.status],
  ['created_at', 'Received at', l => l.date],
  ['custom', 'Custom value', () => ''],
];
export const SOURCE_LABEL = Object.fromEntries(SOURCE_FIELDS.map(([k, label]) => [k, label]));

export const defaultWebhookMapping = () => [
  ['full_name', 'contact_name'], ['phone', 'mobile_number'], ['email', 'email_address'], ['campaign', 'campaign_source'],
  ['platform', 'lead_platform'], ['organization', 'company_name'], ['lead_id', 'external_lead_id'], ['city', 'location'],
].map(([source, target], i) => ({ id: `m${i + 1}`, source, target, value: '' }));

export function buildPayload(mapping, lead, org) {
  const out = {};
  for (const m of mapping) {
    if (!m.target.trim()) continue;
    if (m.source === 'custom') { out[m.target.trim()] = m.value; continue; }
    const field = SOURCE_FIELDS.find(f => f[0] === m.source);
    out[m.target.trim()] = lead && field ? field[2](lead, org) : '';
  }
  return out;
}

const dots = '••••••••';
export const maskSecret = last4 => (last4 ? `${dots}${last4}` : dots);

/** Request headers with every secret masked, as stored in delivery logs. */
export function maskedHeaders(webhook) {
  const h = { 'Content-Type': 'application/json', 'User-Agent': 'UpgrateFlow-Webhooks/1.0 (simulated)' };
  if (webhook.authType === 'bearer') h.Authorization = `Bearer ${maskSecret(webhook.auth?.last4)}`;
  if (webhook.authType === 'api_key') h[webhook.auth?.headerName || 'X-API-Key'] = maskSecret(webhook.auth?.last4);
  if (webhook.authType === 'basic') h.Authorization = `Basic ${webhook.auth?.username || 'user'}:${dots}`;
  for (const x of webhook.headers || []) if (x.key.trim()) h[x.key.trim()] = /token|secret|key|auth/i.test(x.key) ? dots : x.value;
  return h;
}

export const OUTCOMES = [
  ['auto', 'Follow endpoint rules'],
  ['success', 'Successful connection'],
  ['auth', 'Authentication failure'],
  ['invalid', 'Invalid endpoint'],
  ['timeout', 'Timeout'],
];

/**
 * Decides what the simulated endpoint answers. Rules for "auto":
 * the address contains "invalid" or "404" -> 404, "unauthorized" or "401" -> 401,
 * "fail" or "error" -> 500, "timeout" or "slow" -> timeout; missing credentials -> 401.
 */
export function simulateResponse(webhook, outcome = 'auto') {
  let kind = outcome;
  if (kind === 'auto') {
    const url = webhook.url.toLowerCase();
    if (/invalid|404|not-?found/.test(url)) kind = 'invalid';
    else if (/unauthori[sz]ed|401|denied/.test(url)) kind = 'auth';
    else if (/timeout|slow/.test(url)) kind = 'timeout';
    else if (/fail|error|500/.test(url)) kind = 'server';
    else if (webhook.authType !== 'none' && !webhook.auth?.set) kind = 'auth';
    else kind = 'success';
  }
  const ms = Math.round(kind === 'timeout' ? (webhook.timeout || 10) * 1000 : 90 + Math.random() * 420);
  switch (kind) {
    case 'success': return { ok: true, httpStatus: 200, ms, body: { status: 'accepted', id: `crm_${Math.random().toString(36).slice(2, 10)}` }, error: null };
    case 'auth': return { ok: false, httpStatus: 401, ms, body: { error: 'unauthorized', message: 'Invalid or missing credentials' }, error: 'Authentication failed. The endpoint rejected the credentials.' };
    case 'invalid': return { ok: false, httpStatus: 404, ms, body: { error: 'not_found', message: 'No route matches this URL' }, error: 'Invalid endpoint. The URL was not found on the destination server.' };
    case 'timeout': return { ok: false, httpStatus: 504, ms, body: null, error: `No response within ${webhook.timeout || 10} seconds.` };
    default: return { ok: false, httpStatus: 500, ms, body: { error: 'internal_error' }, error: 'The destination returned a server error.' };
  }
}

export const WEBHOOK_STATUS = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
};

/** A delivery log record. result null means the delivery is still pending. */
export function deliveryRecord({ id, webhook, lead, org, result, at, trigger = 'auto' }) {
  const attempt = result ? [{ attempt: 1, at, httpStatus: result.httpStatus, ok: result.ok, ms: result.ms, error: result.error }] : [];
  return {
    id,
    webhookId: webhook.id,
    webhookName: webhook.name,
    orgId: webhook.orgId,
    leadId: lead.id,
    leadName: lead.name,
    url: webhook.url,
    method: webhook.method,
    trigger,
    status: result ? (result.ok ? 'delivered' : 'failed') : 'pending',
    httpStatus: result?.httpStatus ?? null,
    ms: result?.ms ?? null,
    attempts: attempt.length,
    at,
    request: { headers: maskedHeaders(webhook), payload: buildPayload(webhook.mapping, lead, org) },
    response: result ? result.body : null,
    error: result?.error ?? null,
    history: attempt,
  };
}
