import { useState } from 'react';
import { Boxes, MoreHorizontal, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { FEATURE_LABEL, PLAN_FEATURES } from '../../data/mockPlans';
import { fmtDate } from '../../utils/dates';
import { inr, plural } from '../../utils/format';
import { BaseDrawer } from '../../components/drawers';
import Switch from '../../components/common/Switch';
import { Confirm, Empty, Field, Kpi, Menu, PageHead, Panel, Select } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

const blank = { name: '', description: '', price: 199, unit: 'month', grants: null, active: true };

function AddonDrawer({ addon, onClose }) {
  const { db, saveAddon, toast } = useApp();
  const [f, setF] = useState({ ...addon });
  const [err, setErr] = useState({});
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const save = () => {
    const e = {};
    const n = f.name.trim();
    if (!n) e.name = 'Enter a name.';
    else if (db.addons.some(a => a.id !== addon.id && a.name.toLowerCase() === n.toLowerCase())) e.name = 'An add-on with this name exists.';
    if (f.price === '' || !(Number(f.price) >= 0)) e.price = 'Enter 0 or more.';
    setErr(e);
    if (Object.keys(e).length) return;
    saveAddon({ ...f, name: n, description: f.description.trim(), price: Number(f.price), grants: f.grants || null });
    toast(addon.id ? `${n} saved.` : `${n} created.`);
    onClose();
  };
  return (
    <BaseDrawer size="md" title={addon.id ? `Edit ${addon.name}` : 'Create add-on'} description="Illustrative demo pricing." onClose={onClose} onSave={save} saveLabel={addon.id ? 'Save add-on' : 'Create add-on'}>
      <Field label="Name" error={err.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} autoFocus /></Field>
      <Field label="Description"><textarea className="inp" rows={2} value={f.description} onChange={e => set('description', e.target.value)} /></Field>
      <div className="cols-2">
        <Field label="Price (₹)" error={err.price}><input className="inp" type="number" min="0" value={f.price} onChange={e => set('price', e.target.value)} /></Field>
        <Field label="Charged"><Select label="Charged" value={f.unit} onChange={v => set('unit', v)} options={[['month', 'Per month'], ['user', 'Per user per month']]} /></Field>
      </div>
      <Field label="Unlocks plan feature" hint="An organization with this add-on gets the feature even if its plan lacks it."><Select label="Unlocks" value={f.grants || ''} onChange={v => set('grants', v)} options={[['', 'Nothing (seats or service only)'], ...PLAN_FEATURES]} /></Field>
      <div className="li" style={{ padding: '12px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">Enabled</span><span className="muted small">Disabled add-ons cannot be bought and stop unlocking features.</span></span><Switch checked={f.active} onChange={v => set('active', v)} ariaLabel="Add-on enabled" /></div>
    </BaseDrawer>
  );
}

function AssignDrawer({ addon, onClose }) {
  const { db, assignAddon, toast, orgName } = useApp();
  const free = db.organizations.filter(o => !db.subscriptions.find(s => s.orgId === o.id)?.addons.some(a => a.addonId === addon.id));
  const [org, setOrg] = useState(free[0]?.id || '');
  const [qty, setQty] = useState(1);
  const bad = addon.unit === 'user' && (!Number.isInteger(Number(qty)) || qty < 1 || qty > 50);
  return (
    <BaseDrawer size="sm" title={`Assign ${addon.name}`} description="Adds it to the organization’s subscription." onClose={onClose} saveDisabled={!org || bad} saveLabel="Assign add-on"
      onSave={() => { assignAddon(org, addon.id, addon.unit === 'user' ? Number(qty) : 1); toast(`${addon.name} assigned to ${orgName(org)}.`); onClose(); }}>
      {!free.length ? <Empty title="Every organization has it" /> : <>
        <Field label="Organization"><Select label="Organization" value={org} onChange={setOrg} options={free.map(o => [o.id, o.name])} /></Field>
        {addon.unit === 'user' ? <Field label="Extra users" error={bad ? 'Between 1 and 50.' : ''}><input className="inp" type="number" min="1" max="50" value={qty} onChange={e => setQty(e.target.value)} /></Field> : null}
        <div className="bill-line total"><span>Monthly charge</span><span className="num">{inr(addon.price * (addon.unit === 'user' ? Number(qty) || 0 : 1))}</span></div>
      </>}
    </BaseDrawer>
  );
}

export default function AdminAddons() {
  const { db, saveAddon, removeAddon, orgName, toast } = useApp();
  const [edit, setEdit] = useState(null);
  const [assign, setAssign] = useState(null);
  const [drop, setDrop] = useState(null);
  const users = a => db.subscriptions.flatMap(s => s.addons.filter(x => x.addonId === a.id).map(x => ({ ...x, orgId: s.orgId })));
  const revenue = db.addons.reduce((s, a) => s + users(a).reduce((t, u) => t + a.price * u.qty, 0), 0);
  return (
    <>
      <PageHead title="Add-ons" text="Optional extras organizations can add to any plan.">
        <button className="btn btn-primary" onClick={() => setEdit(blank)}><Plus size={15} />Create add-on</button>
      </PageHead>
      <div className="panel kpis k4">
        <Kpi label="Add-ons" value={db.addons.length} detail={`${db.addons.filter(a => a.active).length} enabled`} />
        <Kpi label="Assignments" value={db.subscriptions.reduce((s, x) => s + x.addons.length, 0)} detail="Across organizations" />
        <Kpi label="Add-on revenue" value={inr(revenue, 0)} detail="Per month" />
        <Kpi label="Most used" value={<span style={{ fontSize: 18 }}>{[...db.addons].sort((a, b) => users(b).length - users(a).length)[0]?.name ?? '—'}</span>} />
      </div>
      <Panel title="Catalogue" flush>
        {!db.addons.length ? <Empty icon={Boxes} title="No add-ons" text="Create one to offer extras on top of plans." /> : <Paged rows={db.addons} noun="add-ons">{page => (<div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Add-on</th><th className="r">Price</th><th>Charged</th><th>Unlocks</th><th>Status</th><th className="r">Organizations</th><th className="r">Monthly revenue</th><th /></tr></thead>
          <tbody>{page.map(a => {
            const u = users(a);
            return (
              <tr key={a.id}>
                <td style={{ maxWidth: 320 }}><span className="stack" style={{ gap: 0 }}><span className="strong">{a.name}</span><span className="muted small clip">{a.description}</span></span></td>
                <td className="r">{inr(a.price, 0)}</td><td>{a.unit === 'user' ? 'Per user / month' : 'Per month'}</td><td>{a.grants ? FEATURE_LABEL[a.grants] : '—'}</td>
                <td><Switch checked={a.active} ariaLabel={`${a.name} enabled`} onChange={v => { saveAddon({ ...a, active: v }); toast(`${a.name} ${v ? 'enabled' : 'disabled'}.`); }} /></td>
                <td className="r">{u.length}</td><td className="r">{inr(u.reduce((s, x) => s + a.price * x.qty, 0), 0)}</td>
                <td className="r" style={{ overflow: 'visible' }}>
                  <span className="row" style={{ justifyContent: 'flex-end' }}>
                    <button className="btn btn-secondary btn-sm" disabled={!a.active} onClick={() => setAssign(a)}>Assign</button>
                    <Menu floating width={170} trigger={p => <button className="ibtn" aria-label={`Actions for ${a.name}`} {...p}><MoreHorizontal size={16} /></button>}>{close => <>
                      <button className="pop-item" onClick={() => { close(); setEdit(a); }}><Pencil size={15} />Edit</button>
                      <button className="pop-item" onClick={() => { close(); saveAddon({ ...a, active: !a.active }); toast(`${a.name} ${a.active ? 'disabled' : 'enabled'}.`); }}><Power size={15} />{a.active ? 'Disable' : 'Enable'}</button>
                    </>}</Menu>
                  </span>
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>)}</Paged>}
      </Panel>
      <div className="grid g-2" style={{ marginTop: 16 }}>
        {db.addons.map(a => {
          const u = users(a);
          return (
            <Panel key={a.id} title={a.name} text={`Used by ${plural(u.length, 'organization')}`} flush>
              {!u.length ? <Empty title="Not used yet" text="Assign it to an organization." /> : u.map(x => (
                <div key={x.orgId} className="li"><span className="stack grow" style={{ gap: 0 }}><span className="strong">{orgName(x.orgId)}</span><span className="muted small">Since {fmtDate(x.since)}{x.qty > 1 ? `, ${x.qty} users` : ''}</span></span><span className="num">{inr(a.price * x.qty, 0)}</span><button className="btn btn-danger btn-sm" onClick={() => setDrop({ addon: a, orgId: x.orgId })}><Trash2 size={13} />Remove</button></div>
              ))}
            </Panel>
          );
        })}
      </div>
      {edit ? <AddonDrawer addon={edit} onClose={() => setEdit(null)} /> : null}
      {assign ? <AssignDrawer addon={assign} onClose={() => setAssign(null)} /> : null}
      {drop ? <Confirm title={`Remove ${drop.addon.name}?`} text={`It will be removed from ${orgName(drop.orgId)}’s subscription.`} action="Remove add-on" onConfirm={() => { removeAddon(drop.orgId, drop.addon.id); toast(`${drop.addon.name} removed from ${orgName(drop.orgId)}.`); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
