import { useState } from 'react';
import { Copy, Lock, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { ALL_PERMISSIONS, PERMISSION_GROUPS } from '../../data/mockRoles';
import { plural } from '../../utils/format';
import { BaseDrawer } from '../../components/drawers';
import Avatar from '../../components/common/Avatar';
import { Confirm, Field, Menu, PageHead, Panel, Select } from '../../components/ui';

const membersOf = (db, roleId) => db.users.flatMap(u => (u.platform ? (u.roleId === roleId ? [{ user: u, orgId: null }] : []) : u.memberships.filter(m => m.roleId === roleId).map(m => ({ user: u, orgId: m.orgId }))));

function RoleDrawer({ role, onClose }) {
  const { db, saveRole, assignRole, orgName, toast } = useApp();
  const editing = Boolean(role.id);
  const locked = role.locked;
  const [f, setF] = useState({ name: role.name || '', description: role.description || '', permissions: role.permissions || ['dashboard.view', 'leads.view'] });
  const [err, setErr] = useState('');
  const [pick, setPick] = useState('');
  const has = k => f.permissions.includes(k);
  const flip = keys => setF(x => {
    const all = keys.every(k => x.permissions.includes(k));
    return { ...x, permissions: all ? x.permissions.filter(p => !keys.includes(p)) : [...new Set([...x.permissions, ...keys])] };
  });
  const members = editing ? membersOf(db, role.id) : [];
  // Anyone in an organization who does not have this role yet. Super Admin is never assignable here.
  const candidates = db.users.filter(u => !u.platform).flatMap(u => u.memberships.filter(m => m.roleId !== role.id).map(m => [`${u.id}|${m.orgId}`, `${u.name}, ${orgName(m.orgId)}`]));

  const save = () => {
    const name = f.name.trim();
    if (!name) return setErr('Enter a role name.');
    if (db.roles.some(r => r.id !== role.id && r.name.toLowerCase() === name.toLowerCase())) return setErr('A role with this name already exists.');
    if (!f.permissions.length) return setErr('Choose at least one permission.');
    saveRole({ ...role, name, description: f.description.trim(), permissions: ALL_PERMISSIONS.filter(has) });
    toast(editing ? `${name} saved. Members see the change immediately.` : `${name} created.`);
    return onClose();
  };

  return (
    <BaseDrawer size="lg" title={editing ? role.name : 'Create role'} description={locked ? 'System role. Its permissions are locked so nobody loses access by mistake.' : role.scope === 'platform' ? 'Platform role' : 'Organization role'}
      onClose={onClose} onSave={locked ? undefined : save} saveLabel={editing ? 'Save role' : 'Create role'}>
      {err ? <div className="banner t-error" role="alert">{err}</div> : null}
      <div className="cols-2">
        <Field label="Role name"><input className="inp" value={f.name} disabled={locked} onChange={e => setF({ ...f, name: e.target.value })} autoFocus={!editing} /></Field>
        <Field label="Description"><input className="inp" value={f.description} disabled={locked} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
      </div>
      <div className="sec"><h3>Permissions ({f.permissions.length} of {ALL_PERMISSIONS.length})</h3>
        {PERMISSION_GROUPS.map(([group, list]) => {
          const keys = list.map(([k]) => k);
          return (
            <div key={group} className="perm-grp">
              <div className="row between"><span className="strong">{group}</span>{!locked ? <button type="button" className="link" onClick={() => flip(keys)}>{keys.every(has) ? 'Clear' : 'Select all'}</button> : null}</div>
              <div className="acc-pick">{list.map(([k, label]) => <label key={k} className="chk small"><input type="checkbox" checked={has(k)} disabled={locked} onChange={() => flip([k])} />{label}</label>)}</div>
            </div>
          );
        })}
      </div>
      {editing ? <div className="sec"><h3>Members with this role ({members.length})</h3>
        {role.scope !== 'platform' && candidates.length ? <div className="row" style={{ marginBottom: 10 }}>
          <div className="grow"><Select label="Assign to" value={pick} onChange={setPick} options={[['', 'Assign this role to…'], ...candidates]} /></div>
          <button type="button" className="btn btn-secondary btn-sm" disabled={!pick} onClick={() => { const [userId, orgId] = pick.split('|'); assignRole(userId, orgId, role.id); toast(`Role assigned to ${db.users.find(u => u.id === userId)?.name}.`); setPick(''); }}>Assign</button>
        </div> : null}
        {!members.length ? <p className="muted">Nobody has this role yet.</p> : members.map(({ user, orgId }) => <div key={`${user.id}${orgId}`} className="li" style={{ padding: '8px 0' }}><Avatar name={user.name} size={26} round /><span className="grow">{user.name}</span><span className="muted small">{orgId ? orgName(orgId) : 'UpgrateFlow'}</span></div>)}
      </div> : null}
    </BaseDrawer>
  );
}

export default function AdminRoles() {
  const { db, saveRole, deleteRole, toast } = useApp();
  const [edit, setEdit] = useState(null);
  const [drop, setDrop] = useState(null);
  const roles = db.roles;
  const toggle = (role, key) => {
    const permissions = role.permissions.includes(key) ? role.permissions.filter(p => p !== key) : [...role.permissions, key];
    if (!permissions.length) return toast('A role needs at least one permission.', 'error');
    saveRole({ ...role, permissions: ALL_PERMISSIONS.filter(p => permissions.includes(p)) });
    return undefined;
  };
  const duplicate = r => {
    let name = `${r.name} (copy)`;
    for (let i = 2; roles.some(x => x.name === name); i++) name = `${r.name} (copy ${i})`;
    const { id: _id, locked: _l, system: _s, ...rest } = r;
    saveRole({ ...rest, name, scope: 'org', description: `Copy of ${r.name}. ${r.description}` });
    toast(`${name} created.`);
  };

  return (
    <>
      <PageHead title="Roles & permissions" text="Roles decide what each person can see and do. Changes apply immediately to navigation and buttons in the organization portal.">
        <button className="btn btn-primary" onClick={() => setEdit({ scope: 'org' })}><Plus size={15} />Create role</button>
      </PageHead>
      <div className="grid g-3">
        {roles.map(r => {
          const n = membersOf(db, r.id).length;
          return (
            <section key={r.id} className="panel" style={{ padding: 16 }}>
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div className="stack" style={{ gap: 2 }}><span className="row strong" style={{ fontSize: 14.5 }}>{r.locked ? <Lock size={13} className="muted" /> : null}{r.name}</span><span className="muted small">{r.scope === 'platform' ? 'Platform' : 'Organization'} · {r.system ? 'System' : 'Custom'} · {plural(r.permissions.length, 'permission')}</span></div>
                <Menu width={180} trigger={p => <button className="ibtn" aria-label={`Actions for ${r.name}`} {...p}><MoreHorizontal size={16} /></button>}>{close => <>
                  <button className="pop-item" onClick={() => { close(); setEdit(r); }}><Pencil size={15} />{r.locked ? 'View' : 'Edit'}</button>
                  {r.scope !== 'platform' ? <button className="pop-item" onClick={() => { close(); duplicate(r); }}><Copy size={15} />Duplicate</button> : null}
                  {!r.system ? <><hr /><button className="pop-item danger" disabled={n > 0} title={n ? 'Reassign its members first' : undefined} onClick={() => { close(); setDrop(r); }}><Trash2 size={15} />Delete</button></> : null}
                </>}</Menu>
              </div>
              <p className="muted small" style={{ margin: '8px 0 10px', minHeight: 36 }}>{r.description}</p>
              <div className="row between small"><span className="muted">{plural(n, 'member')}</span><button className="link" onClick={() => setEdit(r)}>{r.locked ? 'View permissions' : 'Edit permissions'}</button></div>
            </section>
          );
        })}
      </div>
      <Panel title="Permission matrix" text="Tick a box to grant or remove a permission. Locked roles cannot be changed." flush>
        <div className="tbl-wrap" style={{ maxHeight: 640, overflow: 'auto' }}>
          <table className="matrix">
            <thead><tr><th>Permission</th>{roles.map(r => <th key={r.id}><button className="role-h" onClick={() => setEdit(r)}><span className="row" style={{ gap: 4 }}>{r.locked ? <Lock size={11} /> : null}{r.name}</span><span className="muted small" style={{ fontWeight: 400 }}>{r.permissions.length}</span></button></th>)}</tr></thead>
            <tbody>{PERMISSION_GROUPS.map(([group, list]) => [
              <tr key={group} className="grp"><td colSpan={roles.length + 1}>{group}</td></tr>,
              ...list.map(([k, label]) => (
                <tr key={k}><td>{label}</td>{roles.map(r => <td key={r.id}><input type="checkbox" aria-label={`${r.name}: ${label}`} checked={r.permissions.includes(k)} disabled={r.locked} onChange={() => toggle(r, k)} /></td>)}</tr>
              )),
            ])}</tbody>
          </table>
        </div>
      </Panel>
      {edit ? <RoleDrawer role={edit} onClose={() => setEdit(null)} /> : null}
      {drop ? <Confirm title={`Delete ${drop.name}?`} text="This custom role is not used by anyone. It will be removed permanently." action="Delete role" onConfirm={() => { deleteRole(drop.id); toast(`${drop.name} deleted.`); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
