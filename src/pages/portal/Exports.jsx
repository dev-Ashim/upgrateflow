import { useMemo, useState } from 'react';
import { Mail } from 'lucide-react';
import ExportEmailDrawer from '../../components/transfers/ExportEmailDrawer';
import { PLATFORMS } from '../../config/brand';
import { LEAD_FIELDS } from '../../data/mockIntegrations';
import { useApp } from '../../context/useApp';
import { filterLeads } from '../../utils/metrics';
import { leadValue } from '../../utils/csv';
import { DATE_RANGES } from '../../utils/dates';
import { plural } from '../../utils/format';
import ExportHistory from '../../components/ExportHistory';
import { Paged } from '../../components/table/DataTable';
import { statusOptions } from '../../components/leads/LeadDrawer';
import { Empty, Field, PageHead, Panel, Select, platformOptions } from '../../components/ui';

export default function Exports() {
  const { scope, scoped, orgName } = useApp();
  const [sending, setSending] = useState(false);
  const [f, setF] = useState({ platform: 'all', orgId: 'all', accountId: 'all', range: 'last30', status: 'all', from: '', to: '' });
  const [fields, setFields] = useState(LEAD_FIELDS.map(x => x.key));
  const set = part => setF(x => ({ ...x, ...part }));
  // The organization switcher in the top bar wins when one organization is chosen there.
  const orgId = scope;
  const filters = useMemo(() => ({ ...f, orgId }), [f, orgId]);
  const list = useMemo(() => filterLeads(scoped.leads, filters), [scoped.leads, filters]);
  const accounts = scoped.accounts.filter(a => (f.platform === 'all' || a.platform === f.platform));
  const name = [orgName(orgId), f.platform !== 'all' && PLATFORMS[f.platform].name, DATE_RANGES.find(r => r.key === f.range).label.toLowerCase()].filter(Boolean).join(', ');
  const cols = LEAD_FIELDS.filter(x => fields.includes(x.key));
  return (
    <>
      <PageHead title="Exports" text="Generate a CSV of your leads and send it by email. Files are never downloaded automatically: download them from Export history when you need them." />
      <div className="grid g-main">
        <Panel title="New export">
          <div className="cols-2">
            <Field label="Platform"><Select label="Platform" value={f.platform} onChange={platform => set({ platform, accountId: 'all' })} options={platformOptions()} /></Field>
            <Field label="Organization"><input className="inp" disabled value={orgName(scope)} /></Field>
            <Field label="Account"><Select label="Account" value={f.accountId} onChange={accountId => set({ accountId })} options={[['all', 'All accounts'], ...accounts.map(a => [a.id, a.name])]} /></Field>
            <Field label="Status"><Select label="Status" value={f.status} onChange={status => set({ status })} options={[['all', 'All statuses'], ...statusOptions]} /></Field>
            <Field label="Date range"><Select label="Date range" value={f.range} onChange={range => set({ range })} options={DATE_RANGES.map(r => [r.key, r.label])} /></Field>
          </div>
          {f.range === 'custom' ? <div className="cols-2"><Field label="From"><input className="inp" type="date" value={f.from} max={f.to} onChange={e => set({ from: e.target.value })} /></Field><Field label="To"><input className="inp" type="date" value={f.to} min={f.from} onChange={e => set({ to: e.target.value })} /></Field></div> : null}
          <button className="btn btn-primary" disabled={!list.length || !fields.length} onClick={() => setSending(true)}><Mail size={15} />Generate & email {plural(list.length, 'lead')}</button>
          <p className="muted small" style={{ marginTop: 10 }}>To export hand-picked leads, tick them in All leads.</p>
        </Panel>
        <Panel title="Fields" text={`${fields.length} of ${LEAD_FIELDS.length} selected`} action={<button className="link" onClick={() => setFields(fields.length === LEAD_FIELDS.length ? [] : LEAD_FIELDS.map(x => x.key))}>{fields.length === LEAD_FIELDS.length ? 'Clear all' : 'Select all'}</button>}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 12px' }}>{LEAD_FIELDS.map(x => <label key={x.key} className="chk small"><input type="checkbox" checked={fields.includes(x.key)} onChange={() => setFields(fields.includes(x.key) ? fields.filter(k => k !== x.key) : [...fields, x.key])} />{x.label}</label>)}</div>
        </Panel>
      </div>
      <div style={{ marginBottom: 16 }}><Panel title="Preview" text="Every row that will be exported" flush>{list.length && cols.length ? <Paged rows={list} noun="leads">{page => <div className="tbl-wrap"><table className="tbl"><thead><tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead><tbody>{page.map(l => <tr key={l.id}>{cols.map(c => <td key={c.key}>{leadValue(l, c.key, orgName)}</td>)}</tr>)}</tbody></table></div>}</Paged> : <Empty title="Nothing to export" text={cols.length ? 'No leads match these choices.' : 'Select at least one field.'} />}</Panel></div>
      <ExportHistory />
      {sending ? <ExportEmailDrawer leads={list} initialFields={fields} name={name} onClose={() => setSending(false)} /> : null}
    </>
  );
}
