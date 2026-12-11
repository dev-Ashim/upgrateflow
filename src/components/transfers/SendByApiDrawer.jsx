import { useState } from 'react';
import { CheckCircle2, Loader2, XCircle, Zap } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { num, plural } from '../../utils/format';
import { API_AUTH, API_STATUS, describeApiRequest, mappingSummary, renderBody } from '../../utils/apiIntegrations';
import { TestResult } from '../webhooks/WebhookDrawer';
import PickList from '../forms/PickList';
import { BaseDrawer } from '../drawers';
import { Pill, PlatformLogo, Sim } from '../ui';

/**
 * Leads → choose integration → preview the real mapped payload → confirm.
 * leads: preselected leads. If none are given (opened from API Integrations), the user picks pending leads here.
 */
export default function SendByApiDrawer({ leads: given, integrationId, onClose, onDone }) {
  const { db, scoped, sendLeadsByApi, testApiIntegration } = useApp();
  const [pickedLeads, setPickedLeads] = useState(() => (given ? given.map(l => l.id) : []));
  const [target, setTarget] = useState(integrationId ?? null);
  const [step, setStep] = useState(given ? 'choose' : 'leads');
  const [test, setTest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [sampleIdx, setSampleIdx] = useState(0);

  const pool = given ?? scoped.leads.filter(l => !l.transfer).slice(0, 200);
  const leads = pool.filter(l => pickedLeads.includes(l.id));
  const orgIds = new Set(leads.map(l => l.orgId));
  const apis = scoped.apiIntegrations;
  const api = apis.find(a => a.id === target);
  const usable = api ? leads.filter(l => l.orgId === api.orgId) : [];
  const org = api && db.organizations.find(o => o.id === api.orgId);
  const sample = usable[Math.min(sampleIdx, usable.length - 1)];
  const payload = api && sample ? renderBody(api.body, sample, org) : {};

  const runTest = async () => { setTest('busy'); setTest(await testApiIntegration(api)); };
  const send = async () => {
    setBusy(true);
    const t = await sendLeadsByApi(api, usable);
    setBusy(false);
    setResult(t);
    onDone?.(t);
  };

  const footer = busy ? false : result ? <button className="btn btn-primary" onClick={onClose}>Done</button> : (
    <>
      <button className="btn btn-secondary" onClick={step === 'preview' ? () => setStep('choose') : step === 'choose' && !given ? () => setStep('leads') : onClose}>{step === 'preview' || (step === 'choose' && !given) ? 'Back' : 'Cancel'}</button>
      {step === 'leads' ? <button className="btn btn-primary" disabled={!leads.length} onClick={() => setStep('choose')}>Continue with {plural(leads.length, 'lead')}</button> : null}
      {step === 'choose' ? <button className="btn btn-primary" disabled={!api || api.status !== 'active' || !usable.length} onClick={() => setStep('preview')}>Preview payload</button> : null}
      {step === 'preview' ? <button className="btn btn-primary" onClick={send}>Send {plural(usable.length, 'lead')}</button> : null}
    </>
  );

  return (
    <BaseDrawer size="lg" title="Send leads by API" description={<span className="row">Manual API transfer to a saved integration. <Sim /></span>} onClose={busy ? () => {} : onClose} footer={footer}
      steps={result || busy ? null : <div className="steps">{[...(given ? [] : [['leads', 'Leads']]), ['choose', 'Integration'], ['preview', 'Preview & confirm']].map(([k, label]) => <span key={k} className={step === k ? 'on' : ''}>{label}</span>)}</div>}>
      {busy ? <div className="empty" role="status"><Loader2 className="spin" size={28} /><h3>Sending {plural(usable.length, 'lead')} to {api.name}…</h3><p>Simulated API request.</p></div> : result ? (
        <div className="empty" role="status">
          {result.status === 'completed' ? <CheckCircle2 size={38} color="var(--success)" /> : <XCircle size={38} color={result.status === 'failed' ? 'var(--error)' : 'var(--warning)'} />}
          <h3>{result.status === 'completed' ? `${plural(result.leadIds.length, 'lead')} sent` : result.status === 'failed' ? 'The transfer failed' : 'Partially sent'}</h3>
          <p>{result.status === 'completed' ? `Delivered to ${result.destination.name}.` : `${plural(result.failed.length, 'lead')} failed: ${result.failed[0]?.error ?? ''} Failed leads stay Pending, and you can retry from Lead transfers.`}</p>
          <p className="muted small">Transfer ID <span className="mono">{result.id}</span></p>
        </div>
      ) : <>
        {step === 'leads' ? <>
          <p className="muted" style={{ marginBottom: 10 }}>Choose pending leads to send.</p>
          <PickList multiple name="send-leads" label="Leads" value={pickedLeads} onChange={setPickedLeads} placeholder="Search pending leads" maxHeight={460}
            items={pool.map(l => ({ id: l.id, label: l.name, sub: `${l.phone} · ${l.campaign}`, icon: <PlatformLogo platform={l.platform} /> }))} empty="No pending leads." />
        </> : null}

        {step === 'choose' ? <>
          <div className="banner t-info"><b>{plural(leads.length, 'lead')} selected</b>{orgIds.size > 1 ? <span className="small">from {orgIds.size} organizations. An integration only receives leads of its own organization.</span> : null}</div>
          {!apis.length ? <p className="muted">No API integrations yet. Create one under API Integrations.</p> : (
            <PickList name="send-api" label="Integration" value={target} onChange={id => { setTarget(id); setTest(null); }} searchable placeholder="Search integrations"
              items={apis.map(a => {
                const n = leads.filter(l => l.orgId === a.orgId).length;
                return { id: a.id, disabled: a.status !== 'active' || !n, label: a.name, sub: `${a.method} ${a.url} · ${API_AUTH[a.authType]}`, right: <span className="stack" style={{ alignItems: 'flex-end', gap: 2 }}><Pill map={API_STATUS} value={a.status} />{n < leads.length ? <span className="muted small">{num(n)} of {num(leads.length)}</span> : null}</span> };
              })} />
          )}
          {api ? <div className="sec" style={{ marginTop: 10 }}>
            <h3>Connection</h3>
            <dl className="kv" style={{ margin: '0 0 12px' }}><dt>Endpoint</dt><dd className="mono">{api.method} {api.url}</dd><dt>Authentication</dt><dd>{API_AUTH[api.authType]}</dd><dt>Status</dt><dd><Pill map={API_STATUS} value={api.status} /></dd></dl>
            <button type="button" className="btn btn-secondary btn-sm" disabled={test === 'busy'} onClick={runTest}>{test === 'busy' ? <Loader2 size={14} className="spin" /> : <Zap size={14} />}Test connection</button>
            {test && test !== 'busy' ? <TestResult result={test} request={describeApiRequest(api, payload)} /> : null}
          </div> : null}
        </> : null}

        {step === 'preview' && api ? <>
          <dl className="kv" style={{ margin: '0 0 16px' }}>
            <dt>Selected leads</dt><dd><b>{num(usable.length)}</b>{usable.length < leads.length ? <span className="muted small"> ({plural(leads.length - usable.length, 'lead')} from other organizations skipped)</span> : null}</dd>
            <dt>Integration</dt><dd>{api.name}</dd>
            <dt>Destination endpoint</dt><dd className="mono">{api.method} {api.url}</dd>
            <dt>Requests</dt><dd>One request per lead, {api.retries} retr{api.retries === 1 ? 'y' : 'ies'} on server errors</dd>
          </dl>
          <div className="sec"><h3>Field mapping summary</h3>
            <div className="tbl-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}><table className="tbl"><thead><tr><th>Destination field</th><th>UpgrateFlow value</th></tr></thead>
              <tbody>{mappingSummary(api.body).map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td>{v}</td></tr>)}</tbody></table></div>
          </div>
          <div className="sec"><h3 className="row between">Payload preview
            {usable.length > 1 ? <span className="row small" style={{ fontWeight: 400 }}><button type="button" className="link" disabled={sampleIdx === 0} onClick={() => setSampleIdx(i => i - 1)}>Previous</button><span className="muted num">Lead {Math.min(sampleIdx, usable.length - 1) + 1} of {usable.length}</span><button type="button" className="link" disabled={sampleIdx >= usable.length - 1} onClick={() => setSampleIdx(i => i + 1)}>Next</button></span> : null}
          </h3><pre className="code">{describeApiRequest(api, payload)}</pre></div>
        </> : null}
      </>}
    </BaseDrawer>
  );
}
