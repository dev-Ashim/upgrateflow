import { useState } from 'react';
import { CheckCircle2, Loader2, Mail, XCircle } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { LEAD_FIELDS } from '../../data/mockIntegrations';
import { dayKey } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import PickList from '../forms/PickList';
import { BaseDrawer } from '../drawers';
import { Field, Segment, Sim } from '../ui';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/**
 * Generates a CSV of the selected leads and emails it (simulated). It never downloads automatically:
 * the file can be downloaded later from Export history with an explicit action.
 */
export default function ExportEmailDrawer({ leads, onClose, onDone, initialFields, name }) {
  const { me, activeOrg, emailExport } = useApp();
  const [format, setFormat] = useState('csv');
  const [fields, setFields] = useState(() => initialFields?.length ? initialFields : LEAD_FIELDS.map(f => f.key));
  const [to, setTo] = useState(me?.email ?? '');
  const [fileName, setFileName] = useState(`${slug(activeOrg?.name ?? 'leads')}_leads_${dayKey(Date.now())}_${leads.length}`);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const ext = '.csv';

  const submit = async () => {
    const e = {};
    const list = to.split(/[,;\s]+/).filter(Boolean);
    if (!list.length) e.to = 'Enter a recipient email address.';
    else if (list.some(x => !EMAIL.test(x))) e.to = 'Check the email address format.';
    if (!fields.length) e.fields = 'Choose at least one field.';
    if (!fileName.trim()) e.fileName = 'Enter a file name.';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const entry = await emailExport({ leads, fields, recipient: list.join(', '), fileName: `${fileName.trim().replace(/\.csv$/i, '')}${ext}`, delimiter: format === 'csv_semicolon' ? ';' : ',', name });
    setBusy(false);
    setResult(entry);
    onDone?.(entry);
  };

  return (
    <BaseDrawer size="md" title="Export / send CSV" description={<span className="row">The file is emailed, not downloaded. <Sim>Simulated email</Sim></span>} onClose={busy ? () => {} : onClose}
      footer={busy ? false : result ? <button className="btn btn-primary" onClick={onClose}>Done</button> : <>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}><Mail size={15} />Generate & send email</button>
      </>}>
      {busy ? <div className="empty" role="status"><Loader2 className="spin" size={28} /><h3>Generating and sending…</h3><p>Status: Generating</p></div> : result ? (
        <div className="empty" role="status">
          {result.delivery === 'sent' ? <CheckCircle2 size={38} color="var(--success)" /> : <XCircle size={38} color="var(--error)" />}
          <h3>{result.delivery === 'sent' ? 'Email sent' : 'Email failed'}</h3>
          <p>{result.delivery === 'sent' ? `${result.fileName} (${plural(result.count, 'record')}) was sent to ${result.recipient}.` : `${result.error} The file was still generated: you can download it or resend from Export history.`}</p>
        </div>
      ) : <>
        <dl className="kv" style={{ margin: '0 0 16px' }}><dt>Selected records</dt><dd><b>{num(leads.length)}</b></dd><dt>Fields</dt><dd>{fields.length} of {LEAD_FIELDS.length}</dd></dl>
        <Field label="Format" group><Segment label="CSV format" value={format} onChange={setFormat} options={[['csv', 'CSV (comma)'], ['csv_semicolon', 'CSV (semicolon, for Excel EU)']]} /></Field>
        <Field label="Recipient email" error={err.to} hint="Separate several addresses with commas. Addresses containing “bounce” fail in the simulation.">
          <input className="inp" type="text" inputMode="email" value={to} onChange={e => setTo(e.target.value)} placeholder="sales@yourcompany.example" />
        </Field>
        <Field label="File name" error={err.fileName}>
          <span className="row"><input className="inp mono" value={fileName} onChange={e => setFileName(e.target.value)} /><span className="muted mono">{ext}</span></span>
        </Field>
        <div className="fld"><span className="lbl">Export fields</span>
          {err.fields ? <div className="err small" style={{ color: 'var(--error)', marginBottom: 6 }}>{err.fields}</div> : null}
          <PickList multiple name="exp-fields" label="Export fields" value={fields} onChange={setFields} searchable={false} items={LEAD_FIELDS.map(f => ({ id: f.key, label: f.label }))} />
        </div>
      </>}
    </BaseDrawer>
  );
}
