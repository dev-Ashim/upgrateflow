import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Loader2, RotateCw, X } from 'lucide-react';
import { DELIVERY_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { DATE_RANGES, fmtDateTime, rangeBounds, relTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { BaseDrawer } from '../drawers';
import { Empty, KV, Pill, SearchBox, Segment, Select, Sim, SortTh, sortRows } from '../ui';
import { Pagination, usePagination } from '../table/DataTable';

const TRIGGER = { auto: 'Automatic', manual: 'Manual send', retry: 'Manual retry', test: 'Test' };

export function DeliveryDrawer({ id, onClose }) {
  const { db, orgName, retryWebhookDelivery, can, isSuper } = useApp();
  const d = db.webhookLogs.find(l => l.id === id);
  if (!d) return null;
  const busy = d.status === 'pending';
  const mayRetry = (isSuper || can('integrations.edit')) && d.status === 'failed';
  return (
    <BaseDrawer size="lg" title={`Delivery ${d.id}`} description={<span className="row">{d.webhookName}, {orgName(d.orgId)} <Sim>Simulated delivery</Sim></span>} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" onClick={onClose}>Close</button>
        {mayRetry || busy ? <button className="btn btn-primary" disabled={busy} onClick={() => retryWebhookDelivery(d.id)}>{busy ? <Loader2 size={15} className="spin" /> : <RotateCw size={15} />}{busy ? 'Delivering' : 'Retry delivery'}</button> : null}
      </>}>
      <div className="sec">
        <div className="row wrap" style={{ marginBottom: 14 }}><Pill map={DELIVERY_STATUS} value={d.status} />{d.httpStatus ? <span className={`tag mono ${d.httpStatus < 300 ? 't-success' : 't-error'}`}>HTTP {d.httpStatus}</span> : null}<span className="tag">{TRIGGER[d.trigger] || d.trigger}</span>{d.ms ? <span className="tag">{num(d.ms)} ms</span> : null}</div>
        <KV rows={[
          ['Lead', `${d.leadName} (${d.leadId})`], ['Webhook', d.webhookName], ['Organization', orgName(d.orgId)],
          ['Destination URL', <span key="u" className="mono">{d.method} {d.url}</span>], ['Attempts', d.attempts], ['Delivered at', `${new Date(d.at).toLocaleString('en-IN')} (${relTime(d.at)})`],
        ]} />
      </div>
      {d.error ? <div className="banner t-error" role="alert" style={{ marginBottom: 0 }}><span className="grow"><b>Error.</b> {d.error}</span></div> : null}
      <div className="sec" style={d.error ? { borderTop: 0 } : undefined}><h3>Request headers</h3><pre className="code">{Object.entries(d.request.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre><p className="muted small" style={{ marginTop: 6 }}>Credentials are masked and never stored in plain text.</p></div>
      <div className="sec"><h3>Request payload</h3><pre className="code">{JSON.stringify(d.request.payload, null, 2)}</pre></div>
      <div className="sec"><h3>Response</h3><pre className="code">{busy ? 'Waiting for the destination…' : `HTTP ${d.httpStatus ?? '—'}\n\n${d.response ? JSON.stringify(d.response, null, 2) : '(no response body)'}`}</pre></div>
      <div className="sec"><h3>Retry history</h3>
        {!d.history.length ? <p className="muted">No attempts yet.</p> : <div className="timeline-v">{d.history.map(h => (
          <div key={h.attempt} className={`ev ${h.ok ? 'ok' : 'bad'}`}><b>Attempt {h.attempt}</b> · HTTP {h.httpStatus} · {num(h.ms)} ms · <span className="muted">{fmtDateTime(h.at)}</span>{h.error ? <div className="muted small">{h.error}</div> : null}</div>
        ))}</div>}
      </div>
    </BaseDrawer>
  );
}

/** global: all organizations (Super Admin monitoring). webhookId: start filtered to one webhook. */
export default function DeliveryLogs({ global = false }) {
  const [params] = useSearchParams();
  const { db, scoped, orgName, retryWebhookDelivery, can, isSuper } = useApp();
  const source = global ? db.webhookLogs : scoped.webhookLogs;
  const hooks = global ? db.webhooks : scoped.webhooks;
  const [f, setF] = useState({ q: '', status: params.get('status') || 'all', webhook: params.get('webhook') || 'all', org: params.get('org') || 'all', range: 'all', from: '', to: '' });
  const [sort, setSort] = useState({ key: 'at', dir: 'desc' });
  const [open, setOpen] = useState(null);
  const set = part => { setF(x => ({ ...x, ...part })); };
  const mayRetry = isSuper || can('integrations.edit');

  const base = useMemo(() => {
    const [from, to] = rangeBounds(f.range, f.from, f.to);
    const term = f.q.trim().toLowerCase();
    return source.filter(l => (f.webhook === 'all' || l.webhookId === f.webhook) && (f.org === 'all' || l.orgId === f.org) && Date.parse(l.at) >= from && Date.parse(l.at) < to
      && (!term || `${l.id} ${l.leadId} ${l.leadName} ${l.webhookName} ${l.url}`.toLowerCase().includes(term)));
  }, [source, f]);
  const rows = useMemo(() => sortRows(base.filter(l => f.status === 'all' || l.status === f.status), sort, (r, k) => (k === 'org' ? orgName(r.orgId) : r[k])), [base, f.status, sort, orgName]);
  const count = s => base.filter(l => l.status === s).length;
  const pager = usePagination(rows, { resetKey: [f, sort] });
  const shown = pager.pageRows;
  const failed = rows.filter(l => l.status === 'failed');
  const dirty = f.q || f.range !== 'all' || f.webhook !== 'all' || f.org !== 'all';

  return (
    <>
      <div className="row wrap between" style={{ marginBottom: 14 }}>
        <Segment label="Delivery status" value={f.status} onChange={status => set({ status })} options={[['all', `All ${num(base.length)}`], ...Object.entries(DELIVERY_STATUS).map(([k, v]) => [k, `${v.label} ${num(count(k))}`])]} />
        {mayRetry && failed.length ? <button className="btn btn-secondary btn-sm" onClick={() => failed.slice(0, 25).forEach(l => retryWebhookDelivery(l.id))}><RotateCw size={14} />Retry {failed.length > 25 ? '25 of ' : ''}{plural(failed.length, 'failed delivery', 'failed deliveries')}</button> : null}
      </div>
      <section className="panel">
        <div className="filters">
          <SearchBox value={f.q} onChange={q => set({ q })} placeholder="Search delivery ID, lead or endpoint" />
          {global ? <Select label="Organization" value={f.org} onChange={org => set({ org, webhook: 'all' })} options={[['all', 'All organizations'], ...db.organizations.map(o => [o.id, o.name])]} /> : null}
          <Select label="Webhook" value={f.webhook} onChange={webhook => set({ webhook })} options={[['all', 'All webhooks'], ...hooks.filter(w => f.org === 'all' || w.orgId === f.org).map(w => [w.id, w.name])]} />
          <Select label="Date" value={f.range} onChange={range => set({ range })} options={DATE_RANGES.map(r => [r.key, r.label])} />
          {f.range === 'custom' ? <><input className="inp" type="date" aria-label="From date" value={f.from} max={f.to} onChange={e => set({ from: e.target.value })} /><input className="inp" type="date" aria-label="To date" value={f.to} min={f.from} onChange={e => set({ to: e.target.value })} /></> : null}
          {dirty ? <button className="link" onClick={() => set({ q: '', webhook: 'all', org: 'all', range: 'all', from: '', to: '' })}><X size={14} />Clear</button> : null}
          <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'delivery', 'deliveries')}</span>
        </div>
        {!shown.length ? <Empty title="No deliveries found" text={dirty || f.status !== 'all' ? 'No deliveries match these filters.' : 'Deliveries appear when leads are sent to an active webhook.'} /> : <>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>
              <SortTh k="id" sort={sort} onSort={setSort}>Delivery ID</SortTh><SortTh k="leadId" sort={sort} onSort={setSort}>Lead</SortTh><SortTh k="webhookName" sort={sort} onSort={setSort}>Webhook</SortTh>
              {global ? <SortTh k="org" sort={sort} onSort={setSort}>Organization</SortTh> : null}<th>Endpoint</th><SortTh k="httpStatus" sort={sort} onSort={setSort} className="r">HTTP</SortTh>
              <SortTh k="status" sort={sort} onSort={setSort}>Status</SortTh><SortTh k="attempts" sort={sort} onSort={setSort} className="r">Attempts</SortTh><SortTh k="at" sort={sort} onSort={setSort}>Timestamp</SortTh><th />
            </tr></thead>
            <tbody>{shown.map(l => (
              <tr key={l.id} className="click" onClick={() => setOpen(l.id)}>
                <td className="mono">{l.id}</td>
                <td><span className="stack" style={{ gap: 0 }}><span className="strong clip">{l.leadName}</span><span className="muted small mono clip">{l.leadId}</span></span></td>
                <td>{l.webhookName}</td>
                {global ? <td>{orgName(l.orgId)}</td> : null}
                <td className="mono muted" title={l.url} style={{ maxWidth: 200 }}>{l.url.replace(/^https:\/\//, '')}</td>
                <td className="r mono">{l.httpStatus ?? '—'}</td>
                <td><span className="row">{l.status === 'pending' ? <Loader2 size={13} className="spin muted" /> : null}<Pill map={DELIVERY_STATUS} value={l.status} /></span></td>
                <td className="r">{l.attempts}</td>
                <td title={new Date(l.at).toLocaleString('en-IN')}>{fmtDateTime(l.at)}</td>
                <td className="r" onClick={e => e.stopPropagation()} style={{ overflow: 'visible' }}>
                  <span className="row" style={{ justifyContent: 'flex-end', gap: 2 }}>
                    {mayRetry && l.status === 'failed' ? <button className="btn btn-secondary btn-sm" onClick={() => retryWebhookDelivery(l.id)}><RotateCw size={13} />Retry</button> : null}
                    <button className="ibtn" aria-label={`View delivery ${l.id}`} onClick={() => setOpen(l.id)}><Eye size={15} /></button>
                  </span>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pagination p={pager} noun="deliveries" />
        </>}
      </section>
      {open ? <DeliveryDrawer id={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
