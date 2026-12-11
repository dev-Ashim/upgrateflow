import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { dailyBuckets, filterLeads, monthlyBuckets, weeklyBuckets } from '../../utils/metrics';
import { addDays, dayKey, fmtDate, fmtDayMonth } from '../../utils/dates';
import { downloadText } from '../../utils/csv';
import { num, pct } from '../../utils/format';
import ExportHistory from '../../components/ExportHistory';
import { ColumnChart, PlatformLegend } from '../../components/charts';
import { Empty, Kpi, PageHead, Panel, PlatformLogo, Segment, Select } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

const TABS = [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['platform', 'By platform'], ['account', 'By account'], ['exports', 'Export history']];
const measure = leads => {
  const duplicates = leads.filter(l => l.duplicate).length;
  return { collected: leads.length, duplicates, processed: leads.length - duplicates, converted: leads.filter(l => l.status === 'converted').length };
};

export default function Reports() {
  const { scoped, db, scope, orgName, toast, features } = useApp();
  // Per-account reports are an advanced report: Business plan or the Advanced Reports add-on.
  const advanced = features.has('advanced_reports');
  const tabs = TABS.filter(([k]) => advanced || k !== 'account');
  const [tab, setTab] = useState('daily');
  const [range, setRange] = useState('last30');
  const timed = ['daily', 'weekly', 'monthly'].includes(tab);
  const { leads, accounts } = scoped;

  const groups = useMemo(() => {
    if (tab === 'daily') return dailyBuckets(leads, 14).map(b => ({ ...b, label: fmtDayMonth(b.date), title: fmtDate(b.date) }));
    if (tab === 'weekly') return weeklyBuckets(leads, 12).map(b => ({ ...b, label: fmtDayMonth(b.date), title: `${fmtDayMonth(b.date)} to ${fmtDayMonth(addDays(b.date, 6))}` }));
    if (tab === 'monthly') return monthlyBuckets(leads, 6).map(b => ({ ...b, label: b.date.toLocaleDateString('en-IN', { month: 'short' }), title: b.date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }));
    const inPeriod = filterLeads(leads, { range });
    const by = {};
    const keyOf = l => (tab === 'platform' ? l.platform : tab === 'account' ? l.accountId : l.orgId);
    for (const l of inPeriod) (by[keyOf(l)] ??= []).push(l);
    const base = tab === 'platform' ? PLATFORM_KEYS.map(k => ({ key: k, title: PLATFORMS[k].name, platform: k }))
      : tab === 'account' ? accounts.map(a => ({ key: a.id, title: a.name, platform: a.platform }))
        : db.organizations.filter(o => o.id === scope).map(o => ({ key: o.id, title: o.name }));
    // An account that moved to another organization still keeps its earlier leads in this report.
    const known = new Set(base.map(b => b.key));
    const extra = Object.keys(by).filter(k => !known.has(k)).map(k => ({ key: k, title: by[k][0].accountName, platform: by[k][0].platform }));
    return [...base, ...extra].map(b => ({ ...b, leads: by[b.key] || [] })).sort((a, b) => b.leads.length - a.leads.length);
  }, [tab, range, leads, accounts, db.organizations, scope]);

  const total = measure(groups.flatMap(g => g.leads));
  const rows = (timed ? [...groups].reverse() : groups).map(g => ({ ...g, m: measure(g.leads) }));
  const top = Math.max(...rows.map(r => r.m.collected), 1);
  const heading = { daily: 'Day', weekly: 'Week', monthly: 'Month', platform: 'Platform', account: 'Account', org: 'Organization' }[tab];
  const download = () => {
    const lines = [[heading, 'Collected', 'Duplicates', 'Processed', 'Converted'], ...rows.map(r => [r.title, r.m.collected, r.m.duplicates, r.m.processed, r.m.converted])];
    downloadText(`report-${tab}-${dayKey(Date.now())}.csv`, lines.map(l => l.map(c => `"${String(c).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`).join(',')).join('\r\n'));
    toast('Report downloaded.');
  };

  return (
    <>
      <PageHead title="Reports" text={`How many leads were collected and processed for ${orgName(scope)}.`}>{tab !== 'exports' ? <button className="btn btn-secondary" onClick={download}><Download size={15} />Download report</button> : null}</PageHead>
      {!advanced ? <p className="muted small" style={{ marginBottom: 10 }}>Per-account reports are part of Advanced reports (Business plan or the Advanced Reports add-on).</p> : null}
      <div className="row wrap between" style={{ marginBottom: 16 }}><Segment label="Report" value={tab} onChange={setTab} options={tabs} />{!timed && tab !== 'exports' ? <div style={{ width: 160 }}><Select label="Period" value={range} onChange={setRange} options={[['today', 'Today'], ['last7', 'Last 7 days'], ['last30', 'Last 30 days'], ['month', 'This month'], ['all', 'All time']]} /></div> : null}</div>
      {tab === 'exports' ? <ExportHistory /> : <>
        <div className="panel kpis k4"><Kpi label="Leads collected" value={num(total.collected)} /><Kpi label="Leads processed" value={num(total.processed)} detail="Collected, minus duplicates" /><Kpi label="Duplicates found" value={num(total.duplicates)} detail="Not billed" /><Kpi label="Converted" value={num(total.converted)} detail={`${pct(total.converted, total.collected)} of collected`} /></div>
        {timed ? <div style={{ marginBottom: 16 }}><Panel title="Leads collected" text={{ daily: 'Last 14 days', weekly: 'Last 12 weeks, starting Monday', monthly: 'Last 6 months' }[tab]} action={<PlatformLegend buckets={groups} />}><ColumnChart buckets={groups} height={240} every={tab === 'monthly' ? 1 : 2} label="Leads collected" /></Panel></div> : null}
        <section className="panel">{!rows.length ? <Empty title="Nothing to report" text="Connect an account to see numbers here." /> : <Paged rows={rows} noun="rows">{page => (<div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{heading}</th>{!timed ? <th style={{ width: '22%' }} className="only-d">Share</th> : null}<th className="r">Collected</th><th className="r">Duplicates</th><th className="r">Processed</th><th className="r">Converted</th><th className="r">Conversion</th></tr></thead>
          <tbody>{page.map(r => <tr key={r.key}><td className="strong"><span className="row">{r.platform ? <PlatformLogo platform={r.platform} /> : null}<span className="clip">{r.title}</span></span></td>{!timed ? <td className="only-d"><div className="meter"><i style={{ width: `${(r.m.collected / top) * 100}%` }} /></div></td> : null}<td className="r">{num(r.m.collected)}</td><td className="r">{num(r.m.duplicates)}</td><td className="r">{num(r.m.processed)}</td><td className="r">{num(r.m.converted)}</td><td className="r">{pct(r.m.converted, r.m.collected)}</td></tr>)}</tbody>
          <tfoot><tr><td>Total</td>{!timed ? <td className="only-d" /> : null}<td className="r">{num(total.collected)}</td><td className="r">{num(total.duplicates)}</td><td className="r">{num(total.processed)}</td><td className="r">{num(total.converted)}</td><td className="r">{pct(total.converted, total.collected)}</td></tr></tfoot>
        </table></div>)}</Paged>}</section>
      </>}
    </>
  );
}
