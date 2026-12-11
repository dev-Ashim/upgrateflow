import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Pencil, Plus } from 'lucide-react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { dayKey } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { PageHead, PlatformLogo } from '../../components/ui';
import CreateOrgDrawer, { blankOrg } from '../../components/org/CreateOrgDrawer';

const EDIT_ROLES = new Set(['role_owner', 'role_admin']);

export default function Organizations() {
  const { db, allLeads, me, myOrgs, scope, switchOrganization } = useApp();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(null);
  const counts = useMemo(() => {
    const today = dayKey(Date.now());
    const out = {};
    for (const l of allLeads) { const c = (out[l.orgId] ??= { total: 0, today: 0 }); c.total += 1; if (dayKey(l.date) === today) c.today += 1; }
    return out;
  }, [allLeads]);
  const open = (id, to) => { if (id !== scope) switchOrganization(id); navigate(to); };
  const roleIn = id => me?.memberships?.find(m => m.orgId === id)?.roleId;
  const roleName = id => db.roles.find(r => r.id === roleIn(id))?.name;
  return (
    <>
      <PageHead title="Organizations" text="The organizations you belong to. Each has its own advertising accounts, leads, integrations, team and billing."><button className="btn btn-primary" onClick={() => setEdit(blankOrg)}><Plus size={16} />Add organization</button></PageHead>
      <div className="grid g-2">
        {myOrgs.length ? null : <p className="muted">You are not a member of any organization yet. Create one to get started.</p>}
        {myOrgs.map(o => {
          const accounts = db.accounts.filter(a => a.orgId === o.id);
          const bad = accounts.filter(a => a.status === 'expired' || a.status === 'error').length;
          const c = counts[o.id] || { total: 0, today: 0 };
          const links = db.integrations.filter(i => i.orgId === o.id || i.orgId === 'all');
          return (
            <section key={o.id} className="panel">
              <div className="row" style={{ padding: '16px 18px', gap: 12 }}><span className="lic t-neutral" style={{ width: 38, height: 38 }}><Building2 size={19} /></span><div className="grow"><h2 style={{ fontSize: 16 }}>{o.name}</h2><div className="muted small">{[o.industry, o.city].filter(Boolean).join(', ')}</div></div>{o.id === scope ? <span className="pill t-success">Current</span> : null}{o.status === 'suspended' ? <span className="pill t-danger">Suspended</span> : null}{bad ? <span className="pill t-warning">{bad} to reconnect</span> : null}{roleName(o.id) ? <span className="pill t-neutral">{roleName(o.id)}</span> : null}{EDIT_ROLES.has(roleIn(o.id)) ? <button className="ibtn" aria-label={`Edit ${o.name}`} onClick={() => setEdit(o)}><Pencil size={15} /></button> : null}</div>
              <div className="kpis" style={{ gridTemplateColumns: 'repeat(3,1fr)', margin: 0, borderTop: '1px solid var(--border)' }}>{[['Accounts', accounts.length], ['Leads today', c.today], ['Total leads', c.total]].map(([k, v]) => <div key={k} className="kpi"><div className="k">{k}</div><div className="v num">{num(v)}</div></div>)}</div>
              <div style={{ padding: '14px 18px' }}>
                {PLATFORM_KEYS.filter(k => accounts.some(a => a.platform === k)).map(k => { const list = accounts.filter(a => a.platform === k); return <div key={k} className="row" style={{ padding: '4px 0', alignItems: 'flex-start' }}><PlatformLogo platform={k} size={17} /><span className="small" style={{ width: 84, flexShrink: 0 }}>{PLATFORMS[k].name}</span><span className="small muted grow">{list.length ? list.map(a => a.name).join(', ') : 'Not connected'}</span></div>; })}
                <p className="small muted" style={{ marginTop: 8 }}>{accounts.length ? '' : 'No accounts connected. '}{links.length ? `Sends leads to ${links.map(i => i.name).join(', ')}` : 'No CRM or ERP connected'}</p>
                <div className="row wrap" style={{ marginTop: 14 }}><button className="btn btn-secondary btn-sm" onClick={() => open(o.id, '/dashboard')}>Open dashboard</button><button className="btn btn-ghost btn-sm" onClick={() => open(o.id, '/leads')}>{plural(c.total, 'lead')}</button><button className="btn btn-ghost btn-sm" onClick={() => open(o.id, '/accounts')}>{plural(accounts.length, 'account')}</button></div>
              </div>
            </section>
          );
        })}
      </div>
      {edit ? <CreateOrgDrawer org={edit} onClose={() => setEdit(null)} /> : null}
    </>
  );
}
