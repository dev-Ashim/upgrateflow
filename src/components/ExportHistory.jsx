import { useState } from 'react';
import { Download, Loader2, Mail, Send } from 'lucide-react';
import { useApp } from '../context/useApp';
import { fmtDateTime } from '../utils/dates';
import { num } from '../utils/format';
import DataTable from './table/DataTable';
import { BaseDrawer } from './drawers';
import { Empty, Field, KV, Menu, Panel, Pill, SearchBox, Segment, Sim } from './ui';

export const DELIVERY = {
  generating: { label: 'Generating', tone: 'warning' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Failed', tone: 'error' },
  downloaded: { label: 'Downloaded', tone: 'neutral' },
};
// Exports made before email delivery existed were direct downloads.
const deliveryOf = e => e.delivery || 'downloaded';
const size = b => (b > 1024 ? `${(b / 1024).toFixed(1)} KB` : `${b} B`);

function ResendDrawer({ entry, onClose }) {
  const { resendExport } = useApp();
  const [to, setTo] = useState(entry.recipient || '');
  const [err, setErr] = useState('');
  const send = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to.split(/[,;\s]+/)[0] || '')) return setErr('Enter a valid email address.');
    resendExport(entry.id, to.trim());
    return onClose();
  };
  return (
    <BaseDrawer size="sm" title="Send export again" description={entry.fileName} onClose={onClose} onSave={send} saveLabel="Send email">
      <Field label="Recipient email" error={err}><input className="inp" value={to} onChange={e => setTo(e.target.value)} autoFocus /></Field>
      <p className="muted small">The same {num(entry.count)} records are attached. <Sim>Simulated email</Sim></p>
    </BaseDrawer>
  );
}

function ExportDetail({ entry: e, onClose, onResend }) {
  const { downloadExport, orgName } = useApp();
  return (
    <BaseDrawer size="md" title={e.fileName} description={e.name} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={onClose}>Close</button>
        {e.recipient ? <button className="btn btn-secondary" onClick={onResend}><Send size={15} />Send again</button> : null}
        <button className="btn btn-primary" onClick={() => downloadExport(e.id)}><Download size={15} />Download file</button>
      </>}>
      <KV rows={[
        ['Export ID', <span key="id" className="mono">{e.id}</span>],
        ['Organization', orgName(e.orgId)],
        ['File name', <span key="f" className="mono">{e.fileName}</span>],
        ['Format', e.format],
        ['Records', num(e.count)],
        ['Fields', e.fields?.length ? `${e.fields.length} fields` : 'All fields'],
        ['Recipient', e.recipient || 'Direct download (before email delivery)'],
        ['Email status', <Pill key="d" map={DELIVERY} value={deliveryOf(e)} />],
        ['Created', fmtDateTime(e.at)],
        ['Sent', e.sentAt ? fmtDateTime(e.sentAt) : '—'],
        ['File size', e.bytes ? size(e.bytes) : '—'],
        ['Created by', `${e.by}${e.userEmail ? ` (${e.userEmail})` : ''}`],
        e.error ? ['Error', <span key="err" style={{ color: 'var(--error)' }}>{e.error}</span>] : null,
      ]} />
      <p className="muted small" style={{ marginTop: 14 }}>Download rebuilds the CSV from the same leads and fields, using their current values.</p>
    </BaseDrawer>
  );
}

/** Export history: emailed CSVs with delivery status, and an explicit download action. */
export default function ExportHistory() {
  const { scoped, downloadExport } = useApp();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [open, setOpen] = useState(null);
  const [resend, setResend] = useState(null);
  const all = scoped.exports;
  const rows = all.filter(e => status === 'all' || deliveryOf(e) === status);
  const current = all.find(e => e.id === open);

  const columns = [
    { key: 'fileName', label: 'File name', render: e => <span className="stack" style={{ gap: 0 }}><span className="strong mono clip" title={e.fileName}>{e.fileName}</span><span className="muted small clip">{e.name}</span></span> },
    { key: 'count', label: 'Records', className: 'r', render: e => num(e.count) },
    { key: 'recipient', label: 'Recipient', render: e => (e.recipient ? <span className="clip" title={e.recipient}>{e.recipient}</span> : <span className="muted">Downloaded</span>) },
    { key: 'delivery', label: 'Email status', sortValue: deliveryOf, render: e => (deliveryOf(e) === 'generating' ? <span className="pill t-warning"><Loader2 size={11} className="spin" />Generating</span> : <Pill map={DELIVERY} value={deliveryOf(e)} />) },
    { key: 'at', label: 'Timestamp', className: 'num', render: e => fmtDateTime(e.at) },
    { key: 'by', label: 'By' },
  ];

  return (
    <Panel title="Export history" text="Emailed CSV files. Download a file only when you need it." flush>
      <div className="filters">
        <SearchBox value={q} onChange={setQ} placeholder="Search file, recipient or user" />
        <Segment label="Email status" value={status} onChange={setStatus} options={[['all', 'All'], ['sent', 'Sent'], ['failed', 'Failed'], ['generating', 'Generating'], ['downloaded', 'Downloaded']]} />
      </div>
      <DataTable columns={columns} rows={rows} search={q} resetKey={status} noun="exports" onRowClick={e => setOpen(e.id)}
        actions={e => (
          <Menu title={e.fileName} trigger={p => <button className="btn btn-secondary btn-sm" aria-label={`Actions for ${e.fileName}`} {...p}>Actions</button>}>{close => <>
            <button className="pop-item" onClick={() => { close(); setOpen(e.id); }}>View details</button>
            <button className="pop-item" disabled={deliveryOf(e) === 'generating'} onClick={() => { close(); downloadExport(e.id); }}><Download size={15} />Download file</button>
            <button className="pop-item" disabled={deliveryOf(e) === 'generating'} onClick={() => { close(); setResend(e); }}><Mail size={15} />{e.recipient ? 'Send again' : 'Send by email'}</button>
          </>}</Menu>
        )}
        empty={<Empty title={all.length ? 'No exports match' : 'No exports yet'} text={all.length ? 'Try another search or filter.' : 'Select leads in All leads and use Export / send CSV.'} />} />
      {current ? <ExportDetail key={current.id} entry={current} onClose={() => setOpen(null)} onResend={() => { setOpen(null); setResend(current); }} /> : null}
      {resend ? <ResendDrawer entry={resend} onClose={() => setResend(null)} /> : null}
    </Panel>
  );
}
