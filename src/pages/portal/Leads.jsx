import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Columns3, Download, MoreHorizontal, Send, X } from 'lucide-react';
import { LEAD_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { filterLeads } from '../../utils/metrics';
import { DATE_RANGES, fmtDateTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import TransferDialog from '../../components/leads/TransferDialog';
import TransferPill from '../../components/leads/TransferPill';
import LeadDrawer, { StatusSelect, statusOptions } from '../../components/leads/LeadDrawer';
import { Empty, Menu, PageHead, PlatformLogo, PlatformName, SearchBox, Segment, Select, orgOptions, platformOptions } from '../../components/ui';

const PAGE = 25;
const COLUMNS = [
  ['transfer', 'Transfer'],
  ['phone', 'Phone number'], ['email', 'Email'], ['platform', 'Platform'], ['account', 'Account'], ['org', 'Organization'],
  ['campaign', 'Campaign'], ['form', 'Lead form'], ['date', 'Date'], ['call', 'Preferred call time'],
];

export default function Leads() {
  const [params] = useSearchParams();
  const { scope } = useApp();
  return <LeadsPage key={`${params} ${scope}`} params={params} />;
}

function LeadsPage({ params }) {
  const { db, scope, scoped, allLeads, orgName, updateLeads, exportLeads, markTransferred, toast } = useApp();
  const [f, setF] = useState({ q: params.get('q') || '', platform: params.get('platform') || 'all', orgId: params.get('org') || 'all', accountId: params.get('account') || 'all', formId: params.get('form') || '', range: params.get('range') || 'all', status: params.get('status') || 'all', from: '', to: '', transfer: params.get('transfer') || 'all' });
  const [moving, setMoving] = useState(null);
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState(() => new Set());
  const [open, setOpen] = useState(params.get('lead') ? { id: params.get('lead') } : null);
  const [hidden, setHidden] = useState(() => new Set());

  const set = part => { setF(x => ({ ...x, ...part })); setPage(0); setPicked(new Set()); };
  // Filtered first without the Pending/Transferred tab, so each tab can show its own count.
  const matched = useMemo(() => filterLeads(scoped.leads, { ...f, transfer: 'all' }), [scoped.leads, f]);
  const list = useMemo(() => filterLeads(matched, { transfer: f.transfer }), [matched, f.transfer]);
  const pending = useMemo(() => matched.filter(l => !l.transfer), [matched]);
  const chosenLeads = list.filter(l => picked.has(l.id));
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const current = Math.min(page, pages - 1);
  const rows = list.slice(current * PAGE, current * PAGE + PAGE);
  const ids = chosenLeads.map(l => l.id);
  const lead = open && allLeads.find(l => l.id === open.id);
  const dirty = f.q || f.formId || ['platform', 'orgId', 'accountId', 'range', 'status'].some(k => f[k] !== 'all');
  const clear = () => set({ q: '', platform: 'all', orgId: 'all', accountId: 'all', formId: '', range: 'all', status: 'all', from: '', to: '' });
  const show = k => !hidden.has(k);
  const accounts = scoped.accounts.filter(a => (f.platform === 'all' || a.platform === f.platform) && (f.orgId === 'all' || a.orgId === f.orgId));
  const formName = f.formId && db.accounts.flatMap(a => a.sources.flatMap(s => s.forms)).find(x => x.id === f.formId)?.name;

  const flip = id => setPicked(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const allOn = rows.length > 0 && rows.every(l => picked.has(l.id));
  const flipPage = () => setPicked(s => { const n = new Set(s); rows.forEach(l => (allOn ? n.delete(l.id) : n.add(l.id))); return n; });
  const rowMenu = l => (
    <Menu floating width={180} trigger={p => <button className="ibtn" aria-label={`Actions for ${l.name}`} {...p}><MoreHorizontal size={17} /></button>}>{close => <>
      <button className="pop-item" onClick={() => { close(); setOpen({ id: l.id }); }}>View details</button>
      <button className="pop-item" onClick={() => { close(); setOpen({ id: l.id, edit: true }); }}>Edit lead</button>
      <button className="pop-item" onClick={() => { close(); setOpen({ id: l.id }); }}>Add note or follow-up</button>
      <button className="pop-item" onClick={() => { close(); setMoving([l]); }}>Transfer lead</button>
    </>}</Menu>
  );
  return (
    <>
      <PageHead title="All leads" text="Transfer pending leads to your own software by API, or download them as a CSV.">
        <button className="btn btn-secondary" disabled={!list.length} onClick={() => exportLeads({ name: f.transfer === 'pending' ? 'Pending leads' : f.transfer === 'transferred' ? 'Transferred leads' : dirty ? 'Filtered leads' : 'All leads', filters: f.transfer === 'pending' ? { ids: list.map(l => l.id) } : { ...f, orgId: f.orgId !== 'all' ? f.orgId : scope } })}><Download size={15} />Download CSV</button>
        <button className="btn btn-primary" disabled={!pending.length} onClick={() => setMoving(pending)}><Send size={15} />Transfer {num(pending.length)} pending</button>
      </PageHead>
      <div style={{ marginBottom: 14 }}><Segment label="Transfer status" value={f.transfer} onChange={transfer => set({ transfer })} options={[['all', `All ${num(matched.length)}`], ['pending', `Pending ${num(pending.length)}`], ['transferred', `Transferred ${num(matched.length - pending.length)}`]]} /></div>
      <section className="panel">
        <div className="filters">
          <SearchBox value={f.q} onChange={q => set({ q })} placeholder="Search name, phone or email" />
          <Select label="Platform" value={f.platform} onChange={platform => set({ platform, accountId: 'all', formId: '' })} options={platformOptions()} />
          {scope === 'all' ? <Select label="Organization" value={f.orgId} onChange={orgId => set({ orgId, accountId: 'all', formId: '' })} options={orgOptions(db.organizations)} /> : null}
          <Select label="Account" value={f.accountId} onChange={accountId => set({ accountId, formId: '' })} options={[['all', 'All accounts'], ...accounts.map(a => [a.id, a.name])]} />
          <Select label="Date" value={f.range} onChange={range => set({ range })} options={DATE_RANGES.map(r => [r.key, r.label])} />
          <Select label="Status" value={f.status} onChange={status => set({ status })} options={[['all', 'All statuses'], ...statusOptions]} />
          {f.range === 'custom' ? <><input className="inp" type="date" aria-label="From date" value={f.from} max={f.to} onChange={e => set({ from: e.target.value })} /><input className="inp" type="date" aria-label="To date" value={f.to} min={f.from} onChange={e => set({ to: e.target.value })} /></> : null}
          {formName ? <span className="pill t-neutral">Form: {formName}</span> : null}
          {dirty ? <button className="link" onClick={clear}><X size={14} />Clear</button> : null}
          <span className="only-d" style={{ marginLeft: 'auto' }}><Menu width={220} trigger={p => <button className="btn btn-secondary btn-sm" {...p}><Columns3 size={15} />Columns</button>}>{() => COLUMNS.map(([k, t]) => <label key={k} className="pop-item chk"><input type="checkbox" checked={show(k)} onChange={() => setHidden(h => { const n = new Set(h); if (!n.delete(k)) n.add(k); return n; })} />{t}</label>)}</Menu></span>
        </div>
        {ids.length ? (
          <div className="bulk"><span>{plural(ids.length, 'lead')} selected</span>
            <select className="inp" aria-label="Change status of selected leads" value="" onChange={e => { updateLeads(ids, { status: e.target.value }); toast(`${plural(ids.length, 'lead')} marked as ${LEAD_STATUS[e.target.value].label.toLowerCase()}.`); setPicked(new Set()); }}><option value="" disabled>Change status</option>{statusOptions.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <button className="btn btn-primary btn-sm" onClick={() => setMoving(chosenLeads)}><Send size={14} />Transfer selected</button>
            <button className="btn btn-secondary btn-sm" onClick={() => exportLeads({ name: 'Selected leads', filters: { ids } })}><Download size={14} />Download CSV</button>
            {chosenLeads.some(l => l.transfer) ? <button className="btn btn-secondary btn-sm" onClick={() => { markTransferred(ids, null); toast(`${plural(ids.length, 'lead')} moved to Pending.`); setPicked(new Set()); }}>Move to pending</button> : null}
            {ids.length < list.length ? <button className="link" onClick={() => setPicked(new Set(list.map(l => l.id)))}>Select all {num(list.length)}</button> : null}
            <button className="link" onClick={() => setPicked(new Set())}>Clear selection</button></div>
        ) : null}
        {!rows.length ? <Empty title="No leads found" text={f.transfer === 'pending' && matched.length ? 'All done. Every lead here has been transferred.' : dirty ? 'No leads match these filters.' : 'Leads appear here once an account for this organization is connected.'}>{dirty ? <button className="btn btn-secondary" onClick={clear}>Clear filters</button> : null}</Empty> : <>
          <div className="tbl-wrap only-d"><table className="tbl">
            <thead><tr><th className="pin" style={{ width: 44 }}><input type="checkbox" aria-label="Select this page" checked={allOn} onChange={flipPage} /></th><th className="pin2">Customer name</th><th>Lead status</th>{COLUMNS.filter(([k]) => show(k)).map(([k, t]) => <th key={k}>{t}</th>)}<th className="pin-r" aria-label="Actions" /></tr></thead>
            <tbody>{rows.map(l => (
              <tr key={l.id} className={`click ${picked.has(l.id) ? 'sel' : ''}`} onClick={() => setOpen({ id: l.id })}>
                <td className="pin" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${l.name}`} checked={picked.has(l.id)} onChange={() => flip(l.id)} /></td>
                <td className="pin2"><button className="strong" style={{ border: 0, background: 'none', padding: 0, color: 'inherit' }}>{l.name}</button></td>
                <td><StatusSelect lead={l} /></td>
                {show('transfer') ? <td><TransferPill lead={l} /></td> : null}{show('phone') ? <td className="num">{l.phone}</td> : null}{show('email') ? <td title={l.email}>{l.email}</td> : null}{show('platform') ? <td><PlatformName platform={l.platform} /></td> : null}{show('account') ? <td title={l.accountName}>{l.accountName}</td> : null}{show('org') ? <td>{orgName(l.orgId)}</td> : null}{show('campaign') ? <td title={l.campaign}>{l.campaign}</td> : null}{show('form') ? <td title={l.formName}>{l.formName}</td> : null}{show('date') ? <td className="num">{fmtDateTime(l.date)}</td> : null}{show('call') ? <td>{l.callTime.split(' (')[0]}</td> : null}
                <td className="pin-r" style={{ overflow: 'visible', padding: '4px 10px' }} onClick={e => e.stopPropagation()}>{rowMenu(l)}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <div className="only-m">{rows.map(l => (
            <div key={l.id} className="lead-item">
              <input type="checkbox" aria-label={`Select ${l.name}`} checked={picked.has(l.id)} onChange={() => flip(l.id)} style={{ marginTop: 3 }} />
              <div className="stack grow"><button className="strong clip" style={{ border: 0, background: 'none', padding: 0, textAlign: 'left', fontSize: 14, color: 'inherit' }} onClick={() => setOpen({ id: l.id })}>{l.name}</button><span className="muted small num">{l.phone}</span><span className="muted small row"><PlatformLogo platform={l.platform} size={14} /><span className="clip">{l.accountName}</span></span><span className="muted small">{fmtDateTime(l.date)}</span></div>
              <div className="stack" style={{ alignItems: 'flex-end', gap: 8 }}><StatusSelect lead={l} /><TransferPill lead={l} /></div>
            </div>
          ))}</div>
          <div className="tbl-foot"><span>Showing {num(current * PAGE + 1)} to {num(current * PAGE + rows.length)} of {num(list.length)}</span><div className="row"><button className="ibtn" aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={17} /></button><span>Page {current + 1} of {num(pages)}</span><button className="ibtn" aria-label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ChevronRight size={17} /></button></div></div>
        </>}
      </section>
      {moving ? <TransferDialog leads={moving} onClose={() => { setMoving(null); setPicked(new Set()); }} /> : null}
      {lead ? <LeadDrawer key={lead.id + (open.edit ? 'e' : '')} lead={lead} startEditing={open.edit} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
