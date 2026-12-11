import { useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { fmtDateTime } from '../../utils/dates';
import { num, plural } from '../../utils/format';
import { BaseDrawer } from '../drawers';
import { KV, Pill, Sim } from '../ui';

export const TRANSFER_TYPES = {
  manual_api: { label: 'Manual API Transfer', tone: 'info' },
  pod: { label: 'Pod Transfer', tone: 'violet' },
  automated: { label: 'Automated Transfer', tone: 'gold' },
};

export const TRANSFER_STATUS = {
  pending: { label: 'Pending', tone: 'neutral' },
  processing: { label: 'Processing', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  partially_failed: { label: 'Partially Failed', tone: 'warning' },
  failed: { label: 'Failed', tone: 'error' },
};

export default function TransferDetailDrawer({ transfer: t, onClose }) {
  const { orgName, retryTransfer, db } = useApp();
  const [busy, setBusy] = useState(false);
  const live = db.leadTransfers.find(x => x.id === t.id) || t;
  const canRetry = live.failed?.length > 0 && live.destination.type === 'api' && live.status !== 'processing';
  const retry = async () => { setBusy(true); await retryTransfer(live.id); setBusy(false); };

  return (
    <BaseDrawer size="lg" title={`Transfer ${live.id}`} description={<span className="row"><Pill map={TRANSFER_TYPES} value={live.type} /><Pill map={TRANSFER_STATUS} value={live.status} />{live.destination.type === 'api' ? <Sim /> : null}</span>} onClose={onClose}
      extra={canRetry ? <button className="btn btn-secondary" disabled={busy} onClick={retry}>{busy ? <Loader2 size={15} className="spin" /> : <RotateCcw size={15} />}Retry {plural(live.failed.length, 'failed lead')}</button> : null}>
      <div className="sec"><h3>Summary</h3>
        <KV rows={[
          ['Transfer ID', <span className="mono">{live.id}</span>],
          ['Organization', orgName(live.orgId)],
          ['Started by', live.by || '—'],
          ['Timestamp', fmtDateTime(live.at)],
          ['Lead count', num(live.leadIds.length)],
          ['Destination', `${live.destination.name} (${live.destination.type === 'api' ? 'API integration' : live.destination.type === 'pod' ? 'Pod' : 'Webhook'})`],
          live.endpoint ? ['Endpoint', <span className="mono">{live.method} {live.endpoint}</span>] : null,
          live.ruleId ? ['Automation rule', db.automationRules.find(r => r.id === live.ruleId)?.name ?? live.ruleId] : null,
          live.executionId ? ['Execution', <span className="mono">{live.executionId}</span>] : null,
          live.attempts ? ['Attempts', live.attempts] : null,
        ]} />
      </div>
      <div className="sec"><h3>Selected leads</h3>
        <div className="chips">{live.leadNames.slice(0, 40).map((n, i) => {
          const bad = live.failed?.some(f => f.leadId === live.leadIds[i]);
          return <span key={live.leadIds[i]} className={`tag ${bad ? 't-error' : ''}`}>{n}</span>;
        })}{live.leadNames.length > 40 ? <span className="tag">+{num(live.leadNames.length - 40)} more</span> : null}</div>
      </div>
      {live.failed?.length ? <div className="sec"><h3>Failed records ({live.failed.length})</h3>
        <div className="tbl-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}><table className="tbl"><thead><tr><th>Lead</th><th>Error</th></tr></thead>
          <tbody>{live.failed.map(f => <tr key={f.leadId}><td>{f.leadName}</td><td style={{ whiteSpace: 'normal' }}>{f.error}</td></tr>)}</tbody></table></div>
      </div> : null}
      {live.payload?.length ? <div className="sec"><h3>Payload{live.payload.length < live.leadIds.length ? ` (first ${live.payload.length} of ${live.leadIds.length})` : ''}</h3><pre className="code">{JSON.stringify(live.payload.length === 1 ? live.payload[0] : live.payload, null, 2)}</pre></div> : null}
      {live.response ? <div className="sec"><h3>Response</h3><pre className="code">{JSON.stringify(live.response, null, 2)}</pre></div> : null}
    </BaseDrawer>
  );
}
