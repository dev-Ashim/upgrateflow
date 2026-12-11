import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, X } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { DATE_RANGES, fmtDateTime, rangeBounds, relTime } from '../../utils/dates';
import { downloadText } from '../../utils/csv';
import { dayKey } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { BaseDrawer } from '../drawers';
import Avatar from '../common/Avatar';
import { Empty, KV, Pill, SearchBox, Segment, Select, SortTh, sortRows } from '../ui';
import { Pagination, usePagination } from '../table/DataTable';
import { Paged } from '../table/DataTable';

export const MODULES = ['Auth', 'Organizations', 'Users', 'Roles', 'Billing', 'Webhooks', 'Exports', 'Accounts', 'Integrations', 'API Integrations', 'Lead Transfers', 'Automation', 'Leads', 'Settings'];
export const ACT_STATUS = { success: { label: 'Success', tone: 'success' }, failed: { label: 'Failed', tone: 'error' }, warning: { label: 'Warning', tone: 'warning' } };
const EXPORT_STATUS = { completed: { label: 'Completed', tone: 'success' }, failed: { label: 'Failed', tone: 'error' } };

const label = k => k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
const show = v => (typeof v === 'object' && v ? Object.entries(v).map(([k, x]) => `${label(k)}: ${x}`).join(', ') : String(v));

function ActivityDrawer({ entry, onClose }) {
  const { orgName } = useApp();
  return (
    <BaseDrawer size="lg" title={entry.action} description={`${entry.module} · ${fmtDateTime(entry.at)}`} onClose={onClose}>
      <div className="sec">
        <div className="row" style={{ marginBottom: 14 }}><Pill map={ACT_STATUS} value={entry.status} /><span className="tag">{entry.module}</span></div>
        <KV rows={[
          ['Activity', entry.action], ['Target', entry.target || '—'], ['User', entry.userName], ['Email', entry.userEmail || '—'],
          ['Organization', entry.orgId ? orgName(entry.orgId) : 'Platform'], ['Timestamp', `${new Date(entry.at).toLocaleString('en-IN')} (${relTime(entry.at)})`],
          ['IP address', <span key="ip" className="mono">{entry.ip}</span>], ['Event ID', <span key="id" className="mono">{entry.id}</span>],
        ]} />
      </div>
      <div className="sec"><h3>Details</h3>
        {entry.details ? <KV rows={Object.entries(entry.details).map(([k, v]) => [label(k), show(v)])} /> : <p className="muted">No extra details were recorded.</p>}
      </div>
      <div className="sec"><h3>Raw event</h3><pre className="code">{JSON.stringify(entry, null, 2)}</pre></div>
      <p className="muted small">IP addresses are mock values from documentation-only ranges.</p>
    </BaseDrawer>
  );
}

function ExportActivity({ global }) {
  const { scoped, db, orgName } = useApp();
  const [q, setQ] = useState('');
  const [org, setOrg] = useState('all');
  const list = (global ? db.exports : scoped.exports).filter(e => (org === 'all' || e.orgId === org) && `${e.fileName} ${e.by} ${e.userEmail} ${e.name}`.toLowerCase().includes(q.trim().toLowerCase()));
  const total = list.reduce((s, e) => s + e.count, 0);
  return (
    <section className="panel">
      <div className="filters">
        <SearchBox value={q} onChange={setQ} placeholder="Search file, user or email" />
        {global ? <Select label="Organization" value={org} onChange={setOrg} options={[['all', 'All organizations'], ...db.organizations.map(o => [o.id, o.name])]} /> : null}
        <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(list.length, 'export')}, {num(total)} records</span>
      </div>
      {!list.length ? <Empty icon={Download} title="No exports yet" text="Every CSV download is recorded here with who exported it and which filters were used." /> : (
        <Paged rows={list} noun="exports" resetKey={[q, org]}>{page => (<div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>User</th><th>Organization</th><th>File</th><th>Format</th><th className="r">Records</th><th>Filters</th><th>Exported</th><th>Status</th></tr></thead>
          <tbody>{page.map(e => (
            <tr key={e.id}>
              <td><span className="stack" style={{ gap: 0 }}><span className="strong">{e.by}</span><span className="muted small">{e.userEmail || '—'}</span></span></td>
              <td>{orgName(e.orgId)}</td>
              <td className="mono" title={e.fileName}>{e.fileName || '—'}</td>
              <td>{e.format || 'CSV'}</td>
              <td className="r">{num(e.count)}</td>
              <td title={describeFilters(e.filters)} style={{ maxWidth: 220 }}>{describeFilters(e.filters)}</td>
              <td>{fmtDateTime(e.at)}</td>
              <td><Pill map={EXPORT_STATUS} value={e.status || 'completed'} /></td>
            </tr>
          ))}</tbody>
        </table></div>)}</Paged>
      )}
    </section>
  );
}

export function describeFilters(f = {}) {
  if (f.ids) return `${f.ids.length} hand-picked leads`;
  const parts = Object.entries(f).filter(([k, v]) => v && v !== 'all' && !['orgId', 'from', 'to'].includes(k)).map(([k, v]) => (k === 'range' ? DATE_RANGES.find(r => r.key === v)?.label ?? v : `${label(k)}: ${v}`));
  if (f.range === 'custom') parts.push(`${f.from || '…'} to ${f.to || '…'}`);
  return parts.join(', ') || 'No filters';
}

/** global: every organization (Super Admin). Otherwise only the active organization's events. */
export default function ActivityLogs({ global = false }) {
  const [params] = useSearchParams();
  const { db, scoped, orgName } = useApp();
  const [tab, setTab] = useState(params.get('tab') || 'all');
  const [f, setF] = useState({ q: '', org: params.get('org') || 'all', user: 'all', module: params.get('module') || 'all', status: 'all', range: 'all', from: '', to: '' });
  const [sort, setSort] = useState({ key: 'at', dir: 'desc' });
  const [open, setOpen] = useState(null);
  const set = part => { setF(x => ({ ...x, ...part })); };
  const source = global ? db.activity : scoped.activity;
  const users = useMemo(() => [...new Map(source.filter(a => a.userId).map(a => [a.userId, a.userName])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [source]);
  const rows = useMemo(() => {
    const [from, to] = rangeBounds(f.range, f.from, f.to);
    const term = f.q.trim().toLowerCase();
    const list = source.filter(a => (f.org === 'all' || a.orgId === f.org || (f.org === 'platform' && !a.orgId)) && (f.user === 'all' || a.userId === f.user) && (f.module === 'all' || a.module === f.module) && (f.status === 'all' || a.status === f.status)
      && Date.parse(a.at) >= from && Date.parse(a.at) < to && (!term || `${a.action} ${a.target} ${a.userName} ${a.userEmail}`.toLowerCase().includes(term)));
    return sortRows(list, sort, (r, k) => (k === 'org' ? orgName(r.orgId) : r[k]));
  }, [source, f, sort, orgName]);
  const pager = usePagination(rows, { resetKey: [f, sort] });
  const shown = pager.pageRows;
  const dirty = f.q || f.range !== 'all' || ['org', 'user', 'module', 'status'].some(k => f[k] !== 'all');
  const download = () => {
    const lines = [['Timestamp', 'Activity', 'Target', 'User', 'Email', 'Organization', 'Module', 'IP', 'Status'], ...rows.map(a => [a.at, a.action, a.target, a.userName, a.userEmail, a.orgId ? orgName(a.orgId) : 'Platform', a.module, a.ip, a.status])];
    downloadText(`activity-log-${dayKey(Date.now())}.csv`, lines.map(l => l.map(c => `"${String(c ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`).join(',')).join('\r\n'));
  };

  return (
    <>
      <div className="row wrap between" style={{ marginBottom: 14 }}>
        <Segment label="Activity view" value={tab} onChange={setTab} options={[['all', `All activity ${num(source.length)}`], ['exports', `Export activity ${num((global ? db.exports : scoped.exports).length)}`]]} />
        {tab === 'all' ? <button className="btn btn-secondary btn-sm" disabled={!rows.length} onClick={download}><Download size={14} />Download log</button> : null}
      </div>
      {tab === 'exports' ? <ExportActivity global={global} /> : (
        <section className="panel">
          <div className="filters">
            <SearchBox value={f.q} onChange={q => set({ q })} placeholder="Search activity, target or user" />
            {global ? <Select label="Organization" value={f.org} onChange={org => set({ org })} options={[['all', 'All organizations'], ['platform', 'Platform only'], ...db.organizations.map(o => [o.id, o.name])]} /> : null}
            <Select label="User" value={f.user} onChange={user => set({ user })} options={[['all', 'All users'], ...users]} />
            <Select label="Module" value={f.module} onChange={module => set({ module })} options={[['all', 'All modules'], ...MODULES.map(m => [m, m])]} />
            <Select label="Status" value={f.status} onChange={status => set({ status })} options={[['all', 'All statuses'], ...Object.entries(ACT_STATUS).map(([k, v]) => [k, v.label])]} />
            <Select label="Date" value={f.range} onChange={range => set({ range })} options={DATE_RANGES.map(r => [r.key, r.label])} />
            {f.range === 'custom' ? <><input className="inp" type="date" aria-label="From date" value={f.from} max={f.to} onChange={e => set({ from: e.target.value })} /><input className="inp" type="date" aria-label="To date" value={f.to} min={f.from} onChange={e => set({ to: e.target.value })} /></> : null}
            {dirty ? <button className="link" onClick={() => set({ q: '', org: 'all', user: 'all', module: 'all', status: 'all', range: 'all', from: '', to: '' })}><X size={14} />Clear</button> : null}
            <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'event')}</span>
          </div>
          {!shown.length ? <Empty title="No activity found" text={dirty ? 'No events match these filters.' : 'Actions such as logins, exports and webhook changes will appear here.'} /> : <>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><SortTh k="action" sort={sort} onSort={setSort}>Activity</SortTh><SortTh k="userName" sort={sort} onSort={setSort}>User</SortTh>{global ? <SortTh k="org" sort={sort} onSort={setSort}>Organization</SortTh> : null}<SortTh k="module" sort={sort} onSort={setSort}>Module</SortTh><SortTh k="at" sort={sort} onSort={setSort}>Timestamp</SortTh><th>IP address</th><SortTh k="status" sort={sort} onSort={setSort}>Status</SortTh><th /></tr></thead>
              <tbody>{shown.map(a => (
                <tr key={a.id} className="click" onClick={() => setOpen(a)}>
                  <td style={{ maxWidth: 280 }}><span className="stack" style={{ gap: 0 }}><span className="strong clip">{a.action}</span><span className="muted small clip" title={a.target}>{a.target}</span></span></td>
                  <td><span className="row">{a.userId ? <Avatar name={a.userName} size={22} round /> : <span className="tag">SYS</span>}<span className="clip">{a.userName}</span></span></td>
                  {global ? <td>{a.orgId ? orgName(a.orgId) : <span className="muted">Platform</span>}</td> : null}
                  <td><span className="tag">{a.module}</span></td>
                  <td title={new Date(a.at).toLocaleString('en-IN')}>{fmtDateTime(a.at)}</td>
                  <td className="mono muted">{a.ip}</td>
                  <td><Pill map={ACT_STATUS} value={a.status} /></td>
                  <td className="r"><button className="ibtn" aria-label={`View ${a.action}`} onClick={e => { e.stopPropagation(); setOpen(a); }}><Eye size={15} /></button></td>
                </tr>
              ))}</tbody>
            </table></div>
            <Pagination p={pager} noun="events" />
          </>}
        </section>
      )}
      {open ? <ActivityDrawer entry={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
