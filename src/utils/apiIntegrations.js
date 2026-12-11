// API integrations: send leads to third-party software (CRM, ERP, custom tools).
// Separate from webhooks: these are request templates the user sends to on demand or through automation rules.
// No network request is ever made. Responses are simulated from the endpoint address.
import { PLATFORMS, LEAD_STATUS } from '../config/brand';

export const API_AUTH = {
  none: 'No authentication',
  bearer: 'Bearer token',
  basic: 'Basic authentication',
  api_key: 'API key',
  custom: 'Custom authentication',
};

export const API_CATEGORIES = {
  crm: 'External CRM',
  real_estate_crm: 'Real estate CRM',
  erp: 'ERP',
  lead_mgmt: 'Custom lead management',
  other: 'Other third-party API',
};

export const HTTP_METHODS = ['POST', 'PUT', 'PATCH'];

export const API_STATUS = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
};

/** Placeholders a JSON body template can use: {{key}} */
export const TEMPLATE_FIELDS = [
  ['full_name', 'Full name', l => l.name],
  ['phone', 'Phone', l => l.phone.replace(/\s/g, '')],
  ['email', 'Email', l => l.email],
  ['platform', 'Platform', l => PLATFORMS[l.platform]?.name ?? l.platform],
  ['campaign', 'Campaign', l => l.campaign],
  ['form', 'Lead form', l => l.formName],
  ['account', 'Ad account', l => l.accountName],
  ['interest', 'Interested in', l => l.interest],
  ['call_time', 'Preferred call time', l => l.callTime],
  ['requirements', 'Requirements', l => l.requirements],
  ['status', 'Lead status', l => LEAD_STATUS[l.status]?.label ?? l.status],
  ['lead_id', 'Lead ID', l => l.id],
  ['organization', 'Organization', (l, org) => org?.name ?? ''],
  ['city', 'City', (l, org) => org?.city ?? ''],
  ['created_at', 'Received at', l => l.date],
];

export const DEFAULT_BODY = `{
  "name": "{{full_name}}",
  "phone": "{{phone}}",
  "email": "{{email}}",
  "source": "{{platform}}",
  "campaign": "{{campaign}}",
  "external_id": "{{lead_id}}"
}`;

export const DEFAULT_HEADERS = () => [
  { id: 'h1', key: 'Content-Type', value: 'application/json', enabled: true },
  { id: 'h2', key: 'Accept', value: 'application/json', enabled: true },
];

/** null if the text is valid JSON (placeholders included), otherwise the parser's message. */
export function jsonError(text) {
  try {
    JSON.parse(text);
    return null;
  } catch (e) {
    return e.message.replace(/^JSON\.parse: /, '');
  }
}

/** Placeholders used in the body that UpgrateFlow does not know. */
export function unknownPlaceholders(text) {
  const known = new Set(TEMPLATE_FIELDS.map(f => f[0]));
  return [...new Set([...text.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map(m => m[1]))].filter(k => !known.has(k));
}

/** Replaces {{placeholders}} inside string values with the lead's data and returns the parsed object. */
export function renderBody(template, lead, org) {
  const values = Object.fromEntries(TEMPLATE_FIELDS.map(([k, , get]) => [k, lead ? String(get(lead, org) ?? '') : '']));
  const walk = v => {
    if (typeof v === 'string') return v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => values[k] ?? '');
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  try {
    return walk(JSON.parse(template));
  } catch {
    return {};
  }
}

/** Which UpgrateFlow fields the body sends, for a "field mapping summary". [[destinationKey, label]] */
export function mappingSummary(template) {
  try {
    const out = [];
    const walk = (v, path) => {
      if (typeof v === 'string') {
        const hits = [...v.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map(m => TEMPLATE_FIELDS.find(f => f[0] === m[1])?.[1] ?? m[1]);
        out.push([path, hits.length ? hits.join(' + ') : `Fixed value “${v}”`]);
      } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, path ? `${path}.${k}` : k));
    };
    walk(JSON.parse(template), '');
    return out;
  } catch {
    return [];
  }
}

const dots = '••••••••';
export const mask = last4 => (last4 ? `${dots}${last4}` : dots);

/** Request headers as shown in previews and logs. Secrets are always masked. */
export function requestHeaders(api) {
  const h = {};
  for (const x of api.headers || []) if (x.enabled !== false && x.key.trim()) h[x.key.trim()] = /token|secret|key|auth|password/i.test(x.key) ? dots : x.value;
  const a = api.auth || {};
  if (api.authType === 'bearer') h.Authorization = `Bearer ${mask(a.last4)}`;
  if (api.authType === 'basic') h.Authorization = `Basic ${a.username || 'user'}:${dots}`;
  if (api.authType === 'api_key' && a.placement !== 'query') h[a.headerName || 'X-API-Key'] = mask(a.last4);
  if (api.authType === 'custom') h[a.headerName || 'X-Custom-Auth'] = mask(a.last4);
  return h;
}

/** The endpoint address, with the API key appended when it travels in the query string. */
export function requestUrl(api) {
  if (api.authType !== 'api_key' || api.auth?.placement !== 'query') return api.url;
  const sep = api.url.includes('?') ? '&' : '?';
  return `${api.url}${sep}${encodeURIComponent(api.auth?.headerName || 'api_key')}=${mask(api.auth?.last4)}`;
}

export const describeApiRequest = (api, payload) =>
  `${api.method} ${requestUrl(api) || 'https://…'}\n${Object.entries(requestHeaders(api)).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${JSON.stringify(payload, null, 2)}`;

/**
 * Simulated answer from the destination. Rules (like webhooks):
 * address contains "invalid"/"404" -> 404, "unauthorized"/"401" -> 401, "timeout"/"slow" -> 504,
 * "fail"/"error"/"500" -> 500, "partial" -> every third lead rejected with 422, missing credentials -> 401.
 * leadIndex lets "partial" endpoints reject some leads deterministically.
 */
export function simulateApi(api, leadIndex = 0, forced = 'auto') {
  let kind = forced;
  if (kind === 'auto') {
    const url = (api.url || '').toLowerCase();
    if (/invalid|404|not-?found/.test(url)) kind = 'invalid';
    else if (/unauthori[sz]ed|401|denied/.test(url)) kind = 'auth';
    else if (/timeout|slow/.test(url)) kind = 'timeout';
    else if (/fail|error|500/.test(url)) kind = 'server';
    else if (/partial/.test(url) && leadIndex % 3 === 2) kind = 'reject';
    else if (api.authType !== 'none' && !api.auth?.set) kind = 'auth';
    else kind = 'success';
  }
  const ms = Math.round(kind === 'timeout' ? (api.timeout || 15) * 1000 : 110 + ((leadIndex * 97) % 380));
  switch (kind) {
    case 'success': return { ok: true, httpStatus: api.method === 'POST' ? 201 : 200, ms, body: { status: 'created', id: `ext_${Math.random().toString(36).slice(2, 10)}` }, error: null };
    case 'reject': return { ok: false, httpStatus: 422, ms, body: { error: 'validation_failed', message: 'Duplicate phone number in destination' }, error: 'Rejected by the destination: duplicate phone number.' };
    case 'auth': return { ok: false, httpStatus: 401, ms, body: { error: 'unauthorized' }, error: 'Authentication failed. Check the credentials.' };
    case 'invalid': return { ok: false, httpStatus: 404, ms, body: { error: 'not_found' }, error: 'Endpoint not found.' };
    case 'timeout': return { ok: false, httpStatus: 504, ms, body: null, error: `No response within ${api.timeout || 15} seconds.` };
    default: return { ok: false, httpStatus: 500, ms, body: { error: 'internal_error' }, error: 'The destination returned a server error.' };
  }
}

/** Saved credential summary. The secret itself is never stored, only its last four characters. */
export function authSummary(api) {
  const a = api.auth || {};
  switch (api.authType) {
    case 'bearer': return `Bearer ${mask(a.last4)}`;
    case 'basic': return `${a.username || 'user'} / ${dots}`;
    case 'api_key': return `${a.headerName || 'X-API-Key'} in ${a.placement === 'query' ? 'query string' : 'header'}: ${mask(a.last4)}`;
    case 'custom': return `${a.headerName || 'X-Custom-Auth'}: ${mask(a.last4)}`;
    default: return 'None';
  }
}

export const blankApi = orgId => ({
  orgId, name: '', description: '', category: 'crm', url: '', method: 'POST', authType: 'bearer',
  auth: { set: false, username: '', headerName: 'X-API-Key', placement: 'header' },
  headers: DEFAULT_HEADERS(), body: DEFAULT_BODY, timeout: 15, retries: 2, status: 'active', notes: '',
});
