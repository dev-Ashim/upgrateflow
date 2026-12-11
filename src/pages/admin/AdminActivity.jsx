import { useSearchParams } from 'react-router-dom';
import ActivityLogs from '../../components/activity/ActivityLogs';
import { PageHead } from '../../components/ui';

export default function AdminActivity() {
  const [params] = useSearchParams();
  return (
    <>
      <PageHead title="Activity logs" text="Global audit trail: sign-ins, organization and user changes, billing, webhooks and exports across every organization." />
      <ActivityLogs global key={params.toString()} />
    </>
  );
}
