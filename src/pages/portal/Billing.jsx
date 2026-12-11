import { useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { FEATURE_LABEL, PLAN_FEATURES } from '../../data/mockPlans';
import { SUB_STATUS } from '../../data/mockSubscriptions';
import { INVOICE_STATUS, addonLines, computeBill, invoiceStatus, seatLimit, seatsUsed, subscriptionOf, usageFor } from '../../utils/billing';
import { countByPlatform } from '../../utils/metrics';
import { fmtDate, monthKey } from '../../utils/dates';
import { inr, num } from '../../utils/format';
import InvoiceDrawer, { periodName } from '../../components/billing/InvoiceDrawer';
import { BaseDrawer } from '../../components/drawers';
import { Confirm, Empty, Field, Kpi, PageHead, Panel, Pill, PlatformLogo, Sim } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

function AddonDrawer({ addon, onClose }) {
  const { scope, activeOrg, assignAddon, toast, db } = useApp();
  const current = subscriptionOf(db, scope)?.addons.find(a => a.addonId === addon.id);
  const [qty, setQty] = useState(current?.qty || 1);
  const perUser = addon.unit === 'user';
  const bad = perUser && (!Number.isInteger(Number(qty)) || qty < 1 || qty > 50);
  return (
    <BaseDrawer size="sm" title={current ? `Change ${addon.name}` : `Add ${addon.name}`} description={activeOrg.name} onClose={onClose} saveDisabled={bad} saveLabel={current ? 'Update add-on' : `Add for ${inr(addon.price * (Number(qty) || 1), 0)} a month`}
      onSave={() => { assignAddon(scope, addon.id, perUser ? Number(qty) : 1); toast(`${addon.name} ${current ? 'updated' : 'added'}. It appears on the next invoice (simulated).`); onClose(); }}>
      <p style={{ marginBottom: 14 }}>{addon.description}</p>
      {perUser ? <Field label="Extra users" error={bad ? 'Choose between 1 and 50.' : ''}><input className="inp" type="number" min="1" max="50" value={qty} onChange={e => setQty(e.target.value)} /></Field> : null}
      <div className="bill-line"><span>{inr(addon.price, 0)}{perUser ? ' per user' : ''} a month</span><span className="num">{inr(addon.price * (Number(qty) || 0))}</span></div>
      <p className="muted small" style={{ marginTop: 10 }}>Charged monthly with your plan. No payment is taken in the prototype.</p>
    </BaseDrawer>
  );
}

export default function Billing() {
  const { db, scope, activeOrg, scoped, can, updateSubscription, removeAddon, toast } = useApp();
  const [inv, setInv] = useState(null);
  const [addon, setAddon] = useState(null);
  const [change, setChange] = useState(null);
  const [drop, setDrop] = useState(null);
  const sub = subscriptionOf(db, scope);
  const month = monthKey(Date.now());
  const usage = usageFor(scoped.leads, scope, month);
  const bill = computeBill(db, scope, usage.billable);
  const plan = bill.plan;
  const invoices = db.invoices.filter(i => i.orgId === scope);
  const paid = invoices.filter(i => i.status === 'paid');
  const owed = invoices.filter(i => invoiceStatus(i) !== 'paid');
  const by = useMemo(() => countByPlatform(scoped.leads.filter(l => monthKey(l.date) === month && !l.duplicate)), [scoped.leads, month]);
  const lines = addonLines(db, scope);
  const used = seatsUsed(db, scope);
  const end = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

  if (!sub || !plan) return <><PageHead title="Usage & billing" /><section className="panel"><Empty title="No subscription" text="This organization does not have a plan yet. Contact UpgrateFlow support." /></section></>;

  return (
    <>
      <PageHead title="Usage & billing" text={`${activeOrg.name}’s subscription, usage and invoices. Connecting accounts is always free.`}><Sim>Demo prices, simulated payments</Sim></PageHead>
      {owed.some(i => invoiceStatus(i) === 'overdue') ? <div className="banner t-error"><span className="grow"><b>{owed.filter(i => invoiceStatus(i) === 'overdue').length} overdue invoice(s).</b> Pay them to avoid suspension of lead collection.</span><button className="btn btn-secondary btn-sm" onClick={() => setInv(owed.find(i => invoiceStatus(i) === 'overdue').id)}>View invoice</button></div> : null}
      <div className="panel kpis">
        <Kpi label="Current plan" value={plan.name} detail={<Pill map={SUB_STATUS} value={sub.status} />} />
        <Kpi label="Monthly maintenance" value={inr(plan.monthly, 0)} detail="Fixed each month" />
        <Kpi label="Per-lead price" value={inr(plan.perLead)} detail="Duplicates are free" />
        <Kpi label="Leads billed this month" value={num(usage.billable)} detail={`${num(usage.total - usage.billable)} duplicates not billed`} />
        <Kpi label="Add-on charges" value={inr(bill.addonTotal, 0)} detail={`${lines.length} active add-on(s)`} />
        <Kpi label="Estimated monthly cost" value={inr(bill.total, 0)} detail={`Until ${fmtDate(end)}`} />
      </div>

      <div className="grid g-2">
        <Panel title={`Estimate for ${periodName(month)}`} text="Total = Maintenance + (Billable leads × Price per lead) + Add-ons">
          <div className="bill-line"><span>{plan.name} plan, monthly maintenance</span><span className="num">{inr(bill.maintenance)}</span></div>
          {PLATFORM_KEYS.filter(k => by[k]).map(k => <div key={k} className="bill-line"><span className="row"><PlatformLogo platform={k} />{PLATFORMS[k].name}: {num(by[k])} leads × {inr(plan.perLead)}</span><span className="num">{inr(by[k] * plan.perLead)}</span></div>)}
          {!usage.billable ? <div className="bill-line"><span>No billable leads yet</span><span className="num">{inr(0)}</span></div> : null}
          {lines.map(l => <div key={l.addon.id} className="bill-line"><span>{l.addon.name}{l.qty > 1 ? ` × ${l.qty}` : ''}</span><span className="num">{inr(l.amount)}</span></div>)}
          <div className="bill-line"><span>Connected accounts ({scoped.accounts.length})</span><span>Free</span></div>
          <div className="bill-line total"><span>Estimated total</span><span className="num">{inr(bill.total)}</span></div>
        </Panel>
        <Panel title="Current subscription" text={`Since ${fmtDate(sub.startedAt)}`}>
          <div className="row between" style={{ marginBottom: 10 }}><span className="plan-price">{inr(plan.monthly, 0)}<small> a month + {inr(plan.perLead)} a lead</small></span><Pill map={SUB_STATUS} value={sub.status} /></div>
          <p className="muted" style={{ marginBottom: 10 }}>{plan.description}</p>
          <div className="row between small" style={{ marginBottom: 8 }}><span>Seats</span><span className="num strong">{used} of {seatLimit(db, scope)}</span></div>
          <div className="meter" style={{ marginBottom: 14 }}><i style={{ width: `${Math.min(100, (used / seatLimit(db, scope)) * 100)}%` }} /></div>
          {PLAN_FEATURES.map(([k, label]) => <div key={k} className={`feat ${plan.features.includes(k) ? '' : 'no'}`}>{plan.features.includes(k) ? <Check size={14} color="var(--success)" /> : <X size={14} />}{label}</div>)}
          {sub.history.length ? <div className="sec" style={{ marginTop: 14, paddingBottom: 0 }}><h3>Subscription history</h3>{sub.history.map(h => <div key={h.at} className="row between small" style={{ padding: '4px 0' }}><span>{h.from ? `${db.plans.find(p => p.id === h.from)?.name ?? 'Removed plan'} to ${db.plans.find(p => p.id === h.to)?.name}` : `Started on ${db.plans.find(p => p.id === h.to)?.name}`}</span><span className="muted">{fmtDate(h.at)}, {h.by}</span></div>)}</div> : null}
        </Panel>
      </div>

      <h2 style={{ fontSize: 16, margin: '10px 0 12px' }}>Available plans</h2>
      <div className="plan-cards">
        {db.plans.filter(p => p.active || p.id === plan.id).map(p => {
          const est = computeBill({ ...db, subscriptions: db.subscriptions.map(s => (s.orgId === scope ? { ...s, planId: p.id } : s)) }, scope, usage.billable).total;
          const tooSmall = p.maxUsers + (seatLimit(db, scope) - plan.maxUsers) < used;
          return (
            <section key={p.id} className="panel plan-card" style={p.id === plan.id ? { borderColor: 'var(--primary)', boxShadow: '0 0 0 1px var(--primary)' } : undefined}>
              <div className="row between"><h3 style={{ fontSize: 16 }}>{p.name}</h3>{p.id === plan.id ? <span className="pill t-success">Current plan</span> : null}</div>
              <div className="plan-price">{inr(p.monthly, 0)}<small> / month</small></div>
              <div className="muted small">{inr(p.perLead)} per lead · up to {p.maxUsers} users</div>
              <div>{p.features.map(k => <div key={k} className="feat"><Check size={14} color="var(--success)" />{FEATURE_LABEL[k]}</div>)}</div>
              <div className="muted small">This month would cost about <b className="num">{inr(est, 0)}</b></div>
              {p.id !== plan.id && can('billing.manage') ? <button className="btn btn-secondary btn-sm" disabled={tooSmall} title={tooSmall ? `You have ${used} members, more than this plan allows` : undefined} onClick={() => setChange(p)}>{p.monthly > plan.monthly ? 'Upgrade' : 'Switch'} to {p.name}</button> : null}
            </section>
          );
        })}
      </div>
      {!can('billing.manage') ? <p className="muted small" style={{ margin: '-6px 0 16px' }}>Only an Organization Owner can change the plan.</p> : null}

      <Panel title="Add-ons" text="Extra capabilities on top of your plan" flush>
        {db.addons.filter(a => a.active || lines.some(l => l.addon.id === a.id)).map(a => {
          const mine = lines.find(l => l.addon.id === a.id);
          const included = a.grants && plan.features.includes(a.grants);
          return (
            <div key={a.id} className="li" style={{ flexWrap: 'wrap' }}>
              <span className="stack grow" style={{ gap: 0, minWidth: 200 }}><span className="strong">{a.name}{mine ? <span className="pill t-success" style={{ marginLeft: 8 }}>Active{mine.qty > 1 ? ` × ${mine.qty}` : ''}</span> : null}</span><span className="muted small">{a.description}</span></span>
              <span className="num strong">{inr(a.price, 0)}<span className="muted small">{a.unit === 'user' ? ' / user' : ''} / month</span></span>
              {included ? <span className="muted small">Included in {plan.name}</span> : can('billing.addons') ? (mine
                ? <span className="row">{a.unit === 'user' ? <button className="btn btn-secondary btn-sm" onClick={() => setAddon(a)}>Change</button> : null}<button className="btn btn-danger btn-sm" onClick={() => setDrop(a)}>Remove</button></span>
                : <button className="btn btn-secondary btn-sm" onClick={() => setAddon(a)}><Plus size={14} />Add</button>) : null}
            </div>
          );
        })}
      </Panel>

      <div className="grid g-2" style={{ marginTop: 16 }}>
        <Panel title="Invoice history" text={`${invoices.length} invoices`} flush>
          {!invoices.length ? <Empty title="No invoices yet" text="Your first invoice is issued at the end of the first full month." /> : <Paged rows={invoices} noun="invoices">{page => (<div className="tbl-wrap"><table className="tbl"><thead><tr><th>Invoice</th><th>Period</th><th className="r">Amount</th><th>Status</th></tr></thead><tbody>
            {page.map(i => <tr key={i.id} className="click" onClick={() => setInv(i.id)}><td className="mono strong">{i.number}</td><td>{periodName(i.period)}</td><td className="r">{inr(i.amount)}</td><td><Pill map={INVOICE_STATUS} value={invoiceStatus(i)} /></td></tr>)}
          </tbody></table></div>)}</Paged>}
        </Panel>
        <Panel title="Payment history" text={`${paid.length} payments, ${inr(paid.reduce((s, i) => s + i.amount, 0), 0)} in total`} flush>
          {!paid.length ? <Empty title="No payments yet" text="Paid invoices appear here." /> : <Paged rows={paid} noun="payments">{page => (<div className="tbl-wrap"><table className="tbl"><thead><tr><th>Date</th><th>Invoice</th><th>Method</th><th className="r">Amount</th></tr></thead><tbody>
            {page.map(i => <tr key={i.id} className="click" onClick={() => setInv(i.id)}><td>{fmtDate(i.paidAt)}</td><td className="mono">{i.number}</td><td>{i.method}</td><td className="r">{inr(i.amount)}</td></tr>)}
          </tbody></table></div>)}</Paged>}
        </Panel>
      </div>

      {inv ? <InvoiceDrawer id={inv} canPay={can('billing.manage')} onClose={() => setInv(null)} /> : null}
      {addon ? <AddonDrawer addon={addon} onClose={() => setAddon(null)} /> : null}
      {change ? <Confirm title={`Switch to ${change.name}?`} text={`From now on: ${inr(change.monthly, 0)} a month and ${inr(change.perLead)} per lead, up to ${change.maxUsers} users. The change is simulated and no payment is taken.`} action={`Switch to ${change.name}`} tone="primary" onConfirm={() => { updateSubscription(scope, { planId: change.id }); toast(`${activeOrg.name} is now on ${change.name}.`); }} onClose={() => setChange(null)} /> : null}
      {drop ? <Confirm title={`Remove ${drop.name}?`} text={drop.grants === 'webhooks' ? 'Webhook auto delivery stops unless your plan includes webhooks.' : 'It stops at the end of this billing period.'} action="Remove add-on" onConfirm={() => { removeAddon(scope, drop.id); toast(`${drop.name} removed.`); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
