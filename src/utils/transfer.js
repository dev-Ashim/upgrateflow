/** Can this integration receive this lead? accountIds is null when every account is included. */
export const covers = (integration, lead) =>
  (integration.orgId === 'all' || integration.orgId === lead.orgId) &&
  (!integration.accountIds || integration.accountIds.includes(lead.accountId));

/** accountId -> { pending, transferred } */
export function transferStats(leads) {
  const out = {};
  for (const l of leads) {
    const s = (out[l.accountId] ??= { pending: 0, transferred: 0 });
    s[l.transfer ? 'transferred' : 'pending'] += 1;
  }
  return out;
}
