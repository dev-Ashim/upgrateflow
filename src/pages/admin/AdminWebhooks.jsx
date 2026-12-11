import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import DeliveryLogs from '../../components/webhooks/DeliveryLogs';
import { WebhookTable, webhookStats } from '../portal/Webhooks';
import { Kpi, PageHead, Segment, Sim } from '../../components/ui';
import { num } from '../../utils/format';

export default function AdminWebhooks() {
  const [params] = useSearchParams();
  const { db } = useApp();
  const fromLink = params.get('status') || params.get('webhook') || params.get('org');
  const [tab, setTab] = useState(fromLink ? 'logs' : 'hooks');
  const s = webhookStats(db.webhooks, db.webhookLogs);
  const pending = db.webhookLogs.filter(l => l.status === 'pending').length;
  return (
    <>
      <PageHead title="Webhook monitoring" text="Every organization’s webhook endpoints and delivery health in one place."><Sim>Simulated deliveries</Sim></PageHead>
      <div className="panel kpis">
        <Kpi label="Total webhooks" value={s.total} detail={`${new Set(db.webhooks.map(w => w.orgId)).size} organizations`} />
        <Kpi label="Active webhooks" value={s.active} detail={`${s.inactive} inactive`} />
        <Kpi label="Successful deliveries" value={num(s.delivered)} />
        <Kpi label="Failed deliveries" value={num(s.failed)} detail={s.failed ? <span className="down">Needs a retry</span> : 'None'} onClick={() => setTab('logs')} />
        <Kpi label="Pending" value={num(pending)} detail="In flight or retrying" />
        <Kpi label="Success rate" value={s.rate} detail="Platform-wide" />
      </div>
      <div style={{ marginBottom: 14 }}><Segment label="View" value={tab} onChange={setTab} options={[['hooks', 'Webhooks'], ['logs', 'Delivery logs']]} /></div>
      {tab === 'hooks' ? <WebhookTable global /> : <DeliveryLogs global key={params.toString()} />}
    </>
  );
}
