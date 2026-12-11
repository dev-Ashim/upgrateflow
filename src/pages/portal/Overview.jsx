import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Building2, Clock, CreditCard, Download, PlugZap, RefreshCw, Unplug, Users, Webhook, Workflow } from 'lucide-react';
import { ACCOUNT_STATUS, LEAD_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { dailyBuckets, monthlyBuckets, summarize } from '../../utils/metrics';
import { fmtDate, fmtDayMonth, relTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { ColumnChart, LineChart, PlatformLegend, PlatformSplit } from '../../components/charts';
import LeadFlow from '../../components/integrations/LeadFlow';
import { Paged } from '../../components/table/DataTable';
import { Empty, Kpi, PageHead, Panel, Pill, PlatformLogo } from '../../components/ui';

const ICON = { Accounts: [PlugZap, 't-success'], Webhooks: [Webhook, 't-info'], Exports: [Download, 't-info'], Leads: [RefreshCw, 't-success'], Users: [Users, 't-neutral'], Billing: [CreditCard, 't-gold'], Integrations: [Workflow, 't-info'], Organizations: [Building2, 't-neutral'], Roles: [Clock, 't-neutral'], Auth: [Unplug, 't-neutral'], Settings: [AlertTriangle, 't-neutral'] };

export default function Overview() {
  const { scope, scoped, orgName, can } = useApp();
  const navigate = useNavigate();
  const { leads, accounts } = scoped;
  const m = useMemo(() => summarize(leads, accounts), [leads, accounts]);
  const daily = useMemo(() => dailyBuckets(leads, 14).map(b => ({ ...b, label: fmtDayMonth(b.date), title: fmtDate(b.date) })), [leads]);
  const monthly = useMemo(() => monthlyBuckets(leads, 6).map((b, i) => ({ key: b.key, value: b.leads.length, label: `${b.date.toLocaleDateString('en-IN', { month: 'short' })}${i === 5 ? ' so far' : ''}`, title: `${b.date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}${i === 5 ? ', so far' : ''}` })), [leads]);
  const rank = { error: 0, expired: 1, inactive: 2, active: 3 };
  const health = [...accounts].sort((a, b) => rank[a.status] - rank[b.status]).slice(0, 6);
  const latest = [...accounts].filter(a => a.status === 'active').sort((a, b) => (a.lastSync < b.lastSync ? 1 : -1)).slice(0, 5);
  const diff = m.today - m.yesterday;
  const more = (to, text = 'View all') => <Link className="link" to={to}>{text}</Link>;

  if (!accounts.length && !leads.length) {
    return <><PageHead title="Overview" /><section className="panel"><Empty title={`${orgName(scope)} has no accounts yet`} text="Connect an advertising account to start collecting leads.">{can('accounts.connect') ? <button className="btn btn-primary" onClick={() => navigate('/accounts')}>Connect an account</button> : null}</Empty></section></>;
  }

  return (
    <>
      <PageHead title={orgName(scope)} text={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        {can('accounts.connect') ? <button className="btn btn-primary" onClick={() => navigate('/accounts')}>Connect account</button> : null}
      </PageHead>

      <Panel title="Today’s lead flow" text="Received from your ads, then delivered to your systems" action={more('/integrations', 'Manage integrations')} flush><LeadFlow /></Panel>
      <div style={{ height: 16 }} />

      <div className="panel kpis">
        <Kpi label="Total leads" value={num(m.total)} detail="Last 6 months" onClick={() => navigate('/leads')} />
        <Kpi label="Today’s leads" value={num(m.today)} detail={diff === 0 ? 'Same as yesterday' : <span className={diff > 0 ? 'up' : 'down'}>{Math.abs(diff)} {diff > 0 ? 'more' : 'fewer'} than yesterday</span>} onClick={() => navigate('/leads?range=today')} />
        <Kpi label="Yesterday’s leads" value={num(m.yesterday)} detail="Full day" onClick={() => navigate('/leads?range=yesterday')} />
        <Kpi label="Connected accounts" value={m.connected} detail={`Across ${plural(new Set(accounts.map(a => a.platform)).size, 'platform')}`} onClick={() => navigate('/accounts')} />
        <Kpi label="Active accounts" value={m.active} detail="Collecting leads" onClick={() => navigate('/accounts?status=active')} />
        <Kpi label="Failed connections" value={m.failed} detail={m.failed ? <span className="down">Need to be reconnected</span> : 'All working'} onClick={() => navigate('/accounts')} />
      </div>

      <div className="grid g-main">
        <Panel title="Daily leads" text="Last 14 days" action={<PlatformLegend buckets={daily} />}><ColumnChart buckets={daily} every={2} label="Daily leads, last 14 days" /></Panel>
        <Panel title="Leads by platform" text="Last 6 months"><PlatformSplit counts={m.byPlatform} /></Panel>
      </div>
      <div className="grid g-main">
        <Panel title="Recent leads" action={more('/leads')} flush>
          <div className="only-d"><Paged rows={leads} noun="leads">{page => <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Customer</th><th>Platform</th><th>Organization</th><th>Received</th><th>Status</th></tr></thead>
            <tbody>{page.map(l => <tr key={l.id} className="click" onClick={() => navigate(`/leads?lead=${l.id}`)}><td><Link to={`/leads?lead=${l.id}`} className="strong">{l.name}</Link></td><td><span className="row"><PlatformLogo platform={l.platform} /><span className="clip">{l.accountName}</span></span></td><td>{orgName(l.orgId)}</td><td className="muted">{relTime(l.date)}</td><td><Pill map={LEAD_STATUS} value={l.status} /></td></tr>)}</tbody></table></div>}</Paged></div>
          <div className="only-m">{leads.slice(0, 5).map(l => <button key={l.id} className="li" onClick={() => navigate(`/leads?lead=${l.id}`)}><PlatformLogo platform={l.platform} size={20} /><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{l.name}</span><span className="muted small">{relTime(l.date)}</span></span><Pill map={LEAD_STATUS} value={l.status} /></button>)}</div>
        </Panel>
        <Panel title="Account health" text={`${m.active} of ${m.connected} active`} action={more('/accounts')} flush>
          {health.map(a => <button key={a.id} className="li" onClick={() => navigate(`/accounts?account=${a.id}`)}><PlatformLogo platform={a.platform} size={20} /><span className="grow clip">{a.name}</span><Pill map={ACCOUNT_STATUS} value={a.status} /></button>)}
        </Panel>
      </div>
      <div className="grid g-main">
        <Panel title="Monthly trend" text="Dashed line: this month is not finished"><LineChart points={monthly} partial label="Leads per month" /></Panel>
        <Panel title="Latest syncs" flush>
          {latest.length ? latest.map(a => <div key={a.id} className="li"><PlatformLogo platform={a.platform} size={20} /><span className="grow clip">{a.name}</span><span className="muted small">{relTime(a.lastSync)}</span></div>) : <Empty title="Nothing syncing" text="No account is active here." />}
        </Panel>
      </div>
      <div className="grid g-2">
        <Panel title="Recent activity" text={orgName(scope)} action={can('activity.view') ? more('/activity') : null} flush>
          {!scoped.activity.length ? <Empty title="No activity yet" text="Changes in this organization will be listed here." /> : scoped.activity.slice(0, 5).map(a => { const [Icon, tone] = ICON[a.module] || ICON.Accounts; return <div key={a.id} className="li"><span className={`lic ${a.status === 'failed' ? 't-error' : a.status === 'warning' ? 't-warning' : tone}`}><Icon size={15} /></span><span className="grow clip"><b>{a.action}</b> · {a.target} <span className="muted small">{a.userName}</span></span><span className="muted small">{relTime(a.at)}</span></div>; })}
        </Panel>
        <Panel title="Recent exports" text={orgName(scope)} action={can('leads.export') ? more('/exports') : null} flush>
          {!scoped.exports.length ? <Empty title="No exports yet" text="CSV downloads appear here." /> : scoped.exports.slice(0, 5).map(e => <div key={e.id} className="li"><span className="lic t-info"><Download size={15} /></span><span className="stack grow" style={{ gap: 0 }}><span className="clip">{e.name}</span><span className="muted small">{plural(e.count, 'lead')} by {e.by}</span></span><span className="muted small">{relTime(e.at)}</span></div>)}
        </Panel>
      </div>
    </>
  );
}
