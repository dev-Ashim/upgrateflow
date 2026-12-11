import { useParams } from 'react-router-dom';
import { IntegrationDetailLayout } from '../components/integrations';
import { ScreenHeader } from '../components/common';

const TITLES = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  linkedin: 'LinkedIn',
  googleAds: 'Google Ads',
  gmail: 'Gmail',
  googleSheets: 'Google Sheets',
  olx: 'OLX',
  housing: 'Housing.com',
  magicbricks: 'Magicbricks',
  squareYards: 'Square Yards',
  justdial: 'Justdial',
  indiamart: 'IndiaMART',
  acres99: '99acres',
  website: 'Website',
};

export default function IntegrationDetailPage() {
  const { platform } = useParams();
  const title = TITLES[platform];

  if (!title) {
    return (
      <div>
        <ScreenHeader title="Not found" showBack />
        <p className="body-text" style={{ padding: 20 }}>Unknown integration.</p>
      </div>
    );
  }

  return <IntegrationDetailLayout brand={platform} title={title} />;
}
