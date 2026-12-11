import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import { fmtDateTime } from '../../utils/dates';
import { num } from '../../utils/format';
import DataTable from '../../components/table/DataTable';
import TransferDetailDrawer, { TRANSFER_STATUS, TRANSFER_TYPES } from '../../components/transfers/TransferDetailDrawer';
import { Empty, Kpi, PageHead, Pill, SearchBox, Segment, Sim } from '../../components/ui';

export default function LeadTransfers() {
  const { scoped, orgName } = useApp();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [type, setType] = useState(params.get('type') || 'all');
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [open, setOpen] = useState(params.get('transfer'));
  const all = scoped.leadTransfers;
  const rows = all.filter(t => (type === 'all' || t.type === type) && (status === 'all' || t.status === status));
  const current = all.find(t => t.id === open);
  const leadsMoved = all.filter(t => t.status !== 'failed').reduce((s, t) => s + t.leadIds.length - (t.failed?.length || 0), 0);

  const columns = [
    { key: 'id', label: 'Transfer ID', render: t => <span className="mono strong">{t.id}</span> },
    { key: 'count', label: 'Lead count', className: 'r', sortValue: t => t.leadIds.length, render: t => num(t.leadIds.length) },
    { key: 'integration', label: 'Integration', sortValue: t => t.destination.name, render: t => <span className="clip" title={t.destination.name}>{t.destination.name}</span> },
    { key: 'org', label: 'Organization', sortValue: t => orgName(t.orgId) },
    { key: 'type', label: 'Transfer type', sortValue: t => TRANSFER_TYPES[t.type].label, render: t => <Pill map={TRANSFER_TYPES} value={t.type} /> },
    { key: 'status', label: 'Status', sortValue: t => TRANSFER_STATUS[t.status].label, render: t => <Pill map={TRANSFER_STATUS} value={t.status} /> },
    { key: 'at', label: 'Timestamp', className: 'num', render: t => fmtDateTime(t.at) },
  ];

  return (
    <>
      <PageHead title="Lead transfers" text="Every manual API transfer, pod assignment and automated transfer, with payloads and responses."><Sim>Simulated transfers</Sim></PageHead>
      <div className="panel kpis k4">
        <Kpi label="Total transfers" value={num(all.length)} />
        <Kpi label="Leads moved" value={num(leadsMoved)} />
        <Kpi label="Completed" value={num(all.filter(t => t.status === 'completed').length)} onClick={() => setStatus('completed')} />
        <Kpi label="Failed or partial" value={num(all.filter(t => t.status === 'failed' || t.status === 'partially_failed').length)} onClick={() => setStatus('failed')} />
      </div>
      <section className="panel">
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search transfer ID, integration or lead" />
          <Segment label="Transfer type" value={type} onChange={setType} options={[['all', 'All types'], ['manual_api', 'Manual API'], ['pod', 'Pod'], ['automated', 'Automated']]} />
          <Segment label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ...Object.entries(TRANSFER_STATUS).map(([k, s]) => [k, s.label])]} />
        </div>
        <DataTable columns={columns} rows={rows} search={q} searchText={t => `${t.leadNames.join(' ')} ${t.endpoint ?? ''}`} resetKey={[type, status]} noun="transfers"
          onRowClick={t => setOpen(t.id)} actions={t => <button className="btn btn-ghost btn-sm" onClick={() => setOpen(t.id)}>View</button>}
          empty={<Empty title={all.length ? 'No transfers match' : 'No transfers yet'} text={all.length ? 'Try another search or filter.' : 'Send leads by API or to a pod from All leads, or create an automation rule.'} />} />
      </section>
      {current ? <TransferDetailDrawer key={current.id} transfer={current} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
