import { Link } from 'react-router-dom';
import { PLATFORMS, PLATFORM_KEYS, brand } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { countByPlatform, summarize } from '../../utils/metrics';
import { dayKey } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { PlatformLogo } from '../ui';

function Links({ from, to, on }) {
  const y = (i, n) => ((i + 0.5) / n) * 100;
  const n = Math.max(from, to);
  return (
    <div className="flow-link"><svg className="flow-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const a = from === 1 ? 50 : y(i, from);
        const b = to === 1 ? 50 : y(i, to);
        return <path key={i} className={on[i] ? 'run' : ''} d={`M0 ${a} C50 ${a} 50 ${b} 100 ${b}`} />;
      })}
    </svg></div>
  );
}

/** Today's journey: advertising platforms, then this product, then the customer's CRM or ERP. */
export default function LeadFlow() {
  const { scoped } = useApp();
  const { todayLeads } = summarize(scoped.leads, scoped.accounts);
  const by = countByPlatform(todayLeads);
  const today = dayKey(Date.now());
  const used = PLATFORM_KEYS.filter(k => by[k] || scoped.accounts.some(a => a.platform === k));
  const keys = used.length ? used : PLATFORM_KEYS;
  const list = scoped.integrations.slice(0, 4);
  const delivered = id => scoped.logs.filter(l => l.integrationId === id && l.status === 'delivered' && dayKey(l.at) === today).length;
  return (
    <div className="flow">
      <div className="flow-col">{keys.map(k => <div key={k} className={`flow-node ${by[k] ? '' : 'off'}`}><PlatformLogo platform={k} size={20} /><span className="stack" style={{ gap: 0 }}><span className="clip">{PLATFORMS[k].name}</span><span className="muted small clip">{plural(scoped.accounts.filter(a => a.platform === k).length, 'account')}</span></span><b className="num">{num(by[k])}</b></div>)}</div>
      <Links from={keys.length} to={1} on={keys.map(k => by[k] > 0)} />
      <div className="flow-hub"><span className="small">Collected in {brand.name}</span><span className="big num">{num(todayLeads.length)}</span><span className="small">leads today</span><Link to="/leads?transfer=pending&range=today" className="small" style={{ textDecoration: 'underline', textUnderlineOffset: 3, marginTop: 6 }}>{num(todayLeads.filter(l => !l.transfer).length)} pending transfer</Link></div>
      <Links from={1} to={Math.max(1, list.length)} on={list.map(i => i.enabled)} />
      <div className="flow-col">{list.length ? list.map(i => <div key={i.id} className={`flow-node ${i.enabled ? '' : 'off'}`}><span className="clip">{i.name}</span><b className="num" title="Delivered today">{i.enabled ? num(delivered(i.id)) : <span className="small muted">Off</span>}</b></div>) : <div className="flow-node off">No CRM or ERP connected</div>}</div>
    </div>
  );
}
