import { useState } from 'react';
import { Check, MoreHorizontal, Pencil, Plus, Power, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { FEATURE_LABEL, PLAN_FEATURES } from '../../data/mockPlans';
import { SUB_STATUS } from '../../data/mockSubscriptions';
import { fmtDate } from '../../utils/dates';
import { inr, plural } from '../../utils/format';
import { BaseDrawer } from '../../components/drawers';
import Switch from '../../components/common/Switch';
import { Confirm, Field, Menu, PageHead, Panel, Pill } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

const blank = { name: '', description: '', monthly: 1999, perLead: 0.45, maxUsers: 5, features: ['csv_export', 'basic_integrations'], active: true };

function PlanDrawer({ plan, onClose }) {
  const { db, savePlan, toast } = useApp();
  const [f, setF] = useState({ ...plan });
  const [err, setErr] = useState({});
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const using = db.subscriptions.filter(s => s.planId === plan.id).length;
  const save = () => {
    const e = {};
    const n = f.name.trim();
    if (!n) e.name = 'Enter a plan name.';
    else if (db.plans.some(p => p.id !== plan.id && p.name.toLowerCase() === n.toLowerCase())) e.name = 'A plan with this name exists.';
    if (!(Number(f.monthly) >= 0) || f.monthly === '') e.monthly = 'Enter 0 or more.';
    if (!(Number(f.perLead) >= 0) || f.perLead === '' || Number(f.perLead) > 100) e.perLead = 'Enter between 0 and 100.';
    if (!Number.isInteger(Number(f.maxUsers)) || Number(f.maxUsers) < 1) e.maxUsers = 'At least 1 user.';
    if (!f.features.length) e.features = 'Choose at least one feature.';
    setErr(e);
    if (Object.keys(e).length) return;
    savePlan({ ...f, name: n, description: f.description.trim(), monthly: Number(f.monthly), perLead: Number(f.perLead), maxUsers: Number(f.maxUsers), features: PLAN_FEATURES.map(([k]) => k).filter(k => f.features.includes(k)) });
    toast(plan.id ? `${n} saved.${using ? ` ${plural(using, 'organization')} now use the new prices.` : ''}` : `${n} created.`);
    onClose();
  };
  return (
    <BaseDrawer size="md" title={plan.id ? `Edit ${plan.name}` : 'Create plan'} description="Illustrative demo pricing. Changes apply to every organization on this plan." onClose={onClose} onSave={save} saveLabel={plan.id ? 'Save plan' : 'Create plan'}>
      <Field label="Plan name" error={err.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} autoFocus /></Field>
      <Field label="Description"><textarea className="inp" rows={2} value={f.description} onChange={e => set('description', e.target.value)} /></Field>
      <div className="cols-2">
        <Field label="Monthly maintenance (₹)" error={err.monthly}><input className="inp" type="number" min="0" step="1" value={f.monthly} onChange={e => set('monthly', e.target.value)} /></Field>
        <Field label="Price per lead (₹)" error={err.perLead}><input className="inp" type="number" min="0" step="0.05" value={f.perLead} onChange={e => set('perLead', e.target.value)} /></Field>
        <Field label="Maximum users" error={err.maxUsers}><input className="inp" type="number" min="1" step="1" value={f.maxUsers} onChange={e => set('maxUsers', e.target.value)} /></Field>
      </div>
      <div className="sec"><h3>Features</h3>
        {err.features ? <div className="err small" style={{ color: 'var(--error)', marginBottom: 8 }}>{err.features}</div> : null}
        <div className="acc-pick">{PLAN_FEATURES.map(([k, label]) => <label key={k} className="chk small"><input type="checkbox" checked={f.features.includes(k)} onChange={() => set('features', f.features.includes(k) ? f.features.filter(x => x !== k) : [...f.features, k])} />{label}</label>)}</div>
      </div>
      <div className="li" style={{ padding: '12px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">Available to new customers</span><span className="muted small">Inactive plans stay on existing subscriptions but cannot be chosen.</span></span><Switch checked={f.active} onChange={v => set('active', v)} ariaLabel="Plan active" /></div>
    </BaseDrawer>
  );
}

export default function AdminPlans() {
  const { db, savePlan, deletePlan, orgName, toast } = useApp();
  const [edit, setEdit] = useState(null);
  const [drop, setDrop] = useState(null);
  return (
    <>
      <PageHead title="Subscription plans" text="Monthly maintenance plus a price per billable lead. Every bill in the platform is calculated from these values.">
        <button className="btn btn-primary" onClick={() => setEdit(blank)}><Plus size={15} />Create plan</button>
      </PageHead>
      <div className="plan-cards">
        {db.plans.map(p => {
          const subs = db.subscriptions.filter(s => s.planId === p.id);
          return (
            <section key={p.id} className={`panel plan-card ${p.active ? '' : 'off'}`}>
              <div className="row between"><h2 style={{ fontSize: 17 }}>{p.name}</h2>
                <span className="row">{p.active ? <span className="pill t-success">Active</span> : <span className="pill t-neutral">Inactive</span>}
                  <Menu width={190} trigger={t => <button className="ibtn" aria-label={`Actions for ${p.name}`} {...t}><MoreHorizontal size={16} /></button>}>{close => <>
                    <button className="pop-item" onClick={() => { close(); setEdit(p); }}><Pencil size={15} />Edit plan</button>
                    <button className="pop-item" onClick={() => { close(); savePlan({ ...p, active: !p.active }); toast(`${p.name} ${p.active ? 'deactivated' : 'activated'}.`); }}><Power size={15} />{p.active ? 'Deactivate' : 'Activate'}</button>
                    <hr /><button className="pop-item danger" disabled={subs.length > 0} title={subs.length ? 'Move its subscriptions to another plan first' : undefined} onClick={() => { close(); setDrop(p); }}><Trash2 size={15} />Delete</button>
                  </>}</Menu></span>
              </div>
              <p className="muted small">{p.description}</p>
              <div className="plan-price">{inr(p.monthly, 0)}<small> / month</small></div>
              <div className="small">+ <b>{inr(p.perLead)}</b> per lead · up to <b>{p.maxUsers}</b> users</div>
              <div>{PLAN_FEATURES.map(([k, label]) => <div key={k} className={`feat ${p.features.includes(k) ? '' : 'no'}`}>{p.features.includes(k) ? <Check size={14} color="var(--success)" /> : <X size={14} />}{label}</div>)}</div>
              <div className="muted small" style={{ marginTop: 'auto' }}>{subs.length ? `Used by ${subs.map(s => orgName(s.orgId)).join(', ')}` : 'No organizations yet'}</div>
              <button className="btn btn-secondary btn-sm" onClick={() => setEdit(p)}><Pencil size={14} />Edit plan</button>
            </section>
          );
        })}
      </div>
      <Panel title="Subscriptions" text={`${db.subscriptions.length} organizations`} flush>
        <Paged rows={db.subscriptions} noun="subscriptions">{page => (<div className="tbl-wrap"><table className="tbl"><thead><tr><th>Organization</th><th>Plan</th><th>Status</th><th>Started</th><th>Features</th><th>Last change</th></tr></thead><tbody>
          {page.map(s => {
            const p = db.plans.find(x => x.id === s.planId);
            const h = s.history[0];
            return <tr key={s.id}><td className="strong">{orgName(s.orgId)}</td><td>{p?.name ?? 'Removed plan'}</td><td><Pill map={SUB_STATUS} value={s.status} /></td><td>{fmtDate(s.startedAt)}</td><td title={p?.features.map(k => FEATURE_LABEL[k]).join(', ')}>{p ? plural(p.features.length, 'feature') : '—'}</td><td className="muted">{h ? `${fmtDate(h.at)}, ${h.by}` : '—'}</td></tr>;
          })}
        </tbody></table></div>)}</Paged>
      </Panel>
      {edit ? <PlanDrawer plan={edit} onClose={() => setEdit(null)} /> : null}
      {drop ? <Confirm title={`Delete ${drop.name}?`} text="No organization uses this plan. It will be removed permanently." action="Delete plan" onConfirm={() => { deletePlan(drop.id); toast(`${drop.name} deleted.`); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
