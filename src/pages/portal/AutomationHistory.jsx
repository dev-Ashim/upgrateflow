import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Ban, RotateCcw, Zap } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { fmtDateTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { DEST_TYPES, EXEC_STATUS, sourceLabel } from '../../services/automationEngine';
import DataTable from '../../components/table/DataTable';
import { BaseDrawer } from '../../components/drawers';
import { Empty, KV, Kpi, PageHead, Pill, SearchBox, Segment, Select, Sim } from '../../components/ui';

function ExecutionDrawer({ exec, onClose }) {
  const { orgName, retryExecution, cancelExecution, db } = useApp();
  const navigate = useNavigate();
  const e = db.automationExecutions.find(x => x.id === exec.id) || exec;
  const transfer = e.transferId && db.leadTransfers.find(t => t.id === e.transferId);
  return (
    <BaseDrawer size="md" title={`Execution ${e.id}`} description={<span className="row"><Pill map={EXEC_STATUS} value={e.status} /><Sim /></span>} onClose={onClose}
      footer={<>
        {e.status === 'scheduled' ? <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={() => cancelExecution(e.id)}><Ban size={15} />Cancel</button> : null}
        {transfer ? <button className="btn btn-secondary" onClick={() => { onClose(); navigate(`/transfers?transfer=${transfer.id}`); }}>View transfer</button> : null}
        {e.status === 'failed' || e.status === 'cancelled' ? <button className="btn btn-primary" onClick={() => retryExecution(e.id)}><RotateCcw size={15} />Retry now</button> : null}
        {e.status === 'scheduled' ? <button className="btn btn-primary" onClick={() => retryExecution(e.id)}><Zap size={15} />Run now</button> : null}
        {e.status === 'completed' || e.status === 'processing' ? <button className="btn btn-secondary" onClick={onClose}>Close</button> : null}
      </>}>
      <KV rows={[
        ['Execution ID', <span className="mono">{e.id}</span>],
        ['Rule', e.ruleName],
        ['Organization', orgName(e.orgId)],
        ['Lead', `${e.leadName} (${e.leadId})`],
        ['Lead source', sourceLabel(e.source)],
        ['Created', fmtDateTime(e.createdAt)],
        ['Scheduled time', `${fmtDateTime(e.scheduledAt)}${e.status === 'scheduled' ? ` (${Date.parse(e.scheduledAt) > Date.now() ? 'in ' + Math.max(1, Math.round((Date.parse(e.scheduledAt) - Date.now()) / 60000)) + ' min' : 'due now'})` : ''}`],
        ['Execution time', e.executedAt ? fmtDateTime(e.executedAt) : '—'],
        ['Destination', `${e.destination.name} (${DEST_TYPES[e.destination.type]})`],
        ['Attempts', e.attempts],
        ['Transfer', e.transferId ? <span className="mono">{e.transferId}</span> : '—'],
        e.error ? ['Error', <span style={{ color: 'var(--error)' }}>{e.error}</span>] : null,
      ]} />
      {transfer?.payload?.length ? <div className="sec" style={{ marginTop: 16 }}><h3>Payload sent</h3><pre className="code">{JSON.stringify(transfer.payload[0], null, 2)}</pre></div> : null}
      {transfer?.response ? <div className="sec"><h3>Response</h3><pre className="code">{JSON.stringify(transfer.response, null, 2)}</pre></div> : null}
    </BaseDrawer>
  );
}

export default function AutomationHistory() {
  const { scoped, runDueAutomations, retryExecution } = useApp();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [rule, setRule] = useState(params.get('rule') || 'all');
  const [open, setOpen] = useState(null);
  const all = scoped.executions;
  const rows = all.filter(e => (status === 'all' || e.status === status) && (rule === 'all' || e.ruleId === rule));
  const due = all.filter(e => e.status === 'scheduled');
  const dueNow = due.filter(e => Date.parse(e.scheduledAt) <= Date.now());
  const current = all.find(e => e.id === open);
  const ruleOpts = [['all', 'All rules'], ...scoped.rules.map(r => [r.id, r.name])];

  const columns = [
    { key: 'id', label: 'Execution ID', render: e => <span className="mono strong">{e.id}</span> },
    { key: 'ruleName', label: 'Rule name' },
    { key: 'leadId', label: 'Lead', sortValue: e => e.leadName, search: e => `${e.leadName} ${e.leadId}`, render: e => <span className="stack" style={{ gap: 0 }}><span className="clip">{e.leadName}</span><span className="muted small mono">{e.leadId}</span></span> },
    { key: 'source', label: 'Lead source', sortValue: e => sourceLabel(e.source), render: e => sourceLabel(e.source) },
    { key: 'scheduledAt', label: 'Scheduled time', className: 'num', render: e => fmtDateTime(e.scheduledAt) },
    { key: 'executedAt', label: 'Execution time', className: 'num', sortValue: e => e.executedAt || '', render: e => (e.executedAt ? fmtDateTime(e.executedAt) : <span className="muted">—</span>) },
    { key: 'dest', label: 'Destination', sortValue: e => e.destination.name, render: e => <span className="clip" style={{ display: 'block', maxWidth: 180 }}>{e.destination.name}</span> },
    { key: 'status', label: 'Status', render: e => <Pill map={EXEC_STATUS} value={e.status} /> },
  ];

  return (
    <>
      <PageHead title="Automation history" text="Every automated transfer the rules engine has scheduled or run.">
        <Sim>Simulated scheduler</Sim>
        <button className="btn btn-secondary" disabled={!dueNow.length} onClick={() => runDueAutomations(false)}>Run due now ({dueNow.length})</button>
        <button className="btn btn-primary" disabled={!due.length} onClick={() => runDueAutomations(true)}><Zap size={15} />Run all scheduled ({due.length})</button>
      </PageHead>
      <div className="panel kpis" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))' }}>
        {Object.entries(EXEC_STATUS).map(([k, s]) => <Kpi key={k} label={s.label} value={num(all.filter(e => e.status === k).length)} onClick={() => setStatus(k)} />)}
      </div>
      <section className="panel">
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search execution, rule or lead" />
          <Segment label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ...Object.entries(EXEC_STATUS).map(([k, s]) => [k, s.label])]} />
          <Select label="Rule" value={rule} onChange={setRule} options={ruleOpts} />
        </div>
        <DataTable columns={columns} rows={rows} search={q} resetKey={[status, rule]} noun="executions" onRowClick={e => setOpen(e.id)}
          actions={e => (e.status === 'failed' ? <button className="btn btn-ghost btn-sm" onClick={() => retryExecution(e.id)}><RotateCcw size={14} />Retry</button> : <button className="btn btn-ghost btn-sm" onClick={() => setOpen(e.id)}>View</button>)}
          empty={<Empty icon={Zap} title={all.length ? 'No executions match' : 'No executions yet'} text={all.length ? 'Try another search or filter.' : 'When a new lead matches an active rule, its scheduled transfer appears here.'} />} />
      </section>
      {due.length ? <p className="muted small" style={{ marginTop: 10 }}>Next scheduled: {plural(due.length, 'execution')}, the earliest at {fmtDateTime(due.map(e => e.scheduledAt).sort()[0])}. The scheduler checks every 5 seconds while the app is open.</p> : null}
      {current ? <ExecutionDrawer key={current.id} exec={current} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
