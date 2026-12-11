import { platformLabels, statusLabels } from './leadLabels';

export const recentActivity = [
  {
    id: 'AC-1',
    type: 'lead_received',
    title: 'New lead received',
    description: 'Grace Lin submitted an Instagram story ad form.',
    timestampLabel: '6 hours ago',
    platform: 'instagram',
    status: 'neutral',
  },
  {
    id: 'AC-2',
    type: 'status_updated',
    title: 'Deal closed with TechNova Inc.',
    description: 'Emily Chen moved to Converted by Sana Iqbal.',
    timestampLabel: '1 day ago',
    platform: 'linkedin',
    status: 'success',
  },
  {
    id: 'AC-3',
    type: 'sync_completed',
    title: 'Sync completed',
    description: 'WhatsApp Business leads synced successfully.',
    timestampLabel: '1 day ago',
    platform: 'whatsapp',
    status: 'success',
  },
  {
    id: 'AC-4',
    type: 'reconnect_required',
    title: 'Account reconnect required',
    description: 'LinkedIn Lead Gen access token is expiring soon.',
    timestampLabel: '2 days ago',
    platform: 'linkedin',
    status: 'warning',
  },
  {
    id: 'AC-5',
    type: 'sync_failed',
    title: 'Sync failed',
    description: 'Google Ads sync could not complete. Retry needed.',
    timestampLabel: '3 days ago',
    platform: 'googleAds',
    status: 'error',
  },
  {
    id: 'AC-6',
    type: 'integration_disconnected',
    title: 'Integration disconnected',
    description: 'Facebook Lead Ads was disconnected from the account.',
    timestampLabel: '4 days ago',
    platform: 'facebook',
    status: 'error',
  },
];

export function getLeadActivity(lead) {
  return [
    {
      id: `${lead.id}-received`,
      type: 'lead_received',
      title: 'Lead received',
      description: `Came in through ${platformLabels[lead.platform]}.`,
      timestampLabel: lead.lastActivityLabel,
      platform: lead.platform,
      status: 'neutral',
    },
    {
      id: `${lead.id}-note`,
      type: 'status_updated',
      title: 'Notes updated',
      description: lead.notes,
      timestampLabel: lead.lastActivityLabel,
      status: 'neutral',
    },
    {
      id: `${lead.id}-status`,
      type: 'status_updated',
      title: `Status set to ${statusLabels[lead.status]}`,
      description: `Updated by ${lead.assignedTo}.`,
      timestampLabel: lead.lastActivityLabel,
      status: lead.status === 'converted' ? 'success' : lead.status === 'lost' ? 'error' : 'neutral',
    },
  ];
}
