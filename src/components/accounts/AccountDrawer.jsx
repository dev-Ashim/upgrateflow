import { Link } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
import { ACCOUNT_STATUS, PLATFORMS } from '../../config/brand';
import { accountIssue } from '../../data/mockAccounts';
import { useApp } from '../../context/useApp';
import { accountStats } from '../../utils/metrics';
import { fmtDate, fmtDateTime } from '../../utils/dates';
import { num } from '../../utils/format';
import { Overlay, Pill, PlatformName, Select } from '../ui';

export default function AccountDrawer({ account, onClose, onReconnect, onDisconnect }) {
  const { myOrgs, allLeads, setAccount, sync, syncing, toast, can } = useApp();
  const s = accountStats(allLeads)[account.id] || { today: 0, yesterday: 0, total: 0 };
  const busy = syncing[account.id];
  const live = account.status === 'active';
  return (
    <Overlay title={account.name} subtitle={<PlatformName platform={account.platform} />} onClose={onClose} footer={<>
      {account.status !== 'inactive' && can('accounts.disconnect') ? <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={() => onDisconnect(account)}>Disconnect</button> : null}
      {live ? <button className="btn btn-primary" disabled={busy} onClick={() => sync([account.id])}>{busy ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}{busy ? 'Syncing' : 'Sync now'}</button> : can('accounts.connect') ? <button className="btn btn-primary" onClick={() => onReconnect(account)}>Reconnect</button> : null}
    </>}>
      <div className="sec">
        <div className="row" style={{ marginBottom: 14 }}><Pill map={ACCOUNT_STATUS} value={account.status} />{!live ? <span className="muted small">{accountIssue(account.status)}</span> : null}</div>
        <dl className="kv" style={{ margin: 0 }}>
          <dt>Account ID</dt><dd>{account.externalId}</dd><dt>Type</dt><dd>{PLATFORMS[account.platform].name} {PLATFORMS[account.platform].accountNoun}</dd>
          <dt>Connected on</dt><dd>{fmtDate(account.connectedAt)}</dd><dt>Last sync</dt><dd>{fmtDateTime(account.lastSync)}</dd>
        </dl>
      </div>
      <div className="sec"><h3>Leads</h3>
        <div className="kpis panel" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 10 }}>
          {[['Today', s.today], ['Yesterday', s.yesterday], ['Total', s.total]].map(([k, v]) => <div key={k} className="kpi"><div className="k">{k}</div><div className="v num">{num(v)}</div></div>)}
        </div>
        <Link className="link" to={`/leads?account=${account.id}`}>View these leads</Link>
      </div>
      <div className="sec"><h3>Organization</h3>
        <Select label="Organization" disabled={!can('accounts.connect')} value={account.orgId} onChange={v => { setAccount(account.id, { orgId: v }); toast('Account moved. New leads will be filed there.'); }} options={myOrgs.map(o => [o.id, o.name])} />
        <p className="muted small" style={{ marginTop: 6 }}>Leads already collected stay with the organization they came in under.</p>
      </div>
      <div className="sec"><h3>Pages and lead forms</h3>
        {account.sources.map(p => <div key={p.id} style={{ marginBottom: 10 }}><div className="strong">{p.name}</div>{p.forms.map(f => <div key={f.id} className="row between muted" style={{ padding: '4px 0' }}><span className="clip">{f.name}, {f.campaign}</span><span className="small">{f.monitored ? 'Collecting' : 'Off'}</span></div>)}</div>)}
        <Link className="link" to={`/sources?account=${account.id}`}>Manage lead sources</Link>
      </div>
    </Overlay>
  );
}
