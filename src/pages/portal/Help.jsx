import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { brand } from '../../config/brand';
import { PageHead, Panel } from '../../components/ui';

const STEPS = [['Connect your advertising accounts', 'Add Facebook, Instagram, Google Ads, LinkedIn and WhatsApp accounts, as many as you need.', '/accounts'], ['Choose your lead sources', 'Pick the pages and lead forms to collect from.', '/sources'], ['See every lead in one place', 'Search, filter, update and add notes.', '/leads'], ['Send leads to your CRM or ERP', 'Set the address and match the fields once.', '/integrations'], ['Download a CSV whenever you need one', 'Choose the platform, organization, dates and fields.', '/exports']];
const FAQ = [['Do I pay to connect accounts?', 'No. Connecting accounts is free. Charges are based on the leads processed, plus a monthly maintenance fee. The prices shown are samples.'], ['Why does an account say “Expired”?', 'The platform’s permission has run out. Reconnect the account and collection starts again. Your past leads are safe.'], ['Will you store my Facebook or Google password?', 'No. The live product will use each platform’s own secure sign-in, so we never see your password.'], ['Which CRMs does this work with?', 'Any CRM or ERP that can receive data at a web address. You only set the address and the field names.'], ['What happens to leads when I disconnect an account?', 'They stay. Only new leads stop arriving.'], ['Is this connected to real advertising accounts?', 'Not yet. This is a prototype with demo data.']];

export default function Help() {
  return (
    <>
      <PageHead title="Help" text={`How ${brand.name} works, in five steps.`} />
      <div className="grid g-2" style={{ alignItems: 'start' }}>
        <Panel title="Getting started" flush>{STEPS.map(([t, d, to], i) => <Link key={to} to={to} className="li"><span className="lic t-success strong">{i + 1}</span><span className="stack grow" style={{ gap: 0 }}><span className="strong">{t}</span><span className="muted small">{d}</span></span><ArrowRight size={16} color="var(--text-secondary)" /></Link>)}</Panel>
        <Panel title="Common questions" flush>{FAQ.map(([q, a]) => <details key={q} className="tree-acc"><summary><ChevronRight size={15} className="chev" /><span className="strong">{q}</span></summary><p className="muted" style={{ padding: '0 18px 14px 45px' }}>{a}</p></details>)}</Panel>
      </div>
    </>
  );
}
