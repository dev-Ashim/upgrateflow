import { useState } from 'react';
import { ArrowRight, Plus, Trash2, UsersRound, Webhook, Braces } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { uid } from '../../utils/format';
import { API_AUTH, API_STATUS, mappingSummary } from '../../utils/apiIntegrations';
import { defaultWebhookMapping } from '../../utils/webhooks';
import {
  CONDITION_FIELDS, DELAY_PRESETS, DEST_TYPES, NO_VALUE, OPERATORS, RULE_SOURCES, TRIGGERS,
  conditionText, delayText, sourceLabel, valueChoices,
} from '../../services/automationEngine';
import { FieldMapping } from '../webhooks/WebhookDrawer';
import Switch from '../common/Switch';
import PickList from '../forms/PickList';
import { BaseDrawer } from '../drawers';
import { Field, KV, Segment, Select, Sim } from '../ui';

const SECTIONS = [
  ['general', 'General'], ['trigger', 'Trigger'], ['sources', 'Lead source'], ['conditions', 'Conditions'],
  ['delay', 'Schedule'], ['destination', 'Destination'], ['mapping', 'Field mapping'], ['review', 'Review'],
];

export const blankRule = orgId => ({
  orgId, name: '', description: '', trigger: 'lead_created', sources: ['facebook'], conditions: [], logic: 'and',
  delay: { preset: '30', value: 30, unit: 'minutes' }, destination: { type: 'api', id: null },
  mappingMode: 'integration', mapping: defaultWebhookMapping(), status: 'active',
});

/** Create or edit an automation rule. Multi-section configuration in an extra-large drawer. */
export default function RuleDrawer({ rule, onClose }) {
  const { db, scoped, myOrgs, isSuper, saveRule } = useApp();
  const editing = Boolean(rule.id);
  const [sec, setSec] = useState('general');
  const [f, setF] = useState(() => ({ mappingMode: 'integration', mapping: defaultWebhookMapping(), ...rule, conditions: rule.conditions.map(c => ({ ...c })) }));
  const [err, setErr] = useState({});
  const set = part => setF(x => ({ ...x, ...part }));
  const idx = SECTIONS.findIndex(s => s[0] === sec);
  const org = db.organizations.find(o => o.id === f.orgId);

  const apis = scoped.apiIntegrations.filter(a => a.orgId === f.orgId);
  const hooks = scoped.webhooks.filter(w => w.orgId === f.orgId);
  const pods = scoped.pods.filter(p => p.orgId === f.orgId);
  const destList = { api: apis, webhook: hooks, pod: pods }[f.destination.type];
  const dest = destList.find(d => d.id === f.destination.id);
  const sample = scoped.leads.find(l => l.orgId === f.orgId);

  const setCond = (id, part) => set({ conditions: f.conditions.map(c => (c.id === id ? { ...c, ...part } : c)) });
  const addCond = () => set({ conditions: [...f.conditions, { id: uid('c'), field: 'status', op: 'equals', value: 'new' }] });

  const validate = status => {
    const e = {};
    if (!f.name.trim()) e.name = 'Enter a rule name.';
    else if (db.automationRules.some(r => r.id !== f.id && r.orgId === f.orgId && r.name.toLowerCase() === f.name.trim().toLowerCase())) e.name = 'This organization already has a rule with this name.';
    if (status === 'active') {
      if (f.trigger === 'lead_from_source' && !f.sources.length) e.sources = 'Choose at least one lead source.';
      if (f.trigger === 'matches_conditions' && !f.conditions.length) e.conditions = 'Add at least one condition.';
      if (f.conditions.some(c => !NO_VALUE.has(c.op) && !String(c.value).trim())) e.conditions = 'Every condition needs a value.';
      if (f.delay.preset === 'custom' && (!(Number(f.delay.value) > 0) || !Number.isFinite(Number(f.delay.value)))) e.delay = 'Enter a delay greater than zero.';
      if (!dest) e.destination = 'Choose a destination.';
      else if ((f.destination.type === 'api' || f.destination.type === 'webhook') && dest.status !== 'active') e.destination = `${dest.name} is inactive. Activate it or choose another destination.`;
      if (f.mappingMode === 'custom' && f.destination.type !== 'pod') {
        const t = f.mapping.map(m => m.target.trim());
        if (!f.mapping.length || t.some(x => !x)) e.mapping = 'Every mapping needs a destination field name.';
        else if (new Set(t).size !== t.length) e.mapping = 'Two mappings use the same destination field.';
      }
    }
    setErr(e);
    const order = { name: 'general', sources: 'sources', conditions: 'conditions', delay: 'delay', destination: 'destination', mapping: 'mapping' };
    const first = Object.keys(e)[0];
    if (first) setSec(order[first]);
    return !first;
  };

  const save = status => {
    if (!validate(status)) return;
    saveRule({ ...f, name: f.name.trim(), description: f.description.trim(), status, delay: { ...f.delay, value: Number(f.delay.value) || 0 } });
    onClose();
  };

  const footer = <>
    <button type="button" className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={onClose}>Cancel</button>
    <button type="button" className="btn btn-secondary" onClick={() => save(editing && f.status === 'paused' ? 'paused' : 'draft')}>{editing && f.status === 'paused' ? 'Save (paused)' : 'Save as draft'}</button>
    {idx > 0 ? <button type="button" className="btn btn-secondary" onClick={() => setSec(SECTIONS[idx - 1][0])}>Back</button> : null}
    {sec !== 'review' ? <button type="button" className="btn btn-primary" onClick={() => setSec(SECTIONS[idx + 1][0])}>Next<ArrowRight size={15} /></button>
      : <button type="button" className="btn btn-primary" onClick={() => save('active')}>Activate rule</button>}
  </>;

  const destIcon = { api: Braces, webhook: Webhook, pod: UsersRound }[f.destination.type];
  const DestIcon = destIcon;

  return (
    <BaseDrawer size="xl" title={editing ? `Edit ${rule.name}` : 'Create automation rule'} description={<span className="row">Transfer matching leads automatically. <Sim>Simulated engine</Sim></span>} onClose={onClose} footer={footer}>
      <div className="rule-grid">
        <nav className="rule-nav" aria-label="Rule sections">
          {SECTIONS.map(([k, label], i) => {
            const bad = { general: err.name, sources: err.sources, conditions: err.conditions, delay: err.delay, destination: err.destination, mapping: err.mapping }[k];
            return <button key={k} type="button" className={`rule-step ${sec === k ? 'on' : ''} ${bad ? 'bad' : ''}`} aria-current={sec === k ? 'step' : undefined} onClick={() => setSec(k)}><span className="n">{i + 1}</span>{label}</button>;
          })}
        </nav>
        <div className="rule-body">
          {sec === 'general' ? <>
            <h3 className="rule-h">General information</h3>
            <Field label="Rule name" error={err.name}><input className="inp" value={f.name} onChange={e => set({ name: e.target.value })} placeholder="Facebook Auto Transfer" autoFocus /></Field>
            <Field label="Description"><textarea className="inp" rows={3} value={f.description} onChange={e => set({ description: e.target.value })} placeholder="What this rule does and why" /></Field>
            <Field label="Organization">{isSuper ? <Select label="Organization" value={f.orgId} onChange={v => set({ orgId: v, destination: { ...f.destination, id: null } })} options={myOrgs.map(o => [o.id, o.name])} /> : <input className="inp" disabled value={org?.name ?? ''} />}</Field>
            <div className="li" style={{ padding: '10px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">Enable rule</span><span className="muted small">{f.status === 'active' ? 'The rule runs as soon as you activate it.' : 'Saved but not running.'}</span></span><Switch checked={f.status === 'active'} onChange={v => set({ status: v ? 'active' : editing ? 'paused' : 'draft' })} ariaLabel="Enable rule" /></div>
          </> : null}

          {sec === 'trigger' ? <>
            <h3 className="rule-h">When should this automation run?</h3>
            <PickList name="trigger" label="Trigger" value={f.trigger} onChange={v => set({ trigger: v })} searchable={false} items={Object.entries(TRIGGERS).map(([k, t]) => ({ id: k, label: t.label, sub: { lead_created: 'Every new lead, from any channel, is checked.', lead_from_source: 'Only leads from the sources you choose next.', status_changed: 'Runs when someone changes a lead’s status.', matches_conditions: 'Any new lead that meets your conditions.' }[k] }))} />
          </> : null}

          {sec === 'sources' ? <>
            <h3 className="rule-h">Lead source</h3>
            <p className="muted small" style={{ marginBottom: 10 }}>{f.sources.length ? 'Only leads from the selected sources trigger this rule.' : 'No source selected: leads from every source are checked.'}</p>
            {err.sources ? <div className="banner t-error" role="alert">{err.sources}</div> : null}
            <PickList multiple name="sources" label="Lead sources" value={f.sources} onChange={v => set({ sources: v })} searchable placeholder="Search sources"
              items={RULE_SOURCES.map(([k, label]) => ({ id: k, label, sub: f.sources.includes(k) ? 'Selected' : 'Not selected' }))} />
          </> : null}

          {sec === 'conditions' ? <>
            <h3 className="rule-h row between">Conditions <button type="button" className="btn btn-secondary btn-sm" onClick={addCond}><Plus size={14} />Add condition</button></h3>
            {err.conditions ? <div className="banner t-error" role="alert">{err.conditions}</div> : null}
            {f.conditions.length > 1 ? <Field label="Match" group><Segment label="Condition logic" value={f.logic} onChange={v => set({ logic: v })} options={[['and', 'All conditions (AND)'], ['or', 'Any condition (OR)']]} /></Field> : null}
            {!f.conditions.length ? <p className="muted">No conditions: every lead from the chosen sources matches.</p> : f.conditions.map((c, i) => {
              const choices = valueChoices(c.field);
              return (
                <div key={c.id}>
                  {i ? <div className="cond-join">{f.logic === 'or' ? 'OR' : 'AND'}</div> : null}
                  <div className="cond-row">
                    <Select label="Field" value={c.field} onChange={v => setCond(c.id, { field: v, value: valueChoices(v)?.[0]?.[0] ?? '' })} options={CONDITION_FIELDS.map(([k, label]) => [k, label])} />
                    <Select label="Operator" value={c.op} onChange={v => setCond(c.id, { op: v })} options={Object.entries(OPERATORS)} />
                    {NO_VALUE.has(c.op) ? <span className="muted small" style={{ alignSelf: 'center' }}>No value needed</span>
                      : choices && (c.op === 'equals' || c.op === 'not_equals') ? <Select label="Value" value={c.value} onChange={v => setCond(c.id, { value: v })} options={choices} />
                        : <input className="inp" aria-label="Value" value={c.value} onChange={e => setCond(c.id, { value: e.target.value })} placeholder="Value" />}
                    <button type="button" className="ibtn" aria-label="Remove condition" onClick={() => set({ conditions: f.conditions.filter(x => x.id !== c.id) })}><Trash2 size={15} /></button>
                  </div>
                </div>
              );
            })}
            <div className="chips" style={{ marginTop: 14 }}>
              <span className="muted small">Quick add:</span>
              {[['source', 'equals', 'facebook'], ['status', 'equals', 'new'], ['campaign', 'contains', ''], ['phone', 'not_empty', ''], ['email', 'not_empty', '']].map(([field, op, value]) => (
                <button key={field + op} type="button" className="tag" style={{ border: 0, cursor: 'pointer' }} onClick={() => set({ conditions: [...f.conditions, { id: uid('c'), field, op, value }] })}>+ {conditionText({ field, op, value: value || '…' })}</button>
              ))}
            </div>
          </> : null}

          {sec === 'delay' ? <>
            <h3 className="rule-h">Schedule / delay</h3>
            {err.delay ? <div className="banner t-error" role="alert">{err.delay}</div> : null}
            <PickList name="delay" label="Delay" value={f.delay.preset} onChange={v => set({ delay: { ...f.delay, preset: v, value: v === 'custom' ? f.delay.value || 2 : Number(v) } })} searchable={false} items={DELAY_PRESETS.map(([k, label]) => ({ id: k, label }))} />
            {f.delay.preset === 'custom' ? <div className="cols-2" style={{ marginTop: 6 }}>
              <Field label="Delay value"><input className="inp" type="number" min="1" value={f.delay.value} onChange={e => set({ delay: { ...f.delay, value: e.target.value } })} /></Field>
              <Field label="Unit" group><Segment label="Delay unit" value={f.delay.unit} onChange={v => set({ delay: { ...f.delay, unit: v } })} options={[['minutes', 'Minutes'], ['hours', 'Hours'], ['days', 'Days']]} /></Field>
            </div> : null}
            <div className="flow-mini"><span>{f.sources.length ? f.sources.map(sourceLabel).join(', ') : 'Any'} lead received</span><ArrowRight size={14} /><span>Wait {delayText(f.delay).toLowerCase()}</span><ArrowRight size={14} /><span>Transfer automatically</span></div>
          </> : null}

          {sec === 'destination' ? <>
            <h3 className="rule-h">Destination</h3>
            {err.destination ? <div className="banner t-error" role="alert">{err.destination}</div> : null}
            <Field label="Destination type" group><Segment label="Destination type" value={f.destination.type} onChange={v => set({ destination: { type: v, id: null } })} options={Object.entries(DEST_TYPES)} /></Field>
            {!destList.length ? <p className="muted">No {DEST_TYPES[f.destination.type].toLowerCase()}s in {org?.name}. Create one first.</p> : (
              <PickList name="dest" label="Destination" value={f.destination.id} onChange={id => set({ destination: { ...f.destination, id } })} placeholder="Search destinations"
                items={destList.map(d => ({
                  id: d.id, label: d.name,
                  icon: <span className="lic t-info"><DestIcon size={15} /></span>,
                  sub: f.destination.type === 'pod' ? `${d.leadName} · ${d.members} members` : `${d.method} ${d.url}${f.destination.type === 'api' ? ` · ${API_AUTH[d.authType]}` : ''}`,
                  right: f.destination.type === 'pod' ? null : <span className={`pill t-${d.status === 'active' ? 'success' : 'neutral'}`}>{d.status === 'active' ? 'Active' : 'Inactive'}</span>,
                }))} />
            )}
            {dest && f.destination.type !== 'pod' ? <div className="sec" style={{ marginTop: 8 }}><h3>Connection information</h3>
              <KV rows={[['Endpoint', <span className="mono">{dest.method} {dest.url}</span>], ['Status', f.destination.type === 'api' ? API_STATUS[dest.status].label : dest.status === 'active' ? 'Active' : 'Inactive'], ['Timeout', `${dest.timeout} seconds`], ['Retries', dest.retries]]} />
            </div> : null}
          </> : null}

          {sec === 'mapping' ? <>
            <h3 className="rule-h">Field mapping</h3>
            {f.destination.type === 'pod' ? <p className="muted">Pods receive the whole lead inside UpgrateFlow, so no field mapping is needed.</p> : <>
              {err.mapping ? <div className="banner t-error" role="alert">{err.mapping}</div> : null}
              <Field label="Payload" group><Segment label="Mapping mode" value={f.mappingMode} onChange={v => set({ mappingMode: v })} options={[['integration', `Use the ${f.destination.type === 'api' ? 'integration' : 'webhook'}'s mapping`], ['custom', 'Custom mapping for this rule']]} /></Field>
              {f.mappingMode === 'integration' ? (
                !dest ? <p className="muted">Choose a destination first.</p> : f.destination.type === 'api' ? (
                  <div className="tbl-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}><table className="tbl"><thead><tr><th>Destination field</th><th>UpgrateFlow value</th></tr></thead>
                    <tbody>{mappingSummary(dest.body).map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td>{v}</td></tr>)}</tbody></table></div>
                ) : <p className="muted">The webhook’s own field mapping ({dest.mapping.length} fields) is used.</p>
              ) : <FieldMapping mapping={f.mapping} onChange={v => set({ mapping: v })} sample={sample} org={org} />}
            </>}
          </> : null}

          {sec === 'review' ? <>
            <h3 className="rule-h">Review and save</h3>
            <div className="review-card">
              <KV rows={[
                ['Rule name', f.name || <span className="err">Not set</span>],
                ['Organization', org?.name],
                ['Trigger', TRIGGERS[f.trigger].short],
                ['Source', f.sources.length ? f.sources.map(sourceLabel).join(', ') : 'All sources'],
                ['Condition', f.conditions.length ? f.conditions.map(conditionText).join(f.logic === 'or' ? ' OR ' : ' AND ') : 'None'],
                ['Delay', delayText(f.delay)],
                ['Destination', dest?.name ?? <span className="err">Not chosen</span>],
                ['Transfer method', { api: 'API', webhook: 'Webhook', pod: 'Pod assignment' }[f.destination.type]],
                ['Field mapping', f.destination.type === 'pod' ? 'Not needed' : f.mappingMode === 'custom' ? `Custom (${f.mapping.length} fields)` : 'From destination'],
                ['Status', 'Active when you click Activate rule, or Draft'],
              ]} />
            </div>
            {Object.keys(err).length ? <div className="banner t-error" role="alert" style={{ marginTop: 12 }}>Fix the highlighted sections before activating.</div> : null}
          </> : null}
        </div>
      </div>
    </BaseDrawer>
  );
}
