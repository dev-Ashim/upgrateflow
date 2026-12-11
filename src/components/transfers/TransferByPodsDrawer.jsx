import { useState } from 'react';
import { CheckCircle2, UsersRound } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { num, plural } from '../../utils/format';
import PickList from '../forms/PickList';
import { BaseDrawer } from '../drawers';
import { PlatformLogo } from '../ui';

/** Assigns selected leads to one destination pod (a sales team) of their organization. */
export default function TransferByPodsDrawer({ leads, onClose, onDone }) {
  const { scoped, orgName, transferToPod } = useApp();
  const [podId, setPodId] = useState(null);
  const [result, setResult] = useState(null);
  const pods = scoped.pods;
  const pod = pods.find(p => p.id === podId);
  const usable = pod ? leads.filter(l => l.orgId === pod.orgId) : [];
  const already = pod ? usable.filter(l => l.podId === pod.id).length : 0;

  const confirm = () => {
    const t = transferToPod(pod, usable);
    setResult(t);
    onDone?.(t);
  };

  return (
    <BaseDrawer size="md" title="Transfer by pods" description={`Assign ${plural(leads.length, 'selected lead')} to a sales pod.`} onClose={onClose}
      footer={result ? <button className="btn btn-primary" onClick={onClose}>Done</button> : <>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!pod || !usable.length} onClick={confirm}>Confirm transfer</button>
      </>}>
      {result ? (
        <div className="empty" role="status"><CheckCircle2 size={38} color="var(--success)" /><h3>{plural(result.leadIds.length, 'lead')} assigned</h3><p>Now with {result.destination.name}. Transfer ID <span className="mono">{result.id}</span>.</p></div>
      ) : <>
        <div className="sec"><h3>Selected leads <span className="pill t-neutral" style={{ marginLeft: 6 }}>{num(leads.length)}</span></h3>
          <div className="stack" style={{ gap: 0, maxHeight: 190, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
            {leads.slice(0, 50).map(l => <div key={l.id} className="li" style={{ padding: '7px 12px' }}><PlatformLogo platform={l.platform} size={16} /><span className="grow clip">{l.name}</span><span className="muted small clip">{l.podName ? `Now: ${l.podName}` : 'Unassigned'}</span></div>)}
            {leads.length > 50 ? <div className="muted small" style={{ padding: '7px 12px' }}>and {num(leads.length - 50)} more</div> : null}
          </div>
        </div>
        <div className="sec"><h3>Destination pod</h3>
          {!pods.length ? <p className="muted">No pods in this organization.</p> : (
            <PickList name="pod" label="Destination pod" value={podId} onChange={setPodId} placeholder="Search pods"
              items={pods.map(p => {
                const n = leads.filter(l => l.orgId === p.orgId).length;
                return { id: p.id, disabled: !n, icon: <span className="lic t-info"><UsersRound size={15} /></span>, label: p.name, sub: `${p.leadName} · ${p.members} members · ${p.focus}`, right: pods.some(x => x.orgId !== p.orgId) ? <span className="muted small">{orgName(p.orgId)}</span> : null };
              })} />
          )}
        </div>
        {pod ? <div className="sec"><h3>Transfer summary</h3>
          <dl className="kv" style={{ margin: 0 }}>
            <dt>Leads to assign</dt><dd><b>{num(usable.length)}</b>{usable.length < leads.length ? <span className="muted small"> ({plural(leads.length - usable.length, 'lead')} from other organizations skipped)</span> : null}</dd>
            <dt>Destination</dt><dd>{pod.name}</dd>
            <dt>Pod lead</dt><dd>{pod.leadName}</dd>
            {already ? <><dt>Note</dt><dd>{plural(already, 'lead')} already in this pod will be reassigned again.</dd></> : null}
            <dt>After transfer</dt><dd>Leads show as Transferred and the assignment is logged.</dd>
          </dl>
        </div> : null}
      </>}
    </BaseDrawer>
  );
}
