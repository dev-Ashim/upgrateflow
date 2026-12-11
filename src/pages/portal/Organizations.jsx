import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Pencil, Plus } from 'lucide-react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { INDUSTRIES } from '../../data/mockOrganizations';
import { useApp } from '../../context/useApp';
import { dayKey } from '../../utils/dates';
import { num, plural, uid } from '../../utils/format';
import { Field, Overlay, PageHead, PlatformLogo, Select } from '../../components/ui';

function OrgForm({ org, onClose }) {
  const { db, saveOrg, toast } = useApp();
  const [f, setF] = useState(org);
  const [error, setError] = useState('');
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const save = e => {
    e.preventDefault();
    const name = f.name.trim();
    if (!name) return setError('Enter an organization name.');
    if (db.organizations.some(o => o.id !== f.id && o.name.toLowerCase() === name.toLowerCase())) return setError('An organization with this name already exists.');
    saveOrg({ ...f, name, id: f.id || uid('org') });
    toast(f.id ? 'Organization updated.' : 'Organization added.');
    return onClose();
  };
  return (
    <Overlay kind="dialog" title={f.id ? 'Edit organization' : 'Add organization'} onClose={onClose} footer={<><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="org-form">{f.id ? 'Save changes' : 'Add organization'}</button></>}>
      <form id="org-form" onSubmit={save}>
        <Field label="Name" error={error}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} /></Field>
        <div className="cols-2"><Field label="Industry"><Select label="Industry" value={f.industry} onChange={v => set('industry', v)} options={INDUSTRIES.map(i => [i, i])} /></Field><Field label="City"><input className="inp" value={f.city} onChange={e => set('city', e.target.value)} /></Field></div>
        <Field label="Contact person"><input className="inp" value={f.contact} onChange={e => set('contact', e.target.value)} /></Field>
      </form>
    </Overlay>
  );
}

export default function Organizations() {
  const { db, allLeads, patch } = useApp();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(null);
  const counts = useMemo(() => {
    const today = dayKey(Date.now());
    const out = {};
    for (const l of allLeads) { const c = (out[l.orgId] ??= { total: 0, today: 0 }); c.total += 1; if (dayKey(l.date) === today) c.today += 1; }
    return out;
  }, [allLeads]);
  const open = (id, to) => { patch({ orgScope: id }); navigate(to); };
  return (
    <>
      <PageHead title="Organizations" text="Each organization has its own advertising accounts, leads and integrations."><button className="btn btn-primary" onClick={() => setEdit({ name: '', industry: 'Real estate', city: '', contact: '' })}><Plus size={16} />Add organization</button></PageHead>
      <div className="grid g-2">
        {db.organizations.map(o => {
          const accounts = db.accounts.filter(a => a.orgId === o.id);
          const bad = accounts.filter(a => a.status === 'expired' || a.status === 'error').length;
          const c = counts[o.id] || { total: 0, today: 0 };
          const links = db.integrations.filter(i => i.orgId === o.id || i.orgId === 'all');
          return (
            <section key={o.id} className="panel">
              <div className="row" style={{ padding: '16px 18px', gap: 12 }}><span className="lic t-neutral" style={{ width: 38, height: 38 }}><Building2 size={19} /></span><div className="grow"><h2 style={{ fontSize: 16 }}>{o.name}</h2><div className="muted small">{[o.industry, o.city].filter(Boolean).join(', ')}</div></div>{bad ? <span className="pill t-warning">{bad} to reconnect</span> : null}<button className="ibtn" aria-label={`Edit ${o.name}`} onClick={() => setEdit(o)}><Pencil size={15} /></button></div>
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
      {edit ? <OrgForm org={edit} onClose={() => setEdit(null)} /> : null}
    </>
  );
}
