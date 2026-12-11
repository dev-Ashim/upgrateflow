import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import DeliveryLogs from '../../components/webhooks/DeliveryLogs';
import { PageHead, Sim } from '../../components/ui';

export default function WebhookLogs() {
  const { activeOrg } = useApp();
  const [params] = useSearchParams();
  return (
    <>
      <PageHead title="Webhook delivery logs" text={`Every attempt to deliver ${activeOrg.name}’s leads to a webhook, with request, response and retry history.`}><Sim>Simulated deliveries</Sim></PageHead>
      <DeliveryLogs key={params.toString()} />
    </>
  );
}
