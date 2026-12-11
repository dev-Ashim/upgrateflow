// Automation rules engine. Pure functions only: no React, no timers, no state.
// The scheduler (services/scheduler.js) decides when to run; AppContext applies the results to state.
import { PLATFORMS, LEAD_STATUS } from '../config/brand';

export const TRIGGERS = {
  lead_created: { label: 'When a new lead is created', short: 'New lead created' },
  lead_from_source: { label: 'When a lead is received from a source', short: 'Lead received from source' },
  status_changed: { label: 'When lead status changes', short: 'Lead status changed' },
  matches_conditions: { label: 'When a lead matches specified conditions', short: 'Lead matches conditions' },
};

/** Lead sources a rule can listen to. Platform keys plus manual entry. */
export const RULE_SOURCES = [
  ['facebook', 'Facebook Leads'],
  ['googleAds', 'Google Ads'],
  ['instagram', 'Instagram Leads'],
  ['website', 'Website Forms'],
  ['manual', 'Manual Leads'],
  ['linkedin', 'LinkedIn Lead Gen'],
  ['whatsapp', 'WhatsApp Business'],
];
export const sourceLabel = k => RULE_SOURCES.find(s => s[0] === k)?.[1] ?? PLATFORMS[k]?.name ?? k;

/** Which source a lead came from, in RULE_SOURCES terms. */
export const leadSource = lead => (lead.manual ? 'manual' : lead.platform);

export const CONDITION_FIELDS = [
  ['source', 'Lead source', l => leadSource(l)],
  ['status', 'Lead status', l => l.status],
  ['campaign', 'Campaign', l => l.campaign],
  ['form', 'Lead form', l => l.formName],
  ['account', 'Account', l => l.accountName],
  ['phone', 'Phone number', l => l.phone],
  ['email', 'Email', l => l.email],
  ['name', 'Customer name', l => l.name],
  ['interest', 'Interested in', l => l.interest],
];

export const OPERATORS = {
  equals: 'Equals',
  not_equals: 'Does not equal',
  contains: 'Contains',
  not_contains: 'Does not contain',
  empty: 'Is empty',
  not_empty: 'Is not empty',
};
export const NO_VALUE = new Set(['empty', 'not_empty']);

/** Fixed choices for fields that have them; others take free text. */
export function valueChoices(field) {
  if (field === 'status') return Object.entries(LEAD_STATUS).map(([k, s]) => [k, s.label]);
  if (field === 'source') return RULE_SOURCES;
  return null;
}

export function conditionText(c) {
  const field = CONDITION_FIELDS.find(f => f[0] === c.field)?.[1] ?? c.field;
  if (NO_VALUE.has(c.op)) return `${field} ${OPERATORS[c.op].toLowerCase()}`;
  const choice = valueChoices(c.field)?.find(v => v[0] === c.value)?.[1];
  return `${field} ${OPERATORS[c.op].toLowerCase()} ${choice ?? `“${c.value}”`}`;
}

export function evaluateCondition(c, lead) {
  const get = CONDITION_FIELDS.find(f => f[0] === c.field)?.[2];
  const raw = get ? get(lead) : lead[c.field];
  const v = String(raw ?? '').trim().toLowerCase();
  const want = String(c.value ?? '').trim().toLowerCase();
  switch (c.op) {
    case 'equals': return v === want;
    case 'not_equals': return v !== want;
    case 'contains': return v.includes(want);
    case 'not_contains': return !v.includes(want);
    case 'empty': return !v;
    case 'not_empty': return Boolean(v);
    default: return false;
  }
}

export function conditionsPass(rule, lead) {
  if (!rule.conditions?.length) return true;
  const results = rule.conditions.map(c => evaluateCondition(c, lead));
  return rule.logic === 'or' ? results.some(Boolean) : results.every(Boolean);
}

/**
 * Does this rule fire for this lead and event?
 * event: 'created' (new lead arrived) or 'status' (status changed).
 */
export function ruleMatches(rule, lead, event) {
  if (rule.status !== 'active' || rule.orgId !== lead.orgId) return false;
  if (event === 'status' && rule.trigger !== 'status_changed') return false;
  if (event === 'created' && rule.trigger === 'status_changed') return false;
  const src = leadSource(lead);
  // Website forms: leads from any platform's lead form landing page count as website leads in the demo.
  const sources = rule.sources || [];
  if (sources.length && !sources.includes(src) && !(sources.includes('website') && !lead.manual && /website|landing/i.test(`${lead.formName} ${lead.campaign}`))) return false;
  return conditionsPass(rule, lead);
}

export const DELAY_PRESETS = [
  ['0', 'Immediately'],
  ['5', 'After 5 minutes'],
  ['15', 'After 15 minutes'],
  ['30', 'After 30 minutes'],
  ['60', 'After 1 hour'],
  ['custom', 'Custom delay'],
];
const UNIT_MIN = { minutes: 1, hours: 60, days: 1440 };

export function delayMinutes(delay) {
  if (!delay) return 0;
  if (delay.preset !== 'custom') return Number(delay.preset) || 0;
  return Math.max(0, Number(delay.value) || 0) * (UNIT_MIN[delay.unit] || 1);
}

export function delayText(delay) {
  const m = delayMinutes(delay);
  if (!m) return 'Immediately';
  if (delay.preset === 'custom') return `${delay.value} ${Number(delay.value) === 1 ? delay.unit.replace(/s$/, '') : delay.unit}`;
  return m === 60 ? '1 hour' : `${m} minutes`;
}

export const EXEC_STATUS = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  processing: { label: 'Processing', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Failed', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export const RULE_STATUS = {
  active: { label: 'Active', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  draft: { label: 'Draft', tone: 'neutral' },
};

export const DEST_TYPES = { api: 'API integration', webhook: 'Webhook integration', pod: 'Pod' };

/**
 * Builds the execution records for leads that match active rules.
 * Returns plain records with status 'scheduled'; nothing is run here.
 */
export function planExecutions({ rules, leads, event, now, destName, makeId }) {
  const out = [];
  for (const lead of leads) {
    for (const rule of rules) {
      if (!ruleMatches(rule, lead, event)) continue;
      const at = new Date(now + delayMinutes(rule.delay) * 60000).toISOString();
      out.push({
        id: makeId(), orgId: lead.orgId, ruleId: rule.id, ruleName: rule.name,
        leadId: lead.id, leadName: lead.name, source: leadSource(lead),
        createdAt: new Date(now).toISOString(), scheduledAt: at, executedAt: null,
        destination: { ...rule.destination, name: destName(rule.destination) },
        status: 'scheduled', attempts: 0, transferId: null, error: null,
      });
    }
  }
  return out;
}

/** Executions whose scheduled time has come. all: ignore the time (the "run all now" action). */
export const dueExecutions = (executions, now, all = false) =>
  executions.filter(e => e.status === 'scheduled' && (all || Date.parse(e.scheduledAt) <= now));
