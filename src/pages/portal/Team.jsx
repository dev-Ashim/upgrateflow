import { useState } from 'react';
import { MoreHorizontal, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { USER_STATUS } from '../../data/mockUsers';
import { PERMISSION_GROUPS } from '../../data/mockRoles';
import { fmtDate, relTime } from '../../utils/dates';
import { seatLimit, seatsUsed } from '../../utils/billing';
import { plural } from '../../utils/format';
import Avatar from '../../components/common/Avatar';
import { BaseDrawer } from '../../components/drawers';
import { Confirm, Empty, Field, Kpi, Menu, PageHead, Panel, Pill, SearchBox, Select } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

const EMAIL = /^\S+@\S+\.\S+$/;

function InviteDrawer({ onClose }) {
  const { db, scope, activeOrg, createUser, toast } = useApp();
  const roles = db.roles.filter(r => r.scope === 'org');
  const [f, setF] = useState({ name: '', email: '', roleId: 'role_agent' });
  const [err, setErr] = useState({});
  const submit = e => {
    e.preventDefault();
    const x = {};
    if (!f.name.trim()) x.name = 'Enter a name.';
    if (!EMAIL.test(f.email.trim())) x.email = 'Enter a valid email.';
    setErr(x);
    if (Object.keys(x).length) return;
    const r = createUser({ name: f.name.trim(), email: f.email.trim(), orgId: scope, roleId: f.roleId });
    if (r.error) return setErr({ email: r.error });
    toast(`Invitation sent to ${f.email.trim()} (simulated).`);
    onClose();
  };
  const role = roles.find(r => r.id === f.roleId);
  return (
    <BaseDrawer size="sm" title="Invite member" description={`They will join ${activeOrg.name}.`} onClose={onClose} formId="invite-form" saveLabel="Send invitation">
      <form id="invite-form" onSubmit={submit} noValidate>
        <Field label="Full name" error={err.name}><input className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoFocus /></Field>
        <Field label="Email" error={err.email}><input className="inp" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Role" hint={role?.description}><Select label="Role" value={f.roleId} onChange={roleId => setF({ ...f, roleId })} options={roles.map(r => [r.id, r.name])} /></Field>
      </form>
      <p className="muted small">No email is sent in the prototype. The person appears as Invited until they log in.</p>
    </BaseDrawer>
  );
}

function RoleDrawer({ member, onClose }) {
  const { db, scope, assignRole, toast } = useApp();
  const current = member.memberships.find(m => m.orgId === scope)?.roleId;
  const [roleId, setRoleId] = useState(current);
  const role = db.roles.find(r => r.id === roleId);
  return (
    <BaseDrawer size="sm" title={`Change role for ${member.name}`} description={member.email} onClose={onClose} saveDisabled={roleId === current} onSave={() => { assignRole(member.id, scope, roleId); toast(`${member.name} is now ${role.name}.`); onClose(); }} saveLabel="Save role">
      <Field label="Role"><Select label="Role" value={roleId} onChange={setRoleId} options={db.roles.filter(r => r.scope === 'org').map(r => [r.id, r.name])} /></Field>
      <p className="muted small" style={{ marginBottom: 14 }}>{role?.description}</p>
      {PERMISSION_GROUPS.map(([g, list]) => {
        const on = list.filter(([k]) => role?.permissions.includes(k));
        return <div key={g} className="row between small" style={{ padding: '6px 0', borderTop: '1px solid var(--border)' }}><span className="strong">{g}</span><span className="muted" style={{ textAlign: 'right' }}>{on.length ? on.map(([, l]) => l).join(', ') : 'No access'}</span></div>;
      })}
    </BaseDrawer>
  );
}

export default function Team() {
  const { db, me, scope, activeOrg, can, updateUser, deleteUser, toast } = useApp();
  const [q, setQ] = useState('');
  const [inviting, setInviting] = useState(false);
  const [roleFor, setRoleFor] = useState(null);
  const [drop, setDrop] = useState(null);
  const members = db.users.filter(u => !u.platform && u.memberships.some(m => m.orgId === scope));
  const roleOf = u => db.roles.find(r => r.id === u.memberships.find(m => m.orgId === scope)?.roleId);
  const rows = members.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  const used = seatsUsed(db, scope);
  const limit = seatLimit(db, scope);
  const full = used >= limit;
  const isOwner = u => roleOf(u)?.id === 'role_owner';
  const owners = members.filter(isOwner).length;

  return (
    <>
      <PageHead title="Team & users" text={`People who can open ${activeOrg.name}, and what each role allows.`}>
        {can('team.invite') ? <button className="btn btn-primary" disabled={full} title={full ? 'Seat limit reached' : undefined} onClick={() => setInviting(true)}><UserPlus size={15} />Invite member</button> : null}
      </PageHead>
      {full && can('team.invite') ? <div className="banner t-warning"><span className="grow"><b>All {limit} seats are in use.</b> Remove a member, upgrade the plan, or add the Additional Users add-on in Usage & billing.</span></div> : null}
      <div className="panel kpis k4">
        <Kpi label="Members" value={members.length} detail={`${members.filter(u => u.status === 'active').length} active`} />
        <Kpi label="Seats used" value={`${used} of ${limit}`} detail="Plan limit plus extra seats" />
        <Kpi label="Pending invitations" value={members.filter(u => u.status === 'invited').length} detail="Not logged in yet" />
        <Kpi label="Your role" value={<span style={{ fontSize: 18 }}>{roleOf(me)?.name}</span>} detail={activeOrg.name} />
      </div>
      <section className="panel">
        <div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Search members" /><span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'member')}</span></div>
        {!rows.length ? <Empty icon={Users} title="No members found" text="Try another search." /> : (
          <Paged rows={rows} noun="members">{page => (<div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Last active</th><th>Joined</th><th /></tr></thead>
            <tbody>{page.map(u => {
              const self = u.id === me.id;
              const lastOwner = isOwner(u) && owners <= 1;
              return (
                <tr key={u.id}>
                  <td><span className="row"><Avatar name={u.name} size={30} round /><span className="stack" style={{ gap: 0 }}><span className="strong">{u.name}{self ? <span className="muted small"> (you)</span> : null}</span><span className="muted small">{u.email}</span></span></span></td>
                  <td><span className="row"><ShieldCheck size={14} className="muted" />{roleOf(u)?.name}</span></td>
                  <td><Pill map={USER_STATUS} value={u.status} /></td>
                  <td className="muted">{u.lastActive ? relTime(u.lastActive) : 'Never'}</td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td className="r" style={{ overflow: 'visible' }}>
                    {(can('team.roles') || can('team.invite')) && !self ? <Menu floating width={200} trigger={p => <button className="ibtn" aria-label={`Actions for ${u.name}`} {...p}><MoreHorizontal size={16} /></button>}>{close => <>
                      {can('team.roles') ? <button className="pop-item" disabled={lastOwner} title={lastOwner ? 'The last owner keeps the Owner role' : undefined} onClick={() => { close(); setRoleFor(u); }}>Change role</button> : null}
                      {can('team.invite') && u.status !== 'inactive' ? <button className="pop-item" disabled={lastOwner} onClick={() => { close(); updateUser(u.id, { status: 'inactive' }, 'User deactivated'); toast(`${u.name} deactivated.`); }}>Deactivate</button> : null}
                      {can('team.invite') && u.status === 'inactive' ? <button className="pop-item" disabled={full} onClick={() => { close(); updateUser(u.id, { status: 'active' }, 'User activated'); toast(`${u.name} activated.`); }}>Activate</button> : null}
                      {can('team.invite') && u.status === 'invited' ? <button className="pop-item" onClick={() => { close(); toast(`Invitation sent again to ${u.email} (simulated).`); }}>Resend invitation</button> : null}
                      {can('team.invite') ? <><hr /><button className="pop-item danger" disabled={lastOwner} onClick={() => { close(); setDrop(u); }}>Remove from {activeOrg.name}</button></> : null}
                    </>}</Menu> : null}
                  </td>
                </tr>
              );
            })}</tbody>
          </table></div>)}</Paged>
        )}
      </section>
      <div style={{ marginTop: 16 }}><Panel title="Roles in this organization" text="Custom roles are created by UpgrateFlow administrators" flush>
        {db.roles.filter(r => r.scope === 'org').map(r => <div key={r.id} className="li"><span className="stack grow" style={{ gap: 0 }}><span className="strong">{r.name}{r.system ? '' : <span className="tag" style={{ marginLeft: 6 }}>Custom</span>}</span><span className="muted small">{r.description}</span></span><span className="muted small">{plural(members.filter(u => roleOf(u)?.id === r.id).length, 'member')}</span></div>)}
      </Panel></div>
      {inviting ? <InviteDrawer onClose={() => setInviting(false)} /> : null}
      {roleFor ? <RoleDrawer member={roleFor} onClose={() => setRoleFor(null)} /> : null}
      {drop ? <Confirm title={`Remove ${drop.name}?`} text={`${drop.name} will lose access to ${activeOrg.name}. Their past activity stays in the logs.`} action="Remove member" onConfirm={() => { deleteUser(drop.id, scope); toast(`${drop.name} removed.`); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
