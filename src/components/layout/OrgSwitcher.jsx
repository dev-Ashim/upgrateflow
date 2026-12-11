import { useState } from 'react';
import { Check, ChevronDown, Plus, Search, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import CreateOrgDrawer from '../org/CreateOrgDrawer';
import { BaseDrawer } from '../drawers';
import { OrgMark } from '../ui';

/** Opens a drawer listing only the organizations the signed-in person belongs to, with their role in each. */
export default function OrgSwitcher() {
  const { db, me, myOrgs, activeOrg, scope, switchOrganization } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const roleIn = id => db.roles.find(r => r.id === me.memberships.find(m => m.orgId === id)?.roleId)?.name;
  const term = q.trim().toLowerCase();
  const list = myOrgs.filter(o => `${o.name} ${o.industry ?? ''} ${o.city ?? ''}`.toLowerCase().includes(term));
  const close = () => { setOpen(false); setQ(''); };
  return (
    <>
      <button className="org-btn" aria-label={`Organization: ${activeOrg?.name ?? 'none'}. Switch organization`} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {activeOrg ? <OrgMark name={activeOrg.name} size={22} /> : null}
        <span className="stack" style={{ gap: 0, minWidth: 0, textAlign: 'left' }}><span className="clip">{activeOrg?.name ?? 'No organization'}</span></span>
        <ChevronDown size={14} style={{ flexShrink: 0, marginLeft: 'auto' }} />
      </button>
      {open ? (
        <BaseDrawer size="sm" title="Switch organization" description={`You can open ${myOrgs.length} organization${myOrgs.length === 1 ? '' : 's'}.`} onClose={close}
          footer={<>
            <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => { close(); navigate('/organizations'); }}><Settings size={15} />Manage</button>
            <button className="btn btn-primary" onClick={() => { close(); setCreating(true); }}><Plus size={15} />Create organization</button>
          </>}>
          <div className="srch" style={{ position: 'relative', marginBottom: 12 }}>
            <span className="inp-icon"><Search size={14} /></span>
            <input className="inp with-icon" value={q} onChange={e => setQ(e.target.value)} placeholder="Search organizations" aria-label="Search organizations" autoFocus />
          </div>
          <div className="pick-opts" role="radiogroup" aria-label="Organizations">
            {list.map(o => (
              <button key={o.id} type="button" role="radio" aria-checked={scope === o.id} className={`pick-opt ${scope === o.id ? 'on' : ''}`} onClick={() => { close(); if (o.id !== scope) switchOrganization(o.id); }}>
                <OrgMark name={o.name} size={28} />
                <span className="stack grow" style={{ gap: 0 }}><span className="clip strong">{o.name}</span><span className="muted small clip">{roleIn(o.id) ?? 'Member'}{o.industry ? ` · ${o.industry}` : ''}{o.status === 'suspended' ? ' · suspended' : ''}</span></span>
                {scope === o.id ? <Check size={16} /> : null}
              </button>
            ))}
            {!list.length ? <p className="muted small">No organization matches “{q.trim()}”.</p> : null}
          </div>
        </BaseDrawer>
      ) : null}
      {creating ? <CreateOrgDrawer onClose={() => setCreating(false)} onSaved={() => navigate('/dashboard')} /> : null}
    </>
  );
}
