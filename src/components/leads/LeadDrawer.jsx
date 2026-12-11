import { useState } from 'react';
import { Mail, Pencil, Phone, Send } from 'lucide-react';
import { DELIVERY_STATUS, LEAD_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { fmtDate, fmtDateTime } from '../../utils/dates';
import { uid } from '../../utils/format';
import { CALL_TIMES } from '../../data/mockLeads';
import TransferDialog from './TransferDialog';
import TransferPill from './TransferPill';
import { Field, Overlay, Pill, PlatformName, Select } from '../ui';

export const statusOptions = Object.entries(LEAD_STATUS).map(([k, v]) => [k, v.label]);

export function StatusSelect({ lead }) {
  const { updateLeads, toast, can } = useApp();
  return (
    <Select className={`status-sel pill t-${LEAD_STATUS[lead.status].tone}`} label={`Status of ${lead.name}`} value={lead.status} disabled={!can('leads.edit')} options={statusOptions}
      onChange={v => { if (v === lead.status) return; updateLeads([lead.id], { status: v }); toast(`${lead.name} marked as ${LEAD_STATUS[v].label.toLowerCase()}.`); }} />
  );
}

export default function LeadDrawer({ lead, startEditing, onClose }) {
  const { db, me, orgName, updateLeads, markTransferred, toast, can } = useApp();
  const [editing, setEditing] = useState(Boolean(startEditing));
  const [form, setForm] = useState(lead);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const logs = db.logs.filter(l => l.leadId === lead.id);
  const [moving, setMoving] = useState(null);

  const save = () => {
    if (!form.name.trim() || !form.phone.trim()) return setError('Enter a name and a phone number.');
    const { name, phone, email, interest, callTime, requirements } = form;
    updateLeads([lead.id], { name: name.trim(), phone: phone.trim(), email: email.trim(), interest, callTime, requirements });
    setEditing(false);
    setError('');
    toast('Lead updated.');
    return undefined;
  };
  const addNote = e => {
    e.preventDefault();
    if (!note.trim()) return;
    updateLeads([lead.id], { notes: [{ id: uid('n'), text: note.trim(), by: me.name, at: new Date().toISOString() }, ...lead.notes] });
    setNote('');
    toast('Note added.');
  };

  return (
    <Overlay title={lead.name} subtitle={`Received ${fmtDateTime(lead.date)}`} onClose={onClose} footer={editing ? <>
      <button className="btn btn-secondary" onClick={() => { setEditing(false); setForm(lead); }}>Cancel</button><button className="btn btn-primary" onClick={save}>Save changes</button>
    </> : <>
      {can('leads.edit') ? <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => { setForm(lead); setEditing(true); }}><Pencil size={14} />Edit lead</button> : null}
      {can('leads.transfer') ? <button className="btn btn-primary" onClick={() => setMoving(lead)}><Send size={14} />{lead.transfer ? 'Transfer again' : 'Transfer lead'}</button> : <button className="btn btn-secondary" onClick={onClose}>Close</button>}
    </>}>
      {editing ? <>
        <Field label="Customer name" error={error}><input className="inp" value={form.name} onChange={e => set('name', e.target.value)} /></Field>
        <div className="cols-2">
          <Field label="Phone number"><input className="inp" value={form.phone} onChange={e => set('phone', e.target.value)} /></Field>
          <Field label="Email"><input className="inp" type="email" value={form.email} onChange={e => set('email', e.target.value)} /></Field>
          <Field label="Interested in"><input className="inp" value={form.interest} onChange={e => set('interest', e.target.value)} /></Field>
          <Field label="Preferred call time"><Select label="Preferred call time" value={form.callTime} onChange={v => set('callTime', v)} options={CALL_TIMES.map(c => [c, c])} /></Field>
        </div>
        <Field label="Requirements"><textarea className="inp" value={form.requirements} onChange={e => set('requirements', e.target.value)} /></Field>
        <p className="muted small">The platform, account and campaign cannot be changed. Every lead keeps its original source.</p>
      </> : <>
        <div className="sec">
          <div className="row wrap" style={{ marginBottom: 14 }}><StatusSelect lead={lead} /><TransferPill lead={lead} />{lead.duplicate ? <span className="pill t-neutral">Duplicate, not billed</span> : null}</div>
          <div className="row wrap"><a className="btn btn-secondary btn-sm" href={`tel:${lead.phone.replaceAll(' ', '')}`}><Phone size={14} />{lead.phone}</a><a className="btn btn-secondary btn-sm" href={`mailto:${lead.email}`}><Mail size={14} />{lead.email}</a></div>
        </div>
        <div className="sec"><h3>Enquiry</h3><dl className="kv" style={{ margin: 0 }}><dt>Interested in</dt><dd>{lead.interest}</dd><dt>Best time to call</dt><dd>{lead.callTime}</dd><dt>Requirements</dt><dd>{lead.requirements || 'None given'}</dd></dl></div>
        <div className="sec"><h3>Where it came from</h3><dl className="kv" style={{ margin: 0 }}><dt>Platform</dt><dd><PlatformName platform={lead.platform} /></dd><dt>Account</dt><dd>{lead.accountName}</dd><dt>Page</dt><dd>{lead.page}</dd><dt>Campaign</dt><dd>{lead.campaign}</dd><dt>Lead form</dt><dd>{lead.formName}</dd><dt>Organization</dt><dd>{orgName(lead.orgId)}</dd></dl></div>
        <div className="sec"><h3>Transfer</h3>
          <div className="row between wrap" style={{ marginBottom: 8 }}><span>{lead.transfer ? `${lead.transfer.method === 'api' ? `Sent by API to ${lead.transfer.to}` : 'Downloaded as CSV'}${lead.transfer.at ? `, ${fmtDateTime(lead.transfer.at)}` : ''}` : 'Waiting to be transferred.'}</span>{lead.transfer && can('leads.transfer') ? <button className="link" onClick={() => { markTransferred([lead.id], null); toast('Lead moved back to Pending.'); }}>Move back to pending</button> : null}</div>
          {logs.length ? logs.map(l => <div key={l.id} className="row between" style={{ padding: '4px 0' }}><span className="clip">{db.integrations.find(i => i.id === l.integrationId)?.name ?? 'Removed integration'}</span><Pill map={DELIVERY_STATUS} value={l.status} /></div>) : null}
        </div>
        <div className="sec"><h3>Follow-up</h3>
          <div className="row"><input className="inp" type="date" aria-label="Follow-up date" disabled={!can('leads.edit')} style={{ maxWidth: 190 }} value={lead.followUp} onChange={e => { updateLeads([lead.id], { followUp: e.target.value, ...(e.target.value ? { status: 'followup' } : {}) }); toast(e.target.value ? `Follow-up set for ${fmtDate(`${e.target.value}T00:00`)}.` : 'Follow-up removed.'); }} />{lead.followUp ? <button className="link" onClick={() => updateLeads([lead.id], { followUp: '' })}>Remove</button> : null}</div>
        </div>
        <div className="sec"><h3>Notes</h3>
          {can('leads.edit') ? <form onSubmit={addNote}><textarea className="inp" aria-label="New note" value={note} onChange={e => setNote(e.target.value)} placeholder="Write a note about this lead" /><button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} disabled={!note.trim()}>Add note</button></form> : null}
          {lead.notes.map(n => <div key={n.id} style={{ marginTop: 14 }}><p style={{ overflowWrap: 'anywhere' }}>{n.text}</p><span className="muted small">{n.by}, {fmtDateTime(n.at)}</span></div>)}
        </div>
      </>}
      {moving ? <TransferDialog leads={[moving]} onClose={() => setMoving(null)} /> : null}
    </Overlay>
  );
}
