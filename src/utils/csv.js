import { LEAD_STATUS, PLATFORMS } from '../config/brand';
import { LEAD_FIELDS } from '../data/mockIntegrations';
import { dayKey, fmtTime } from './dates';

export function leadValue(lead, field, orgName) {
  switch (field) {
    case 'platform': return PLATFORMS[lead.platform].name;
    case 'account': return lead.accountName;
    case 'organization': return orgName(lead.orgId);
    case 'form': return lead.formName;
    case 'date': return `${dayKey(lead.date)} ${fmtTime(lead.date)}`;
    case 'status': return LEAD_STATUS[lead.status].label;
    default: return lead[field] ?? '';
  }
}

// Stops a spreadsheet from running lead text as a formula. Phone numbers and plain @handles are left as they are.
function cell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text) && !/^(\+[\d ]+|@[\w.]+)$/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function leadsToCsv(leads, fields, orgName) {
  const chosen = fields?.length ? fields : LEAD_FIELDS.map(f => f.key);
  const header = chosen.map(k => LEAD_FIELDS.find(f => f.key === k).label);
  const rows = leads.map(l => chosen.map(k => cell(leadValue(l, k, orgName))).join(','));
  return [header.join(','), ...rows].join('\r\n');
}

export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([`﻿${text}`], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
