import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, Eye, FlaskConical, History, Pause, Pencil, Play, Plus, Trash2, Zap } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { fmtDateTime, relTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { DEST_TYPES, EXEC_STATUS, RULE_SOURCES, RULE_STATUS, TRIGGERS, conditionText, delayText, sourceLabel } from '../../services/automationEngine';
import RuleDrawer, { blankRule } from '../../components/automation/RuleDrawer';
import DataTable from '../../components/table/DataTable';
import PickList from '../../components/forms/PickList';
import { BaseDrawer } from '../../components/drawers';
import { Confirm, Empty, Field, KV, Kpi, Menu, PageHead, Pill, SearchBox, Segment, Select, Sim } from '../../components/ui';
import { LEAD_STATUS } from '../../config/brand';

const destName = (rule, s) => {
  const d = rule.destination;
  const list = { api: s.apiIntegrations, webhook: s.webhooks, pod: s.pods }[d.type] || [];
  return list.find(x => x.id === d.id)?.name ?? 'Not set';
};

function RuleDetail({ rule, onClose, onEdit }) {
  const { scoped, orgName } = useApp();
  const navigate = useNavigate();
  const runs = scoped.executions.filter(e => e.ruleId === rule.id);
  return (
    <BaseDrawer size="lg" title={rule.name} description={rule.description || 'No description'} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => { onClose(); navigate(`/automation-history?rule=${rule.id}`); }}><History size={15} />Execution history</button>
        <button className="btn btn-primary" onClick={onEdit}><Pencil size={15} />Edit rule</button>
      </>}>
      <div className="sec"><h3>Configuration</h3>
        <KV rows={[
          ['Rule ID', <span className="mono">{rule.id}</span>],
          ['Organization', orgName(rule.orgId)],
          ['Status', <Pill map={RULE_STATUS} value={rule.status} />],
          ['Trigger', TRIGGERS[rule.trigger].short],
          ['Lead source', rule.sources.length ? rule.sources.map(sourceLabel).join(', ') : 'All sources'],
          ['Conditions', rule.conditions.length ? rule.conditions.map(conditionText).join(rule.logic === 'or' ? ' OR ' : ' AND ') : 'None'],
          ['Delay', delayText(rule.delay)],
          ['Destination', `${destName(rule, scoped)} (${DEST_TYPES[rule.destination.type]})`],
          ['Field mapping', rule.destination.type === 'pod' ? 'Not needed' : rule.mappingMode === 'custom' ? `Custom, ${rule.mapping.length} fields` : 'From destination'],
          ['Created', fmtDateTime(rule.createdAt)],
          ['Last triggered', rule.lastTriggered ? fmtDateTime(rule.lastTriggered) : 'Never'],
        ]} />
      </div>
      <div className="sec"><h3>Statistics</h3>
        <div className="panel kpis k4" style={{ marginBottom: 0 }}>
          <Kpi label="Executions" value={num(runs.length)} />
          <Kpi label="Scheduled" value={num(runs.filter(e => e.status === 'scheduled').length)} />
          <Kpi label="Completed" value={num(runs.filter(e => e.status === 'completed').length)} />
          <Kpi label="Failed" value={num(runs.filter(e => e.status === 'failed').length)} />
        </div>
      </div>
      <div className="sec"><h3>Recent executions</h3>
        {!runs.length ? <p className="muted small">This rule has not run yet.</p> : runs.slice(0, 8).map(e => (
          <div key={e.id} className="li" style={{ padding: '8px 0' }}><span className="mono small">{e.id}</span><span className="grow clip">{e.leadName}</span><span className="muted small">{relTime(e.executedAt || e.scheduledAt)}</span><Pill map={EXEC_STATUS} value={e.status} /></div>
        ))}
      </div>
    </BaseDrawer>
  );
}

/** Adds a demo lead so the engine can be watched end to end. */
function SimulateLeadDrawer({ onClose }) {
  const { simulateLead, scoped } = useApp();
  const [source, setSource] = useState('facebook');
  const [status, setStatus] = useState('new');
  const [campaign, setCampaign] = useState('');
  const [noPhone, setNoPhone] = useState(false);
  const active = scoped.rules.filter(r => r.status === 'active').length;
  const submit = () => { simulateLead({ source, status, campaign: campaign.trim(), noPhone }); onClose(); };
  return (
    <BaseDrawer size="md" title="Simulate a new lead" description={<span className="row">Creates a demo lead and runs it through {plural(active, 'active rule')}. <Sim /></span>} onClose={onClose} onSave={submit} saveLabel="Add demo lead">
      <Field label="Lead source" group><PickList name="sim-src" label="Lead source" value={source} onChange={setSource} searchable={false} items={RULE_SOURCES.filter(([k]) => k !== 'website').map(([k, label]) => ({ id: k, label }))} /></Field>
      <Field label="Lead status"><Select label="Lead status" value={status} onChange={setStatus} options={Object.entries(LEAD_STATUS).map(([k, s]) => [k, s.label])} /></Field>
      <Field label="Campaign" hint="Leave empty to use the account’s campaign."><input className="inp" value={campaign} onChange={e => setCampaign(e.target.value)} placeholder="Campaign A" /></Field>
      <label className="chk"><input type="checkbox" checked={noPhone} onChange={e => setNoPhone(e.target.checked)} />Leave the phone number empty (to test “Phone is not empty”)</label>
    </BaseDrawer>
  );
}

export default function AutomationRules() {
  const { scoped, scope, can, setRuleStatus, duplicateRule, deleteRule, runDueAutomations } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [edit, setEdit] = useState(params.get('new') ? blankRule(scope) : null);
  const [view, setView] = useState(null);
  const [drop, setDrop] = useState(null);
  const [sim, setSim] = useState(false);
  const may = can('integrations.edit');
  const rules = scoped.rules;
  const rows = rules.filter(r => status === 'all' || r.status === status);
  const execs = scoped.executions;
  const auto = scoped.leadTransfers.filter(t => t.type === 'automated');
  const due = execs.filter(e => e.status === 'scheduled');
  const viewing = rules.find(r => r.id === view);

  const columns = [
    { key: 'name', label: 'Rule name', render: r => <span className="stack" style={{ gap: 0 }}><span className="strong clip">{r.name}</span><span className="muted small">{TRIGGERS[r.trigger].short}</span></span> },
    { key: 'sources', label: 'Lead source', sortValue: r => r.sources.map(sourceLabel).join(', '), render: r => <span className="clip" style={{ display: 'block', maxWidth: 180 }}>{r.sources.length ? r.sources.map(sourceLabel).join(', ') : 'All sources'}</span> },
    { key: 'conditions', label: 'Conditions', sortValue: r => r.conditions.length, render: r => (r.conditions.length ? <span className="clip" style={{ display: 'block', maxWidth: 220 }} title={r.conditions.map(conditionText).join(r.logic === 'or' ? ' OR ' : ' AND ')}>{conditionText(r.conditions[0])}{r.conditions.length > 1 ? ` +${r.conditions.length - 1}` : ''}</span> : <span className="muted">None</span>) },
    { key: 'dest', label: 'Destination', sortValue: r => destName(r, scoped), render: r => <span className="stack" style={{ gap: 0 }}><span className="clip">{destName(r, scoped)}</span><span className="muted small">{DEST_TYPES[r.destination.type]}</span></span> },
    { key: 'delay', label: 'Delay', sortValue: r => r.delay.value, render: r => delayText(r.delay) },
    { key: 'status', label: 'Status', render: r => <Pill map={RULE_STATUS} value={r.status} /> },
    { key: 'lastTriggered', label: 'Last triggered', sortValue: r => r.lastTriggered || '', render: r => (r.lastTriggered ? relTime(r.lastTriggered) : 'Never') },
  ];

  const actions = r => (
    <Menu title={r.name} trigger={p => <button className="btn btn-secondary btn-sm" aria-label={`Actions for ${r.name}`} {...p}>Actions</button>}>{close => <>
      <button className="pop-item" onClick={() => { close(); setView(r.id); }}><Eye size={15} />View</button>
      {may ? <button className="pop-item" onClick={() => { close(); setEdit(r); }}><Pencil size={15} />Edit</button> : null}
      {may && r.status === 'active' ? <button className="pop-item" onClick={() => { close(); setRuleStatus(r.id, 'paused'); }}><Pause size={15} />Pause</button> : null}
      {may && r.status !== 'active' ? <button className="pop-item" onClick={() => { close(); setRuleStatus(r.id, 'active'); }}><Play size={15} />Activate</button> : null}
      {may ? <button className="pop-item" onClick={() => { close(); duplicateRule(r.id); }}><Copy size={15} />Duplicate</button> : null}
      <button className="pop-item" onClick={() => { close(); navigate(`/automation-history?rule=${r.id}`); }}><History size={15} />View execution history</button>
      {can('integrations.delete') ? <><hr /><button className="pop-item danger" onClick={() => { close(); setDrop(r); }}><Trash2 size={15} />Delete</button></> : null}
    </>}</Menu>
  );

  return (
    <>
      <PageHead title="Automation rules" text="Create a rule once and matching leads are transferred automatically. Manual transfers stay separate, on All leads.">
        <button className="btn btn-secondary" onClick={() => setSim(true)}><FlaskConical size={15} />Simulate new lead</button>
        <button className="btn btn-secondary" disabled={!due.length} onClick={() => runDueAutomations(true)} title="Runs every scheduled execution now, without waiting for its delay"><Zap size={15} />Run due automations{due.length ? ` (${due.length})` : ''}</button>
        {may ? <button className="btn btn-primary" onClick={() => setEdit(blankRule(scope))}><Plus size={16} />Create rule</button> : null}
      </PageHead>
      <div className="panel kpis" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))' }}>
        <Kpi label="Total rules" value={num(rules.length)} onClick={() => setStatus('all')} />
        <Kpi label="Active rules" value={num(rules.filter(r => r.status === 'active').length)} onClick={() => setStatus('active')} />
        <Kpi label="Paused rules" value={num(rules.filter(r => r.status === 'paused').length)} onClick={() => setStatus('paused')} />
        <Kpi label="Automated transfers" value={num(auto.length)} detail={`${num(due.length)} scheduled`} onClick={() => navigate('/transfers?type=automated')} />
        <Kpi label="Failed automated transfers" value={num(execs.filter(e => e.status === 'failed').length)} onClick={() => navigate('/automation-history?status=failed')} />
      </div>
      {due.length ? <div className="banner t-info"><Zap size={16} /><span className="grow">{plural(due.length, 'transfer')} scheduled. The simulated scheduler runs them when their delay ends while this app is open, or run them now.</span><button className="btn btn-secondary btn-sm" onClick={() => navigate('/automation-history?status=scheduled')}>View scheduled</button></div> : null}
      <section className="panel">
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search rules, sources or destinations" />
          <Segment label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['active', 'Active'], ['paused', 'Paused'], ['draft', 'Draft']]} />
        </div>
        <DataTable columns={columns} rows={rows} search={q} searchText={r => `${r.description} ${destName(r, scoped)}`} resetKey={status} noun="rules" onRowClick={r => setView(r.id)} actions={actions}
          empty={<Empty icon={Zap} title={rules.length ? 'No rules match' : 'No automation rules yet'} text={rules.length ? 'Try another search or filter.' : 'Example: send every new Facebook lead to your CRM 30 minutes after it arrives.'}>{!rules.length && may ? <button className="btn btn-primary" onClick={() => setEdit(blankRule(scope))}><Plus size={16} />Create rule</button> : null}</Empty>} />
      </section>
      {edit ? <RuleDrawer key={edit.id || 'new'} rule={edit} onClose={() => setEdit(null)} /> : null}
      {viewing ? <RuleDetail rule={viewing} onClose={() => setView(null)} onEdit={() => { setView(null); setEdit(viewing); }} /> : null}
      {sim ? <SimulateLeadDrawer onClose={() => setSim(false)} /> : null}
      {drop ? <Confirm title={`Delete ${drop.name}?`} text="The rule stops immediately and its scheduled executions are cancelled. Execution history is kept." action="Delete rule" onConfirm={() => deleteRule(drop.id)} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
