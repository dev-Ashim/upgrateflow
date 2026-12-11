import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MoreHorizontal, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { USER_STATUS } from '../../data/mockUsers';
import { fmtDate, relTime } from '../../utils/dates';
import { plural } from '../../utils/format';
import Avatar from '../../components/common/Avatar';
import { BaseDrawer } from '../../components/drawers';
import { Confirm, Empty, Field, Menu, PageHead, Pill, SearchBox, Segment, Select, SortTh, sortRows } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

const EMAIL = /^\S+@\S+\.\S+$/;

/** Create (invite) or edit a user, including which organizations they belong to and their role in each. */
function UserDrawer({ user, onClose }) {
  const { db, me, createUser, updateUser, toast } = useApp();
  const editing = Boolean(user.id);
  const orgRoles = db.roles.filter(r => r.scope === 'org');
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', type: user.platform ? 'platform' : 'org', memberships: user.memberships?.length ? user.memberships : [{ orgId: db.organizations[0]?.id, roleId: 'role_agent' }], status: user.status || 'invited' });
  const [err, setErr] = useState({});
  const setM = (i, part) => setF(x => ({ ...x, memberships: x.memberships.map((m, j) => (j === i ? { ...m, ...part } : m)) }));
  const self = user.id === me.id;

  const save = () => {
    const x = {};
    if (!f.name.trim()) x.name = 'Enter a name.';
    if (!EMAIL.test(f.email.trim())) x.email = 'Enter a valid email.';
    else if (db.users.some(u => u.id !== user.id && u.email.toLowerCase() === f.email.trim().toLowerCase())) x.email = 'Another user already has this email.';
    if (f.type === 'org') {
      if (!f.memberships.length) x.memberships = 'Assign at least one organization.';
      else if (new Set(f.memberships.map(m => m.orgId)).size !== f.memberships.length) x.memberships = 'Each organization can only be listed once.';
    }
    setErr(x);
    if (Object.keys(x).length) return;
    if (editing) {
      updateUser(user.id, { name: f.name.trim(), email: f.email.trim(), ...(f.type === 'org' ? { memberships: f.memberships } : {}) });
      toast('User saved.');
    } else {
      const first = f.memberships[0];
      const r = createUser({ name: f.name.trim(), email: f.email.trim(), platform: f.type === 'platform', orgId: first?.orgId, roleId: first?.roleId });
      if (r.error) return setErr({ email: r.error });
      if (f.type === 'org' && f.memberships.length > 1) updateUser(r.user.id, { memberships: f.memberships }, 'User organizations assigned');
      toast(`Invitation sent to ${f.email.trim()} (simulated).`);
    }
    onClose();
  };

  return (
    <BaseDrawer size="md" title={editing ? `Edit ${user.name}` : 'Invite user'} description={editing ? user.email : 'The person receives a simulated invitation and appears as Invited.'} onClose={onClose} onSave={save} saveLabel={editing ? 'Save user' : 'Send invitation'}>
      <div className="cols-2">
        <Field label="Full name" error={err.name}><input className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoFocus /></Field>
        <Field label="Email" error={err.email}><input className="inp" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
      </div>
      {!editing ? <Field label="Account type" group><Segment label="Account type" value={f.type} onChange={type => setF({ ...f, type })} options={[['org', 'Organization user'], ['platform', 'UpgrateFlow staff (Super Admin)']]} /></Field> : null}
      {f.type === 'org' ? <div className="sec"><h3 className="row between">Organizations and roles <button type="button" className="btn btn-ghost btn-sm" disabled={f.memberships.length >= db.organizations.length} onClick={() => setF(x => ({ ...x, memberships: [...x.memberships, { orgId: db.organizations.find(o => !x.memberships.some(m => m.orgId === o.id))?.id, roleId: 'role_viewer' }] }))}><Plus size={14} />Assign organization</button></h3>
        {err.memberships ? <div className="banner t-error" role="alert">{err.memberships}</div> : null}
        {f.memberships.map((m, i) => (
          <div key={i} className="hdr-row">
            <Select label="Organization" value={m.orgId} onChange={orgId => setM(i, { orgId })} options={db.organizations.map(o => [o.id, o.name])} />
            <Select label="Role" value={m.roleId} onChange={roleId => setM(i, { roleId })} options={orgRoles.map(r => [r.id, r.name])} />
            <button type="button" className="ibtn" aria-label="Remove organization" disabled={f.memberships.length === 1} onClick={() => setF(x => ({ ...x, memberships: x.memberships.filter((_, j) => j !== i) }))}><Trash2 size={15} /></button>
          </div>
        ))}
        <p className="muted small">The role decides what the person can see and do inside that organization. Organization users can never open the Super Admin portal.</p>
      </div> : <p className="muted">{self ? 'This is your account.' : 'Super Admins can manage every organization, plan and setting.'}</p>}
    </BaseDrawer>
  );
}

export default function AdminUsers() {
  const [params, setParams] = useSearchParams();
  const { db, me, orgName, updateUser, deleteUser, toast } = useApp();
  const [f, setF] = useState({ q: '', org: 'all', role: 'all', status: 'all' });
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' });
  const [edit, setEdit] = useState(null);
  const [drop, setDrop] = useState(null);
  const openId = params.get('user');
  const opened = db.users.find(u => u.id === openId);
  const set = part => setF(x => ({ ...x, ...part }));
  const roleName = id => db.roles.find(r => r.id === id)?.name ?? '—';

  const rows = useMemo(() => {
    const term = f.q.trim().toLowerCase();
    const list = db.users.filter(u => (f.org === 'all' || (f.org === 'platform' ? u.platform : u.memberships.some(m => m.orgId === f.org)))
      && (f.role === 'all' || (u.platform ? u.roleId === f.role : u.memberships.some(m => m.roleId === f.role && (f.org === 'all' || m.orgId === f.org))))
      && (f.status === 'all' || u.status === f.status) && (!term || `${u.name} ${u.email}`.toLowerCase().includes(term)));
    return sortRows(list, sort, (u, k) => (k === 'org' ? (u.platform ? 'UpgrateFlow' : orgName(u.memberships[0]?.orgId)) : k === 'role' ? (db.roles.find(r => r.id === (u.platform ? u.roleId : u.memberships[0]?.roleId))?.name ?? '—') : u[k]));
  }, [db.users, db.roles, f, sort, orgName]);
  const dirty = f.q || f.org !== 'all' || f.role !== 'all' || f.status !== 'all';
  const closeOpen = () => setParams(p => { const n = new URLSearchParams(p); n.delete('user'); return n; }, { replace: true });

  return (
    <>
      <PageHead title="Users" text={`${plural(db.users.filter(u => !u.platform).length, 'customer user')} and ${plural(db.users.filter(u => u.platform).length, 'staff account')} across all organizations.`}>
        <button className="btn btn-primary" onClick={() => setEdit({})}><UserPlus size={15} />Invite user</button>
      </PageHead>
      <section className="panel">
        <div className="filters">
          <SearchBox value={f.q} onChange={q => set({ q })} placeholder="Search name or email" />
          <Select label="Organization" value={f.org} onChange={org => set({ org })} options={[['all', 'All organizations'], ['platform', 'UpgrateFlow staff'], ...db.organizations.map(o => [o.id, o.name])]} />
          <Select label="Role" value={f.role} onChange={role => set({ role })} options={[['all', 'All roles'], ...db.roles.map(r => [r.id, r.name])]} />
          <Select label="Status" value={f.status} onChange={status => set({ status })} options={[['all', 'All statuses'], ...Object.entries(USER_STATUS).map(([k, v]) => [k, v.label])]} />
          {dirty ? <button className="link" onClick={() => setF({ q: '', org: 'all', role: 'all', status: 'all' })}><X size={14} />Clear</button> : null}
          <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'user')}</span>
        </div>
        {!rows.length ? <Empty icon={Users} title="No users found" text="Try another search or filter." /> : (
          <Paged rows={rows} noun="users">{page => (<div className="tbl-wrap"><table className="tbl">
            <thead><tr><SortTh k="name" sort={sort} onSort={setSort}>Full name</SortTh><SortTh k="email" sort={sort} onSort={setSort}>Email</SortTh><SortTh k="org" sort={sort} onSort={setSort}>Organization</SortTh><SortTh k="role" sort={sort} onSort={setSort}>Role</SortTh><SortTh k="status" sort={sort} onSort={setSort}>Status</SortTh><SortTh k="lastActive" sort={sort} onSort={setSort}>Last active</SortTh><SortTh k="createdAt" sort={sort} onSort={setSort}>Created</SortTh><th /></tr></thead>
            <tbody>{page.map(u => {
              const self = u.id === me.id;
              const ms = u.memberships;
              return (
                <tr key={u.id} className="click" onClick={() => setEdit(u)}>
                  <td><span className="row"><Avatar name={u.name} size={28} round /><span className="strong">{u.name}{self ? <span className="muted small"> (you)</span> : null}</span></span></td>
                  <td>{u.email}</td>
                  <td>{u.platform ? <span className="tag">UpgrateFlow staff</span> : <span title={ms.map(m => orgName(m.orgId)).join(', ')}>{orgName(ms[0]?.orgId)}{ms.length > 1 ? <span className="muted small"> +{ms.length - 1} more</span> : null}</span>}</td>
                  <td>{u.platform ? roleName(u.roleId) : roleName(ms[0]?.roleId)}{!u.platform && ms.length > 1 ? <span className="muted small"> +{ms.length - 1}</span> : null}</td>
                  <td><Pill map={USER_STATUS} value={u.status} /></td>
                  <td className="muted">{u.lastActive ? relTime(u.lastActive) : 'Never'}</td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td className="r" onClick={e => e.stopPropagation()} style={{ overflow: 'visible' }}>
                    <Menu floating width={190} trigger={p => <button className="ibtn" aria-label={`Actions for ${u.name}`} {...p}><MoreHorizontal size={16} /></button>}>{close => <>
                      <button className="pop-item" onClick={() => { close(); setEdit(u); }}>Edit, assign organization and role</button>
                      {!self && u.status !== 'inactive' ? <button className="pop-item" onClick={() => { close(); updateUser(u.id, { status: 'inactive' }, 'User deactivated'); toast(`${u.name} deactivated. They can no longer log in.`); }}>Deactivate</button> : null}
                      {!self && u.status === 'inactive' ? <button className="pop-item" onClick={() => { close(); updateUser(u.id, { status: 'active' }, 'User activated'); toast(`${u.name} activated.`); }}>Activate</button> : null}
                      {u.status === 'invited' ? <button className="pop-item" onClick={() => { close(); toast(`Invitation sent again to ${u.email} (simulated).`); }}>Resend invitation</button> : null}
                      {!self ? <><hr /><button className="pop-item danger" onClick={() => { close(); setDrop(u); }}>Remove user</button></> : null}
                    </>}</Menu>
                  </td>
                </tr>
              );
            })}</tbody>
          </table></div>)}</Paged>
        )}
      </section>
      {edit ? <UserDrawer user={edit} onClose={() => setEdit(null)} /> : null}
      {opened && !edit ? <UserDrawer user={opened} onClose={closeOpen} /> : null}
      {drop ? <Confirm title={`Remove ${drop.name}?`} text="The user is deleted from every organization. Their past activity stays in the audit log." action="Remove user" onConfirm={() => { deleteUser(drop.id); toast(`${drop.name} removed.`); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
