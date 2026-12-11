import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ACCOUNT_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { num, plural } from '../../utils/format';
import Switch from '../../components/common/Switch';
import { Empty, PageHead, Pill, PlatformLogo, SearchBox, Select, platformOptions } from '../../components/ui';

export default function Sources() {
  const [params] = useSearchParams();
  return <SourcesPage key={params.toString()} focus={params.get('account')} />;
}

function SourcesPage({ focus }) {
  const { scoped, allLeads, orgName, toggleForm } = useApp();
  const [platform, setPlatform] = useState('all');
  const [q, setQ] = useState('');
  const counts = useMemo(() => { const c = {}; for (const l of allLeads) c[l.formId] = (c[l.formId] || 0) + 1; return c; }, [allLeads]);
  const term = q.trim().toLowerCase();
  const hit = t => t.toLowerCase().includes(term);
  const rows = scoped.accounts.filter(a => (platform === 'all' || a.platform === platform) && (!term || hit(a.name) || a.sources.some(s => hit(s.name) || s.forms.some(f => hit(f.name) || hit(f.campaign)))));
  const forms = scoped.accounts.flatMap(a => a.sources.flatMap(s => s.forms));
  return (
    <>
      <PageHead title="Lead sources" text={`Choose which pages and lead forms to collect from. ${num(forms.filter(f => f.monitored).length)} of ${plural(forms.length, 'form')} switched on.`} />
      <section className="panel">
        <div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Search pages, forms or campaigns" /><Select label="Platform" value={platform} onChange={setPlatform} options={platformOptions()} /></div>
        {!rows.length ? <Empty title="No lead sources found" text="Try another search, or connect an account."><Link className="btn btn-secondary" to="/accounts">Go to accounts</Link></Empty> : rows.map((a, i) => (
          <details key={a.id} className="tree-acc" open={focus ? a.id === focus : Boolean(term) || i < 2} ref={el => { if (el && a.id === focus) el.scrollIntoView({ block: 'center' }); }}>
            <summary><ChevronRight size={16} className="chev" /><PlatformLogo platform={a.platform} size={21} /><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{a.name}</span><span className="muted small clip">{orgName(a.orgId)}, {plural(a.sources.length, 'page')}, {plural(a.sources.flatMap(s => s.forms).length, 'form')}</span></span><Pill map={ACCOUNT_STATUS} value={a.status} /></summary>
            <div className="tree-body">{a.sources.map(s => <div key={s.id} style={{ marginBottom: 10 }}><div className="small strong" style={{ padding: '4px 0' }}>{s.name}</div>
              {s.forms.map(f => <div key={f.id} className="tree-form"><Link to={`/leads?form=${f.id}`} className="clip strong" style={{ color: 'var(--primary)', fontWeight: 500 }}>{f.name}</Link><span className="muted clip">{f.campaign}</span><span className="num muted">{plural(counts[f.id] || 0, 'lead')}</span><Switch checked={f.monitored} onChange={() => toggleForm(a.id, f.id)} ariaLabel={`Collect leads from ${f.name}`} /></div>)}</div>)}</div>
          </details>
        ))}
      </section>
    </>
  );
}
