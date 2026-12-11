import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Braces, Columns3, Mail, MoreHorizontal, Plus, Send, Trash2, UsersRound, X } from 'lucide-react';
import { LEAD_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { filterLeads } from '../../utils/metrics';
import { DATE_RANGES, fmtDateTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import TransferDialog from '../../components/leads/TransferDialog';
import TransferPill from '../../components/leads/TransferPill';
import LeadDrawer, { StatusSelect, statusOptions } from '../../components/leads/LeadDrawer';
import { BaseDrawer } from '../../components/drawers';
import { CALL_TIMES } from '../../data/mockLeads';
import { Pagination, usePagination } from '../../components/table/DataTable';
import SendByApiDrawer from '../../components/transfers/SendByApiDrawer';
import TransferByPodsDrawer from '../../components/transfers/TransferByPodsDrawer';
import ExportEmailDrawer from '../../components/transfers/ExportEmailDrawer';
import { Confirm, Empty, Field, Menu, PageHead, PlatformLogo, PlatformName, SearchBox, Segment, Select, platformOptions } from '../../components/ui';

const COLUMNS = [
  ['transfer', 'Transfer'], ['pod', 'Pod'],
  ['phone', 'Phone number'], ['email', 'Email'], ['platform', 'Platform'], ['account', 'Account'], ['org', 'Organization'],
  ['campaign', 'Campaign'], ['form', 'Lead form'], ['date', 'Date'], ['call', 'Preferred call time'],
];

export default function Leads() {
  const [params] = useSearchParams();
  const { scope } = useApp();
  return <LeadsPage key={`${params} ${scope}`} params={params} />;
}

function LeadsPage({ params }) {
  const { db, scoped, orgName, updateLeads, markTransferred, deleteLeads, toast, can } = useApp();
  const [adding, setAdding] = useState(false);
  const [dropping, setDropping] = useState(null);
  const [f, setF] = useState({ q: params.get('q') || '', platform: params.get('platform') || 'all', orgId: params.get('org') || 'all', accountId: params.get('account') || 'all', formId: params.get('form') || '', range: params.get('range') || 'all', status: params.get('status') || 'all', from: '', to: '', transfer: params.get('transfer') || 'all' });
  const [moving, setMoving] = useState(null);
  const [action, setAction] = useState(null); // { kind: 'api' | 'pod' | 'csv', leads }
  const [picked, setPicked] = useState(() => new Set());
  const [open, setOpen] = useState(params.get('lead') ? { id: params.get('lead') } : null);
  const [hidden, setHidden] = useState(() => new Set());

  // Changing a filter or search resets the page (through usePagination's resetKey) and the selection.
  const set = part => { setF(x => ({ ...x, ...part })); setPicked(new Set()); };
  // Filtered first without the Pending/Transferred tab, so each tab can show its own count.
  const matched = useMemo(() => filterLeads(scoped.leads, { ...f, transfer: 'all' }), [scoped.leads, f]);
  const list = useMemo(() => filterLeads(matched, { transfer: f.transfer }), [matched, f.transfer]);
  const pending = useMemo(() => matched.filter(l => !l.transfer), [matched]);
  const chosenLeads = list.filter(l => picked.has(l.id));
  const pager = usePagination(list, { resetKey: f });
  const rows = pager.pageRows;
  const ids = chosenLeads.map(l => l.id);
  // Only leads of the active organization can be opened, even from a pasted link.
  const lead = open && scoped.leads.find(l => l.id === open.id);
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
      {can('leads.edit') ? <button className="pop-item" onClick={() => { close(); setOpen({ id: l.id, edit: true }); }}>Edit lead</button> : null}
      {can('leads.edit') ? <button className="pop-item" onClick={() => { close(); setOpen({ id: l.id }); }}>Add note or follow-up</button> : null}
      {can('leads.transfer') ? <button className="pop-item" onClick={() => { close(); setAction({ kind: 'api', leads: [l] }); }}><Braces size={15} />Send by API</button> : null}
      {can('leads.transfer') ? <button className="pop-item" onClick={() => { close(); setAction({ kind: 'pod', leads: [l] }); }}><UsersRound size={15} />Transfer to a pod</button> : null}
      {can('leads.export') ? <button className="pop-item" onClick={() => { close(); setAction({ kind: 'csv', leads: [l] }); }}><Mail size={15} />Export / send CSV</button> : null}
      {can('leads.transfer') ? <button className="pop-item" onClick={() => { close(); setMoving([l]); }}><Send size={15} />Transfer lead (quick)</button> : null}
      {can('leads.delete') ? <><hr /><button className="pop-item danger" onClick={() => { close(); setDropping([l]); }}><Trash2 size={15} />Delete lead</button></> : null}
    </>}</Menu>
  );
  return (
    <>
      <PageHead title="All leads" text="Select leads, then transfer them to a pod, send them to an API integration, or email them as a CSV.">
        {can('leads.create') ? <button className="btn btn-secondary" disabled={!scoped.accounts.length} onClick={() => setAdding(true)}><Plus size={15} />Add lead</button> : null}
        {can('leads.transfer') ? <button className="btn btn-secondary" disabled={!ids.length} title={ids.length ? undefined : 'Select leads first'} onClick={() => setAction({ kind: 'pod', leads: chosenLeads })}><UsersRound size={15} />Transfer by pods</button> : null}
        {can('leads.transfer') ? <button className="btn btn-secondary" disabled={!ids.length} title={ids.length ? undefined : 'Select leads first'} onClick={() => setAction({ kind: 'api', leads: chosenLeads })}><Braces size={15} />Send by API</button> : null}
        {can('leads.export') ? <button className="btn btn-secondary" disabled={!ids.length} title={ids.length ? undefined : 'Select leads first'} onClick={() => setAction({ kind: 'csv', leads: chosenLeads })}><Mail size={15} />Export / send CSV</button> : null}
        {can('leads.transfer') ? <button className="btn btn-primary" disabled={!pending.length} onClick={() => setMoving(pending)}><Send size={15} />Transfer {num(pending.length)} pending</button> : null}
      </PageHead>
      {!ids.length && (can('leads.transfer') || can('leads.export')) ? <p className="muted small" style={{ margin: '-10px 0 12px' }}>Tick the leads you want, then use Transfer by pods, Send by API or Export / send CSV.</p> : null}
      <div style={{ marginBottom: 14 }}><Segment label="Transfer status" value={f.transfer} onChange={transfer => set({ transfer })} options={[['all', `All ${num(matched.length)}`], ['pending', `Pending ${num(pending.length)}`], ['transferred', `Transferred ${num(matched.length - pending.length)}`]]} /></div>
      <section className="panel">
        <div className="filters">
          <SearchBox value={f.q} onChange={q => set({ q })} placeholder="Search name, phone or email" />
          <Select label="Platform" value={f.platform} onChange={platform => set({ platform, accountId: 'all', formId: '' })} options={platformOptions()} />
          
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
            {can('leads.edit') ? <span style={{ width: 170 }}><Select label="Change status of selected leads" value="" placeholder="Change status" onChange={v => { updateLeads(ids, { status: v }); toast(`${plural(ids.length, 'lead')} marked as ${LEAD_STATUS[v].label.toLowerCase()}.`); setPicked(new Set()); }} options={statusOptions} /></span> : null}
            {can('leads.transfer') ? <button className="btn btn-primary btn-sm" onClick={() => setAction({ kind: 'pod', leads: chosenLeads })}><UsersRound size={14} />Transfer by pods</button> : null}
            {can('leads.transfer') ? <button className="btn btn-primary btn-sm" onClick={() => setAction({ kind: 'api', leads: chosenLeads })}><Braces size={14} />Send by API</button> : null}
            {can('leads.export') ? <button className="btn btn-secondary btn-sm" onClick={() => setAction({ kind: 'csv', leads: chosenLeads })}><Mail size={14} />Export / send CSV</button> : null}
            {can('leads.delete') ? <button className="btn btn-danger btn-sm" onClick={() => setDropping(chosenLeads)}><Trash2 size={14} />Delete</button> : null}
            {chosenLeads.some(l => l.transfer) && can('leads.transfer') ? <button className="btn btn-secondary btn-sm" onClick={() => { markTransferred(ids, null); toast(`${plural(ids.length, 'lead')} moved to Pending.`); setPicked(new Set()); }}>Move to pending</button> : null}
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
                {show('transfer') ? <td><TransferPill lead={l} /></td> : null}{show('pod') ? <td>{l.podName ?? <span className="muted">—</span>}</td> : null}{show('phone') ? <td className="num">{l.phone}</td> : null}{show('email') ? <td title={l.email}>{l.email}</td> : null}{show('platform') ? <td><PlatformName platform={l.platform} /></td> : null}{show('account') ? <td title={l.accountName}>{l.accountName}</td> : null}{show('org') ? <td>{orgName(l.orgId)}</td> : null}{show('campaign') ? <td title={l.campaign}>{l.campaign}</td> : null}{show('form') ? <td title={l.formName}>{l.formName}</td> : null}{show('date') ? <td className="num">{fmtDateTime(l.date)}</td> : null}{show('call') ? <td>{l.callTime.split(' (')[0]}</td> : null}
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
          <Pagination p={pager} noun="leads" />
        </>}
      </section>
      {action?.kind === 'api' ? <SendByApiDrawer leads={action.leads} onClose={() => { setAction(null); setPicked(new Set()); }} /> : null}
      {action?.kind === 'pod' ? <TransferByPodsDrawer leads={action.leads} onClose={() => { setAction(null); setPicked(new Set()); }} /> : null}
      {action?.kind === 'csv' ? <ExportEmailDrawer leads={action.leads} onClose={() => { setAction(null); setPicked(new Set()); }} /> : null}
      {moving ? <TransferDialog leads={moving} onClose={() => { setMoving(null); setPicked(new Set()); }} /> : null}
      {adding ? <AddLeadDrawer onClose={() => setAdding(false)} onCreated={id => setOpen({ id })} /> : null}
      {dropping ? <Confirm title={`Delete ${plural(dropping.length, 'lead')}?`} text="Deleted leads disappear from lists, reports and exports. This is recorded in the activity log." action="Delete" onConfirm={() => { deleteLeads(dropping); setPicked(new Set()); }} onClose={() => setDropping(null)} /> : null}
      {lead ? <LeadDrawer key={lead.id + (open.edit ? 'e' : '')} lead={lead} startEditing={open.edit} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

const EMAIL = /^\S+@\S+\.\S+$/;

/** A lead entered by hand, for walk-ins and phone calls. It is delivered like any collected lead. */
function AddLeadDrawer({ onClose, onCreated }) {
  const { scoped, activeOrg, createLead, toast } = useApp();
  const accounts = scoped.accounts;
  const [f, setF] = useState({ name: '', phone: '', email: '', accountId: (accounts.find(a => a.status === 'active') || accounts[0])?.id, interest: '', callTime: CALL_TIMES[3], requirements: '' });
  const [err, setErr] = useState({});
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const submit = e => {
    e.preventDefault();
    const x = {};
    if (!f.name.trim()) x.name = 'Enter the customer’s name.';
    if (!/^\+?[\d\s-]{8,}$/.test(f.phone.trim())) x.phone = 'Enter a valid phone number.';
    if (f.email && !EMAIL.test(f.email.trim())) x.email = 'Enter a valid email.';
    setErr(x);
    if (Object.keys(x).length) return;
    const lead = createLead({ account: accounts.find(a => a.id === f.accountId), name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(), interest: f.interest.trim() || 'Enquiry', callTime: f.callTime, requirements: f.requirements.trim() });
    toast(`${lead.name} added to ${activeOrg.name}.`);
    onCreated(lead.id);
    onClose();
  };
  return (
    <BaseDrawer size="md" title="Add lead" description={`Enter a lead by hand for ${activeOrg.name}. Active auto-delivery webhooks receive it too.`} onClose={onClose} formId="add-lead" saveLabel="Add lead">
      <form id="add-lead" onSubmit={submit} noValidate>
        <Field label="Customer name" error={err.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} autoFocus /></Field>
        <div className="cols-2">
          <Field label="Phone" error={err.phone}><input className="inp" value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 5…" /></Field>
          <Field label="Email" error={err.email}><input className="inp" type="email" value={f.email} onChange={e => set('email', e.target.value)} /></Field>
          <Field label="Source account" hint="Used for platform and campaign."><Select label="Source account" value={f.accountId} onChange={v => set('accountId', v)} options={accounts.map(a => [a.id, a.name])} /></Field>
          <Field label="Preferred call time"><Select label="Preferred call time" value={f.callTime} onChange={v => set('callTime', v)} options={CALL_TIMES.map(c => [c, c])} /></Field>
        </div>
        <Field label="Interested in"><input className="inp" value={f.interest} onChange={e => set('interest', e.target.value)} /></Field>
        <Field label="Requirements"><textarea className="inp" value={f.requirements} onChange={e => set('requirements', e.target.value)} /></Field>
      </form>
    </BaseDrawer>
  );
}
