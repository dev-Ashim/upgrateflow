import { useMemo } from 'react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { countByPlatform, monthlyBuckets } from '../../utils/metrics';
import { fmtDate } from '../../utils/dates';
import { inr, num } from '../../utils/format';
import { Field, Kpi, PageHead, Panel, PlatformLogo, Segment, Sim } from '../../components/ui';

export default function Billing() {
  const { db, allLeads, patch } = useApp();
  const { rate, maintenance } = db.billing;
  const set = part => patch(s => ({ billing: { ...s.billing, ...part } }));
  const months = useMemo(() => monthlyBuckets(allLeads, 4).map(b => {
    const billable = b.leads.filter(l => !l.duplicate);
    return { ...b, billable, name: b.date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) };
  }), [allLeads]);
  const now = months[months.length - 1];
  const usage = now.billable.length * rate;
  const by = countByPlatform(now.billable);
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return (
    <>
      <PageHead title="Usage & billing" text="Connecting accounts is free. You pay a monthly maintenance fee and a small amount for each lead processed."><Sim>Sample pricing, no payments</Sim></PageHead>
      <div className="panel kpis">
        <Kpi label="Billing period" value={now.date.toLocaleDateString('en-IN', { month: 'short' })} detail={`Until ${fmtDate(end)}`} />
        <Kpi label="Total leads processed" value={num(now.leads.length)} detail="This period" />
        <Kpi label="Billable leads" value={num(now.billable.length)} detail={`${num(now.leads.length - now.billable.length)} duplicates not billed`} />
        <Kpi label="Rate per lead" value={inr(rate)} detail="Configurable" />
        <Kpi label="Usage charges" value={inr(usage)} detail="Estimated so far" />
        <Kpi label="Maintenance fee" value={inr(maintenance, 0)} detail="Per month" />
      </div>
      <div className="grid g-2">
        <Panel title={`Estimate for ${now.name}`} text="All organizations, up to now">
          {PLATFORM_KEYS.filter(k => by[k]).map(k => <div key={k} className="bill-line"><span className="row"><PlatformLogo platform={k} />{PLATFORMS[k].name}: {num(by[k])} leads × {inr(rate)}</span><span className="num">{inr(by[k] * rate)}</span></div>)}
          <div className="bill-line"><span>Monthly maintenance</span><span className="num">{inr(maintenance)}</span></div>
          <div className="bill-line"><span>Connected accounts ({db.accounts.length})</span><span>Free</span></div>
          <div className="bill-line total"><span>Estimated total</span><span className="num">{inr(usage + maintenance)}</span></div>
        </Panel>
        <Panel title="Try different pricing" text="Final prices are not decided. Change these to see the effect.">
          <div className="fld"><span className="lbl">Rate per processed lead</span><Segment label="Rate per lead" value={[0.5, 1].includes(rate) ? rate : 'x'} onChange={v => v !== 'x' && set({ rate: v })} options={[[0.5, '₹0.50'], [1, '₹1.00'], ...([0.5, 1].includes(rate) ? [] : [['x', inr(rate)]])]} /></div>
          <div className="cols-2">
            <Field label="Custom rate (₹)"><input className="inp" type="number" min="0" step="0.05" value={rate} onChange={e => set({ rate: Math.max(0, Number(e.target.value) || 0) })} /></Field>
            <Field label="Monthly maintenance (₹)"><input className="inp" type="number" min="0" step="100" value={maintenance} onChange={e => set({ maintenance: Math.max(0, Number(e.target.value) || 0) })} /></Field>
          </div>
          <div className="sec"><h3>What counts as a billable lead</h3><p className="muted">Each new lead collected from a connected account counts once. Duplicates of the same person on the same account are free, and so are exports, repeat downloads and delivery retries.</p></div>
        </Panel>
      </div>
      <div className="grid g-2">
        <Panel title="By organization" text={now.name} flush><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Organization</th><th className="r">Billable leads</th><th className="r">Usage</th></tr></thead><tbody>{db.organizations.map(o => { const n = now.billable.filter(l => l.orgId === o.id).length; return <tr key={o.id}><td className="strong">{o.name}</td><td className="r">{num(n)}</td><td className="r">{inr(n * rate)}</td></tr>; })}</tbody></table></div></Panel>
        <Panel title="Earlier months" text="Recalculated with the sample prices above" flush><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Month</th><th className="r">Billable leads</th><th className="r">Estimated total</th></tr></thead><tbody>{months.slice(0, -1).reverse().map(m => <tr key={m.key}><td className="strong">{m.name}</td><td className="r">{num(m.billable.length)}</td><td className="r">{inr(m.billable.length * rate + maintenance)}</td></tr>)}</tbody></table></div></Panel>
      </div>
    </>
  );
}
