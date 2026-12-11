import { useApp } from '../../context/useApp';
import ActivityLogs from '../../components/activity/ActivityLogs';
import { PageHead } from '../../components/ui';

export default function Activity() {
  const { activeOrg } = useApp();
  return (
    <>
      <PageHead title="Activity logs" text={`An audit trail of every change, delivery and export in ${activeOrg.name}.`} />
      <ActivityLogs key={activeOrg.id} />
    </>
  );
}
