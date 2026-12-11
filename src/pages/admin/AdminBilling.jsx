import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, X } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { SUB_STATUS } from '../../data/mockSubscriptions';
import { INVOICE_STATUS, computeBill, invoiceStatus, mrr, planOf, subscriptionOf, usageFor } from '../../utils/billing';
import { downloadText } from '../../utils/csv';
import { dayKey, fmtDate, monthKey } from '../../utils/dates';
import { inr, num, plural } from '../../utils/format';
import InvoiceDrawer, { periodName } from '../../components/billing/InvoiceDrawer';
import { Empty, Kpi, PageHead, Panel, Pill, SearchBox, Segment, Select, Sim, SortTh, sortRows } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

export default function AdminBilling() {
  const [params] = useSearchParams();
  const { db, allLeads, orgName } = useApp();
  const [tab, setTab] = useState('invoices');
  const [f, setF] = useState({ q: '', status: params.get('status') || 'all', org: 'all', period: 'all' });
  const [sort, setSort] = useState({ key: 'issuedAt', dir: 'desc' });
  const [open, setOpen] = useState(null);
  const set = part => setF(x => ({ ...x, ...part }));
  const month = monthKey(Date.now());

  const all = useMemo(() => db.invoices.map(i => ({ ...i, state: invoiceStatus(i), org: orgName(i.orgId) })), [db.invoices, orgName]);
  const paid = all.filter(i => i.state === 'paid');
  const pending = all.filter(i => i.state === 'pending');
  const overdue = all.filter(i => i.state === 'overdue');
  const periods = [...new Set(all.map(i => i.period))].sort().reverse();
  const rows = sortRows(all.filter(i => (f.status === 'all' || i.state === f.status || (f.status === 'unpaid' && i.state !== 'paid')) && (f.org === 'all' || i.orgId === f.org) && (f.period === 'all' || i.period === f.period)
    && `${i.number} ${i.org}`.toLowerCase().includes(f.q.trim().toLowerCase())), sort);
  const dirty = f.q || f.status !== 'all' || f.org !== 'all' || f.period !== 'all';
  const sum = list => list.reduce((s, i) => s + i.amount, 0);
  const history = db.subscriptions.flatMap(s => s.history.map(h => ({ ...h, orgId: s.orgId }))).sort((a, b) => (a.at < b.at ? 1 : -1));
  const planName = id => db.plans.find(p => p.id === id)?.name ?? 'Removed plan';
  const download = () => {
    const lines = [['Invoice', 'Organization', 'Period', 'Issued', 'Due', 'Amount', 'Status', 'Paid', 'Method'], ...rows.map(i => [i.number, i.org, i.period, dayKey(i.issuedAt), dayKey(i.dueAt), i.amount, INVOICE_STATUS[i.state].label, i.paidAt ? dayKey(i.paidAt) : '', i.method || ''])];
    downloadText(`invoices-${dayKey(Date.now())}.csv`, lines.map(l => l.map(c => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\r\n'));
  };

  return (
    <>
      <PageHead title="Billing & payments" text="Revenue, invoices and payments across every organization."><Sim>Simulated payments, demo prices</Sim></PageHead>
      <div className="panel kpis">
        <Kpi label="Total revenue" value={inr(sum(paid), 0)} detail={`${plural(paid.length, 'paid invoice')}`} onClick={() => { setTab('invoices'); set({ status: 'paid' }); }} />
        <Kpi label="Monthly recurring revenue" value={inr(mrr(db), 0)} detail="Plans + add-ons, paying orgs" />
        <Kpi label="Pending payments" value={inr(sum(pending), 0)} detail={plural(pending.length, 'invoice')} onClick={() => { setTab('invoices'); set({ status: 'pending' }); }} />
        <Kpi label="Paid invoices" value={paid.length} detail="All time" onClick={() => { setTab('invoices'); set({ status: 'paid' }); }} />
        <Kpi label="Overdue invoices" value={overdue.length} detail={overdue.length ? <span className="down">{inr(sum(overdue), 0)} outstanding</span> : 'None'} onClick={() => { setTab('invoices'); set({ status: 'overdue' }); }} />
        <Kpi label="This month (estimate)" value={inr(db.organizations.filter(o => o.status === 'active' && subscriptionOf(db, o.id)?.status !== 'trial').reduce((s, o) => s + computeBill(db, o.id, usageFor(allLeads, o.id, month).billable).total, 0), 0)} detail="Invoiced on the 1st" />
      </div>
      <div style={{ marginBottom: 14 }}><Segment label="Billing view" value={tab} onChange={setTab} options={[['invoices', 'Invoice history'], ['orgs', 'Organization billing'], ['payments', 'Payment history'], ['subs', 'Subscription history']]} /></div>

      {tab === 'invoices' ? <section className="panel">
        <div className="filters">
          <SearchBox value={f.q} onChange={q => set({ q })} placeholder="Search invoice or organization" />
          <Select label="Status" value={f.status} onChange={status => set({ status })} options={[['all', 'All statuses'], ['unpaid', 'Unpaid (pending + overdue)'], ...Object.entries(INVOICE_STATUS).map(([k, v]) => [k, v.label])]} />
          <Select label="Organization" value={f.org} onChange={org => set({ org })} options={[['all', 'All organizations'], ...db.organizations.map(o => [o.id, o.name])]} />
          <Select label="Period" value={f.period} onChange={period => set({ period })} options={[['all', 'All periods'], ...periods.map(p => [p, periodName(p)])]} />
          {dirty ? <button className="link" onClick={() => setF({ q: '', status: 'all', org: 'all', period: 'all' })}><X size={14} />Clear</button> : null}
          <span className="row" style={{ marginLeft: 'auto' }}><span className="muted small">{plural(rows.length, 'invoice')}, {inr(sum(rows), 0)}</span><button className="btn btn-secondary btn-sm" disabled={!rows.length} onClick={download}><Download size={14} />CSV</button></span>
        </div>
        {!rows.length ? <Empty title="No invoices found" text="Try another filter." /> : <Paged rows={rows} noun="invoices">{page => (<div className="tbl-wrap"><table className="tbl">
          <thead><tr><SortTh k="number" sort={sort} onSort={setSort}>Invoice</SortTh><SortTh k="org" sort={sort} onSort={setSort}>Organization</SortTh><SortTh k="period" sort={sort} onSort={setSort}>Period</SortTh><SortTh k="issuedAt" sort={sort} onSort={setSort}>Issued</SortTh><SortTh k="dueAt" sort={sort} onSort={setSort}>Due</SortTh><SortTh k="billable" sort={sort} onSort={setSort} className="r">Billable leads</SortTh><SortTh k="amount" sort={sort} onSort={setSort} className="r">Amount</SortTh><SortTh k="state" sort={sort} onSort={setSort}>Status</SortTh><th>Payment</th></tr></thead>
          <tbody>{page.map(i => <tr key={i.id} className="click" onClick={() => setOpen(i.id)}><td className="mono strong">{i.number}</td><td>{i.org}</td><td>{periodName(i.period)}</td><td>{fmtDate(i.issuedAt)}</td><td>{fmtDate(i.dueAt)}</td><td className="r">{num(i.billable)}</td><td className="r">{inr(i.amount)}</td><td><Pill map={INVOICE_STATUS} value={i.state} /></td><td className="muted">{i.paidAt ? `${fmtDate(i.paidAt)}, ${i.method}` : '—'}</td></tr>)}</tbody>
        </table></div>)}</Paged>}
      </section> : null}

      {tab === 'orgs' ? <Panel title="Organization-wise billing" text={`${periodName(month)} estimate and outstanding balance`} flush><Paged rows={db.organizations} noun="organizations">{page => (<div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Organization</th><th>Plan</th><th>Subscription</th><th className="r">Maintenance</th><th className="r">Billable leads</th><th className="r">Usage</th><th className="r">Add-ons</th><th className="r">Estimate</th><th className="r">Outstanding</th><th>Last payment</th></tr></thead>
        <tbody>{page.map(o => {
          const sub = subscriptionOf(db, o.id);
          const b = computeBill(db, o.id, usageFor(allLeads, o.id, month).billable);
          const due = all.filter(i => i.orgId === o.id && i.state !== 'paid');
          const last = paid.filter(i => i.orgId === o.id).sort((a, c) => (a.paidAt < c.paidAt ? 1 : -1))[0];
          return <tr key={o.id}><td className="strong">{o.name}</td><td>{planOf(db, o.id)?.name ?? '—'}</td><td>{sub ? <Pill map={SUB_STATUS} value={sub.status} /> : '—'}</td><td className="r">{inr(b.maintenance, 0)}</td><td className="r">{num(b.billable)}</td><td className="r">{inr(b.usage)}</td><td className="r">{inr(b.addonTotal, 0)}</td><td className="r strong">{inr(b.total, 0)}</td><td className={`r ${due.length ? 'down' : ''}`}>{inr(sum(due), 0)}</td><td className="muted">{last ? fmtDate(last.paidAt) : '—'}</td></tr>;
        })}</tbody>
      </table></div>)}</Paged></Panel> : null}

      {tab === 'payments' ? <Panel title="Payment history" text={`${paid.length} payments`} flush>{!paid.length ? <Empty title="No payments" /> : <Paged rows={[...paid].sort((a, b) => (a.paidAt < b.paidAt ? 1 : -1))} noun="payments">{page => (<div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Paid on</th><th>Organization</th><th>Invoice</th><th>Method</th><th>Reference</th><th className="r">Amount</th></tr></thead>
        <tbody>{page.map(i => <tr key={i.id} className="click" onClick={() => setOpen(i.id)}><td>{fmtDate(i.paidAt)}</td><td>{i.org}</td><td className="mono">{i.number}</td><td>{i.method}</td><td className="mono muted">{i.reference}</td><td className="r">{inr(i.amount)}</td></tr>)}</tbody>
      </table></div>)}</Paged>}</Panel> : null}

      {tab === 'subs' ? <Panel title="Subscription history" text="Plan changes across all organizations" flush><Paged rows={history} noun="changes">{page => (<div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Date</th><th>Organization</th><th>Change</th><th>By</th></tr></thead>
        <tbody>{page.map(h => <tr key={`${h.orgId}${h.at}`}><td>{fmtDate(h.at)}</td><td className="strong">{orgName(h.orgId)}</td><td>{h.from ? `${planName(h.from)} → ${planName(h.to)}` : `Subscribed to ${planName(h.to)}`}</td><td>{h.by}</td></tr>)}</tbody>
      </table></div>)}</Paged></Panel> : null}

      {open ? <InvoiceDrawer id={open} admin onClose={() => setOpen(null)} /> : null}
    </>
  );
}
