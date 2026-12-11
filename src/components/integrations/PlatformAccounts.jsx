import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { ACCOUNT_STATUS, PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { covers, transferStats } from '../../utils/transfer';
import { num, plural } from '../../utils/format';
import { Panel, Pill, PlatformLogo } from '../ui';
import { Paged } from '../table/DataTable';

/** Every account under each platform, with its leads and where they go. */
export default function PlatformAccounts() {
  const { scoped, allLeads, orgName } = useApp();
  const navigate = useNavigate();
  const stats = transferStats(allLeads);
  const of = id => stats[id] || { pending: 0, transferred: 0 };
  return (
    <Panel title="Accounts sending you leads" text="One platform can have many accounts. Leads from all of them are collected here." flush>
      {PLATFORM_KEYS.map(k => {
        const list = scoped.accounts.filter(a => a.platform === k);
        const sum = key => list.reduce((n, a) => n + of(a.id)[key], 0);
        return (
          <details key={k} className="tree-acc" open={k === 'googleAds'}>
            <summary><ChevronRight size={16} className="chev" /><PlatformLogo platform={k} size={24} /><span className="stack grow" style={{ gap: 0 }}><span className="strong">{PLATFORMS[k].name}</span><span className="muted small">{plural(list.length, 'account')}</span></span><span className="small muted num">{num(sum('pending'))} pending, {num(sum('transferred'))} transferred</span></summary>
            {list.length ? <Paged rows={list} noun="accounts">{page => (<div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Account</th><th>Organization</th><th>Status</th><th>Sends to</th><th className="r">Pending</th><th className="r">Transferred</th></tr></thead>
              <tbody>{page.map(a => {
                const to = scoped.integrations.filter(i => i.enabled && covers(i, { orgId: a.orgId, accountId: a.id })).map(i => i.name).join(', ');
                return <tr key={a.id}>
                  <td className="strong" title={a.name}>{a.name}</td><td>{orgName(a.orgId)}</td><td><Pill map={ACCOUNT_STATUS} value={a.status} /></td><td title={to} className={to ? '' : 'muted'}>{to || 'CSV only'}</td>
                  <td className="r"><Link className="link" to={`/leads?account=${a.id}&transfer=pending`}>{num(of(a.id).pending)}</Link></td><td className="r"><Link className="link" to={`/leads?account=${a.id}&transfer=transferred`}>{num(of(a.id).transferred)}</Link></td>
                </tr>;
              })}</tbody>
            </table></div>)}</Paged> : null}
            <div style={{ padding: '10px 18px 14px' }}><button className="btn btn-secondary btn-sm" onClick={() => navigate(`/accounts?connect=${k}`)}><Plus size={14} />{list.length ? 'Add another' : 'Connect a'} {PLATFORMS[k].name} account</button></div>
          </details>
        );
      })}
    </Panel>
  );
}
