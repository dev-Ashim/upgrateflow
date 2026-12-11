import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Loader2, MoreHorizontal, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { ACCOUNT_STATUS, PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { accountIssue } from '../../data/mockAccounts';
import { useApp } from '../../context/useApp';
import { accountStats } from '../../utils/metrics';
import { relTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import AccountDrawer from '../../components/accounts/AccountDrawer';
import ConnectWizard from '../../components/accounts/ConnectWizard';
import { Confirm, Empty, Menu, Overlay, PageHead, Pill, PlatformLogo, SearchBox, Select, Sim, platformOptions } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

function ReconnectDialog({ account, onClose }) {
  const { reconnect } = useApp();
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true);
    setTimeout(() => { reconnect(account); onClose(); }, 1200);
  };
  return (
    <Overlay size="sm" title={`Reconnect ${account.name}`} subtitle={<Sim>Simulated connection</Sim>} onClose={busy ? () => {} : onClose} footer={<>
      <button className="btn btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={busy} onClick={go}>{busy ? <Loader2 size={15} className="spin" /> : null}{busy ? 'Reconnecting' : 'Allow demo access'}</button>
    </>}>
      <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}><PlatformLogo platform={account.platform} size={34} /><div><p className="strong">{accountIssue(account.status)}</p><p className="muted" style={{ marginTop: 6 }}>Your forms, campaigns and past leads stay as they are. Leads missed while it was disconnected will be collected.</p></div></div>
      <p className="muted small row" style={{ marginTop: 18 }}><ShieldCheck size={16} />The live product will open {PLATFORMS[account.platform].name}’s own secure sign-in here.</p>
    </Overlay>
  );
}

export default function Accounts() {
  const [params] = useSearchParams();
  return <AccountsPage key={params.toString()} params={params} />;
}

function AccountsPage({ params }) {
  const { db, scoped, orgName, sync, syncing, disconnect, allLeads, can } = useApp();
  const navigate = useNavigate();
  const [platform, setPlatform] = useState('all');
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [q, setQ] = useState('');
  const [wizard, setWizard] = useState(params.get('connect'));
  const [openId, setOpenId] = useState(params.get('account'));
  const [fix, setFix] = useState(null);
  const [drop, setDrop] = useState(null);

  const stats = useMemo(() => accountStats(allLeads), [allLeads]);
  const { accounts } = scoped;
  const rows = accounts.filter(a => (platform === 'all' || a.platform === platform) && (status === 'all' || a.status === status) && a.name.toLowerCase().includes(q.trim().toLowerCase()));
  const problems = accounts.filter(a => a.status === 'expired' || a.status === 'error');
  const open = scoped.accounts.find(a => a.id === openId);
  const platforms = PLATFORM_KEYS.filter(k => db.connectors[k]?.enabled !== false);
  const syncAny = Object.keys(syncing).length > 0;
  const clear = () => { setPlatform('all'); setStatus('all'); setQ(''); };

  const actions = a => (
    <div className="row" style={{ justifyContent: 'flex-end' }}>
      {a.status === 'active'
        ? <button className="btn btn-secondary btn-sm" disabled={syncing[a.id]} onClick={() => sync([a.id])}>{syncing[a.id] ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}{syncing[a.id] ? 'Syncing' : 'Sync now'}</button>
        : can('accounts.connect') ? <button className="btn btn-primary btn-sm" onClick={() => setFix(a)}>Reconnect</button> : null}
      <button className="btn btn-ghost btn-sm" onClick={() => setOpenId(a.id)}>Details</button>
    </div>
  );

  return (
    <>
      <PageHead title="Connected accounts" text="Connect as many advertising accounts as you need and see which ones are bringing in leads.">
        <button className="btn btn-secondary" disabled={syncAny} onClick={() => sync(accounts.map(a => a.id))}>{syncAny ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}Sync all</button>
        {can('accounts.connect') ? <Menu width={230} trigger={p => <button className="btn btn-primary" {...p}><Plus size={16} />Connect account</button>}>
          {close => platforms.map(k => <button key={k} className="pop-item" onClick={() => { close(); setWizard(k); }}><PlatformLogo platform={k} size={20} />{PLATFORMS[k].name}</button>)}
        </Menu> : null}
      </PageHead>

      {problems.length && can('accounts.connect') ? (
        <div className="banner t-warning"><AlertTriangle size={18} /><span className="grow"><b>{plural(problems.length, 'account needs', 'accounts need')} to be reconnected.</b> New leads from {problems.length === 1 ? 'it' : 'them'} are not being collected.</span><button className="btn btn-secondary btn-sm" onClick={() => setFix(problems[0])}>Reconnect {problems[0].name}</button></div>
      ) : null}

      <div className="plat-cards">
        {PLATFORM_KEYS.map(k => {
          const list = accounts.filter(a => a.platform === k);
          const bad = list.filter(a => a.status === 'expired' || a.status === 'error').length;
          return (
            <div key={k} className="panel plat-card">
              <div className="row" style={{ gap: 12 }}><PlatformLogo platform={k} size={34} /><div className="grow"><h2 style={{ fontSize: 16 }}>{PLATFORMS[k].name}</h2><div className="muted small">{plural(list.length, 'connected account')}</div></div>
                <span className={`pill ${!list.length ? 't-neutral' : bad ? 't-warning' : 't-success'}`}>{!list.length ? 'Not connected' : bad ? `${bad} need attention` : 'All working'}</span></div>
              <div className="row">{can('accounts.connect') ? <button className="btn btn-primary btn-sm" disabled={!platforms.includes(k)} title={platforms.includes(k) ? undefined : 'Turned off by UpgrateFlow'} onClick={() => setWizard(k)}><Plus size={14} />Connect account</button> : null}<button className="btn btn-secondary btn-sm" disabled={!list.length} onClick={() => { setPlatform(k); document.getElementById('account-list')?.scrollIntoView({ behavior: 'smooth' }); }}>Manage accounts</button></div>
            </div>
          );
        })}
      </div>

      <section className="panel" id="account-list" style={{ scrollMarginTop: 76 }}>
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search accounts" />
          <Select label="Platform" value={platform} onChange={setPlatform} options={platformOptions()} />
          <Select label="Status" value={status} onChange={setStatus} options={[['all', 'All statuses'], ...Object.entries(ACCOUNT_STATUS).map(([k, v]) => [k, v.label])]} />
          <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'account')}</span>
        </div>
        {!rows.length ? <Empty title="No accounts found" text={accounts.length ? 'Try a different search or filter.' : 'Connect an account to start collecting leads.'}>{accounts.length ? <button className="btn btn-secondary" onClick={clear}>Clear filters</button> : null}</Empty> : <>
          <Paged rows={rows} noun="accounts">{page => (<div className="tbl-wrap only-d"><table className="tbl">
            <thead><tr><th>Account</th><th>Organization</th><th>Status</th><th>Last sync</th><th className="r">Today</th><th className="r">Yesterday</th><th className="r">Total</th><th /><th /></tr></thead>
            <tbody>{page.map(a => {
              const s = stats[a.id] || { today: 0, yesterday: 0, total: 0 };
              return <tr key={a.id}>
                <td><span className="row"><PlatformLogo platform={a.platform} size={20} /><span className="clip strong" title={a.name}>{a.name}</span></span></td><td>{orgName(a.orgId)}</td>
                <td title={accountIssue(a.status)}><Pill map={ACCOUNT_STATUS} value={a.status} /></td><td className="muted">{relTime(a.lastSync)}</td>
                <td className="r">{s.today}</td><td className="r">{s.yesterday}</td><td className="r">{num(s.total)}</td><td style={{ maxWidth: 'none' }}>{actions(a)}</td>
                <td style={{ overflow: 'visible' }}><Menu floating width={190} trigger={p => <button className="ibtn" aria-label={`More actions for ${a.name}`} {...p}><MoreHorizontal size={17} /></button>}>{close => <>
                  <button className="pop-item" onClick={() => navigate(`/sources?account=${a.id}`)}>View lead sources</button>
                  <button className="pop-item" onClick={() => navigate(`/leads?account=${a.id}`)}>View leads</button>
                  {can('accounts.connect') ? <button className="pop-item" onClick={() => { close(); setFix(a); }}>Reconnect</button> : null}
                  {a.status !== 'inactive' && can('accounts.disconnect') ? <button className="pop-item danger" onClick={() => { close(); setDrop(a); }}>Disconnect</button> : null}
                </>}</Menu></td>
              </tr>;
            })}</tbody>
          </table></div>)}</Paged>
          <div className="only-m">{rows.map(a => {
            const s = stats[a.id] || { today: 0, yesterday: 0, total: 0 };
            return <div key={a.id} className="lead-item" style={{ flexDirection: 'column' }}>
              <div className="row" style={{ width: '100%' }}><PlatformLogo platform={a.platform} size={22} /><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{a.name}</span><span className="muted small">{orgName(a.orgId)}</span></span><Pill map={ACCOUNT_STATUS} value={a.status} /></div>
              <div className="muted small">Today {s.today}, yesterday {s.yesterday}, total {num(s.total)}. Synced {relTime(a.lastSync)}.</div>{actions(a)}
            </div>;
          })}</div>
        </>}
      </section>

      {wizard && PLATFORMS[wizard] ? <ConnectWizard platform={wizard} onClose={() => setWizard(null)} /> : null}
      {open ? <AccountDrawer account={open} onClose={() => setOpenId(null)} onReconnect={setFix} onDisconnect={setDrop} /> : null}
      {fix ? <ReconnectDialog account={fix} onClose={() => setFix(null)} /> : null}
      {drop ? <Confirm title={`Disconnect ${drop.name}?`} text="We will stop collecting new leads from this account. Leads you already have are kept, and you can reconnect at any time." action="Disconnect" onConfirm={() => { disconnect(drop); setOpenId(null); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
