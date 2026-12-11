import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { INVOICE_STATUS, invoiceStatus } from '../../utils/billing';
import { downloadText } from '../../utils/csv';
import { fmtDate } from '../../utils/dates';
import { inr } from '../../utils/format';
import { BaseDrawer } from '../drawers';
import { Field, KV, Pill, Select, Sim } from '../ui';

const METHODS = ['UPI', 'Card ending 4242 (demo)', 'Net banking', 'Bank transfer'];
export const periodName = p => new Date(`${p}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

/** Invoice details. canPay: shows a simulated payment form for unpaid invoices. */
export default function InvoiceDrawer({ id, onClose, canPay = false, admin = false }) {
  const { db, orgName, payInvoice, logActivity, toast } = useApp();
  const inv = db.invoices.find(i => i.id === id);
  const [method, setMethod] = useState(METHODS[0]);
  const [busy, setBusy] = useState(false);
  if (!inv) return null;
  const status = invoiceStatus(inv);
  const download = () => {
    const lines = [`${db.system.platformName} invoice (demo, not a tax document)`, '', `Invoice: ${inv.number}`, `Organization: ${orgName(inv.orgId)}`, `Period: ${periodName(inv.period)}`, `Issued: ${fmtDate(inv.issuedAt)}`, `Due: ${fmtDate(inv.dueAt)}`, '', ...inv.lines.map(l => `${l.label.padEnd(48)} ${inr(l.amount).padStart(14)}`), '', `${'Total'.padEnd(48)} ${inr(inv.amount).padStart(14)}`, `Status: ${INVOICE_STATUS[status].label}${inv.paidAt ? `, paid ${fmtDate(inv.paidAt)} by ${inv.method}` : ''}`];
    downloadText(`${inv.number}.txt`, lines.join('\r\n'), 'text/plain;charset=utf-8');
  };
  const pay = () => {
    setBusy(true);
    setTimeout(() => { payInvoice(inv.id, method); setBusy(false); toast(`${inv.number} paid by ${method} (simulated).`); }, 1100);
  };
  const remind = () => { logActivity('Payment reminder sent', 'Billing', { orgId: inv.orgId, status: 'warning', target: inv.number, details: { amount: inv.amount } }); toast(`Reminder sent to ${orgName(inv.orgId)} (simulated).`); };
  return (
    <BaseDrawer size="md" title={inv.number} description={`${orgName(inv.orgId)}, ${periodName(inv.period)}`} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={download}><Download size={14} />Download</button>
        {admin && status !== 'paid' ? <button className="btn btn-secondary" onClick={remind}>Send reminder</button> : null}
        {admin && status !== 'paid' ? <button className="btn btn-primary" disabled={busy} onClick={() => { payInvoice(inv.id, 'Bank transfer'); toast(`${inv.number} marked as paid.`); }}>Mark as paid</button> : null}
        {!admin && canPay && status !== 'paid' ? <button className="btn btn-primary" disabled={busy} onClick={pay}>{busy ? <Loader2 size={15} className="spin" /> : null}{busy ? 'Processing' : `Pay ${inr(inv.amount)}`}</button> : null}
        {status === 'paid' || (!admin && !canPay) ? <button className="btn btn-primary" onClick={onClose}>Close</button> : null}
      </>}>
      <div className="sec">
        <div className="row" style={{ marginBottom: 14 }}><Pill map={INVOICE_STATUS} value={status} /><Sim>Simulated billing</Sim></div>
        <KV rows={[['Issued', fmtDate(inv.issuedAt)], ['Due', fmtDate(inv.dueAt)], ['Leads collected', inv.leads], ['Billable leads', inv.billable], inv.paidAt ? ['Paid', `${fmtDate(inv.paidAt)} by ${inv.method}`] : null, inv.reference ? ['Reference', <span key="r" className="mono">{inv.reference}</span>] : null]} />
      </div>
      <div className="sec"><h3>Charges</h3>
        {inv.lines.map(l => <div key={l.label} className="bill-line"><span>{l.label}</span><span className="num">{inr(l.amount)}</span></div>)}
        <div className="bill-line total"><span>Total</span><span className="num">{inr(inv.amount)}</span></div>
      </div>
      {!admin && canPay && status !== 'paid' ? <div className="sec"><h3>Pay this invoice</h3>
        <Field label="Payment method" hint="No payment gateway is connected. Paying here only marks the invoice as paid."><Select label="Payment method" value={method} onChange={setMethod} options={METHODS.map(m => [m, m])} /></Field>
      </div> : null}
    </BaseDrawer>
  );
}
