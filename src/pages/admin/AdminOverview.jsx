import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CircleDollarSign, Clock, Webhook } from 'lucide-react';
import { DELIVERY_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { SUB_STATUS } from '../../data/mockSubscriptions';
import { computeBill, invoiceStatus, mrr, usageFor } from '../../utils/billing';
import { dailyBuckets } from '../../utils/metrics';
import { dayKey, fmtDate, fmtDayMonth, monthKey, relTime } from '../../utils/dates';
import { inr, num, plural } from '../../utils/format';
import { BarChart, ColumnChart, LineChart, PlatformLegend, RankBars, SplitBar } from '../../components/charts';
import { ACT_STATUS } from '../../components/activity/ActivityLogs';
import { periodName } from '../../components/billing/InvoiceDrawer';
import { Empty, Kpi, OrgMark, PageHead, Panel, Pill } from '../../components/ui';

const monthsBack = n => Array.from({ length: n }, (_, i) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() - (n - 1 - i), 1); });
const short = d => d.toLocaleDateString('en-IN', { month: 'short' });
const inr0 = v => inr(v, 0);

/** Problems an organization has right now. Used for the "requires attention" list. */
export function orgIssues(db, orgId, accounts) {
  const out = [];
  const org = db.organizations.find(o => o.id === orgId);
  if (org.status === 'suspended') out.push(['error', 'Suspended']);
  const overdue = db.invoices.filter(i => i.orgId === orgId && invoiceStatus(i) === 'overdue');
  if (overdue.length) out.push(['error', `${overdue.length} overdue invoice${overdue.length > 1 ? 's' : ''}`]);
  const failed = db.webhookLogs.filter(l => l.orgId === orgId && l.status === 'failed').length;
  if (failed) out.push(['warning', `${failed} failed deliveries`]);
  const broken = accounts.filter(a => a.orgId === orgId && (a.status === 'error' || a.status === 'expired')).length;
  if (broken) out.push(['warning', `${broken} account${broken > 1 ? 's' : ''} to reconnect`]);
  const sub = db.subscriptions.find(s => s.orgId === orgId);
  if (sub?.status === 'trial') {
    const left = db.system.trialDays - Math.floor((Date.now() - Date.parse(sub.startedAt)) / 86400000);
    if (left <= 7) out.push(['info', left > 0 ? `Trial ends in ${left} days` : 'Trial ended']);
  }
  return out;
}

export default function AdminOverview() {
  const { db, allLeads, orgName } = useApp();
  const navigate = useNavigate();
  const month = monthKey(Date.now());
  const today = dayKey(Date.now());

  const m = useMemo(() => {
    const unpaid = db.invoices.filter(i => invoiceStatus(i) !== 'paid');
    return {
      orgs: db.organizations.length,
      active: db.organizations.filter(o => o.status === 'active').length,
      suspended: db.organizations.filter(o => o.status === 'suspended').length,
      users: db.users.filter(u => !u.platform).length,
      leads: allLeads.length,
      today: allLeads.filter(l => dayKey(l.date) === today).length,
      mrr: mrr(db),
      pending: unpaid.reduce((s, i) => s + i.amount, 0),
      unpaidCount: unpaid.length,
      subs: db.subscriptions.filter(s => ['active', 'past_due'].includes(s.status)).length,
      trials: db.subscriptions.filter(s => s.status === 'trial').length,
      failed: db.webhookLogs.filter(l => l.status === 'failed').length,
    };
  }, [db, allLeads, today]);

  const growth = useMemo(() => monthsBack(8).map((d, i, all) => {
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    return { key: monthKey(d), label: short(d), title: `${d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}${i === all.length - 1 ? ', so far' : ''}`, value: db.organizations.filter(o => Date.parse(o.createdAt) < end).length };
  }), [db.organizations]);

  // Billed revenue per month from invoices; this month is the running estimate, drawn hatched.
  const revenue = useMemo(() => monthsBack(6).map(d => {
    const key = monthKey(d);
    const current = key === month;
    const value = current
      ? db.organizations.filter(o => o.status === 'active').reduce((s, o) => s + (db.subscriptions.find(x => x.orgId === o.id)?.status === 'trial' ? 0 : computeBill(db, o.id, usageFor(allLeads, o.id, key).billable).total), 0)
      : db.invoices.filter(i => i.period === key).reduce((s, i) => s + i.amount, 0);
    return { key, label: short(d), title: `${periodName(key)}${current ? ', estimate so far' : ', invoiced'}`, value: Math.round(value), partial: current };
  }), [db, allLeads, month]);

  const daily = useMemo(() => dailyBuckets(allLeads, 14).map(b => ({ ...b, label: fmtDayMonth(b.date), title: fmtDate(b.date) })), [allLeads]);
  const plans = db.plans.map(p => ({ key: p.id, label: p.name, value: db.subscriptions.filter(s => s.planId === p.id && s.status !== 'cancelled').length, detail: p.active ? '' : '(inactive)' }));
  const usage = db.organizations.map(o => ({ key: o.id, label: o.name, value: usageFor(allLeads, o.id, month).total })).sort((a, b) => b.value - a.value);
  const recentOrgs = [...db.organizations].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5);
  const payments = db.invoices.filter(i => i.paidAt).sort((a, b) => (a.paidAt < b.paidAt ? 1 : -1)).slice(0, 5);
  const failedLogs = db.webhookLogs.filter(l => l.status === 'failed').slice(0, 5);
  const attention = db.organizations.map(o => ({ o, issues: orgIssues(db, o.id, db.accounts) })).filter(x => x.issues.length);
  const more = to => <Link className="link" to={to}>View all</Link>;

  return (
    <>
      <PageHead title="Platform overview" text={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <button className="btn btn-primary" onClick={() => navigate('/admin/organizations?new=1')}>Create organization</button>
      </PageHead>
      <div className="panel kpis" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))' }}>
        <Kpi label="Total organizations" value={m.orgs} detail={`${m.trials} on trial`} onClick={() => navigate('/admin/organizations')} />
        <Kpi label="Active organizations" value={m.active} detail="Collecting leads" onClick={() => navigate('/admin/organizations?status=active')} />
        <Kpi label="Suspended organizations" value={m.suspended} detail={m.suspended ? <span className="down">Collection paused</span> : 'None'} onClick={() => navigate('/admin/organizations?status=suspended')} />
        <Kpi label="Total users" value={m.users} detail="Customer accounts" onClick={() => navigate('/admin/users')} />
        <Kpi label="Total leads" value={num(m.leads)} detail="Last 6 months" />
        <Kpi label="Leads generated today" value={num(m.today)} detail="All organizations" />
        <Kpi label="Monthly recurring revenue" value={inr0(m.mrr)} detail="Plans + add-ons" onClick={() => navigate('/admin/billing')} />
        <Kpi label="Pending payments" value={inr0(m.pending)} detail={plural(m.unpaidCount, 'unpaid invoice')} onClick={() => navigate('/admin/billing?status=unpaid')} />
        <Kpi label="Active subscriptions" value={m.subs} detail="Paying organizations" onClick={() => navigate('/admin/plans')} />
        <Kpi label="Failed webhook deliveries" value={m.failed} detail={m.failed ? <span className="down">Across all organizations</span> : 'All delivered'} onClick={() => navigate('/admin/webhooks?status=failed')} />
      </div>

      <div className="grid g-2">
        <Panel title="Monthly revenue" text="Invoiced amounts; this month is an estimate (hatched)"><BarChart items={revenue} unit="Revenue" format={inr0} label="Monthly revenue" /></Panel>
        <Panel title="Organization growth" text="Total organizations at the end of each month"><LineChart points={growth} unit="Organizations" label="Organizations over time" /></Panel>
      </div>
      <div className="grid g-main">
        <Panel title="Lead generation trend" text="All organizations, last 14 days" action={<PlatformLegend buckets={daily} />}><ColumnChart buckets={daily} every={2} label="Daily leads, all organizations" /></Panel>
        <Panel title="Subscription distribution" text={`${db.subscriptions.length} subscriptions by plan`}><SplitBar parts={plans} /></Panel>
      </div>
      <div className="grid g-main">
        <Panel title="Organization lead usage" text={`Leads collected in ${periodName(month)}`}>{usage.some(u => u.value) ? <RankBars rows={usage} /> : <Empty title="No leads this month" />}</Panel>
        <Panel title="Organizations requiring attention" action={more('/admin/organizations')} flush>
          {!attention.length ? <Empty title="All clear" text="No organization needs attention." /> : attention.map(({ o, issues }) => (
            <button key={o.id} className="li" onClick={() => navigate(`/admin/organizations?org=${o.id}`)}><OrgMark name={o.name} /><span className="stack grow" style={{ gap: 4 }}><span className="strong clip">{o.name}</span><span className="chips">{issues.map(([tone, text]) => <span key={text} className={`pill t-${tone}`}>{text}</span>)}</span></span><AlertTriangle size={16} className="muted" /></button>
          ))}
        </Panel>
      </div>
      <div className="grid g-3">
        <Panel title="Recently registered" action={more('/admin/organizations')} flush>
          {recentOrgs.map(o => <button key={o.id} className="li" onClick={() => navigate(`/admin/organizations?org=${o.id}`)}><OrgMark name={o.name} /><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{o.name}</span><span className="muted small">{o.industry}, {fmtDate(o.createdAt)}</span></span><Pill map={SUB_STATUS} value={db.subscriptions.find(s => s.orgId === o.id)?.status || 'active'} /></button>)}
        </Panel>
        <Panel title="Recent payments" action={more('/admin/billing')} flush>
          {!payments.length ? <Empty title="No payments yet" /> : payments.map(i => <div key={i.id} className="li"><span className="lic t-success"><CircleDollarSign size={15} /></span><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{orgName(i.orgId)}</span><span className="muted small">{i.method}, {relTime(i.paidAt)}</span></span><b className="num">{inr0(i.amount)}</b></div>)}
        </Panel>
        <Panel title="Failed webhook deliveries" action={more('/admin/webhooks?status=failed')} flush>
          {!failedLogs.length ? <Empty title="No failures" text="Every delivery succeeded." /> : failedLogs.map(l => <button key={l.id} className="li" onClick={() => navigate(`/admin/webhooks?status=failed&org=${l.orgId}`)}><span className="lic t-error"><Webhook size={15} /></span><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{l.webhookName}</span><span className="muted small clip">{orgName(l.orgId)}, HTTP {l.httpStatus}, {relTime(l.at)}</span></span><Pill map={DELIVERY_STATUS} value={l.status} /></button>)}
        </Panel>
      </div>
      <Panel title="Recent activity" text="Across the platform" action={more('/admin/activity')} flush>
        {db.activity.slice(0, 8).map(a => <div key={a.id} className="li"><span className={`lic t-${ACT_STATUS[a.status]?.tone ?? 'neutral'}`}><Clock size={15} /></span><span className="stack grow" style={{ gap: 0 }}><span className="clip"><b>{a.action}</b> · {a.target}</span><span className="muted small">{a.userName}{a.orgId ? `, ${orgName(a.orgId)}` : ''}</span></span><span className="muted small">{relTime(a.at)}</span></div>)}
      </Panel>
    </>
  );
}
