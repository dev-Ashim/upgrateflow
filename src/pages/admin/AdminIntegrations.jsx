import { Braces, Database, Server, ShoppingBag, Webhook } from 'lucide-react';
import { PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { INTEGRATION_TYPES } from '../../data/mockIntegrations';
import { useApp } from '../../context/useApp';
import { plural } from '../../utils/format';
import Switch from '../../components/common/Switch';
import { PageHead, Panel, PlatformLogo } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

const ICONS = { rest: Braces, webhook: Webhook, crm: Database, erp: Server, external: ShoppingBag };

/** Platform-wide switches. Turning one off hides it from every organization's connect and integration menus. */
export default function AdminIntegrations() {
  const { db, orgName, setConnector, toast } = useApp();
  const flip = (key, label, v) => { setConnector(key, v, label); toast(`${label} ${v ? 'enabled' : 'disabled'} for all organizations.`); };
  return (
    <>
      <PageHead title="Global integrations" text="Choose which lead sources and destination types organizations can use. Existing connections keep working when a type is turned off; new ones cannot be added." />
      <div className="grid g-2" style={{ alignItems: 'start' }}>
        <Panel title="Lead sources" text="Advertising platforms organizations can connect" flush>
          {PLATFORM_KEYS.map(k => {
            const accounts = db.accounts.filter(a => a.platform === k);
            const orgs = new Set(accounts.map(a => a.orgId)).size;
            return <div key={k} className="li"><PlatformLogo platform={k} size={26} /><span className="stack grow" style={{ gap: 0 }}><span className="strong">{PLATFORMS[k].name}</span><span className="muted small">{plural(accounts.length, 'account')} in {plural(orgs, 'organization')}</span></span><Switch checked={db.connectors[k]?.enabled !== false} ariaLabel={`${PLATFORMS[k].name} available`} onChange={v => flip(k, PLATFORMS[k].name, v)} /></div>;
          })}
        </Panel>
        <Panel title="Destination types" text="Where organizations can send their leads" flush>
          {Object.entries(INTEGRATION_TYPES).map(([k, t]) => {
            const Icon = ICONS[k];
            const used = k === 'webhook' ? db.webhooks.length + db.integrations.filter(i => i.type === k).length : db.integrations.filter(i => i.type === k).length;
            return <div key={k} className="li"><span className="lic t-neutral"><Icon size={16} /></span><span className="stack grow" style={{ gap: 0 }}><span className="strong">{t.label}</span><span className="muted small">{t.hint}. {plural(used, 'configuration')}.</span></span><Switch checked={db.connectors[k]?.enabled !== false} ariaLabel={`${t.label} available`} onChange={v => flip(k, t.label, v)} /></div>;
          })}
        </Panel>
      </div>
      <Panel title="Configured CRM and ERP integrations" text="Set up by organizations" flush>
        <Paged rows={db.integrations} noun="integrations">{page => (<div className="tbl-wrap"><table className="tbl"><thead><tr><th>Integration</th><th>Type</th><th>Organization</th><th>Endpoint</th><th>Status</th></tr></thead><tbody>
          {page.map(i => <tr key={i.id}><td className="strong">{i.name}</td><td>{INTEGRATION_TYPES[i.type]?.label}</td><td>{i.orgId === 'all' ? 'All' : orgName(i.orgId)}</td><td className="mono muted">{i.method} {i.url}</td><td><span className={`pill ${i.enabled ? 't-success' : 't-neutral'}`}>{i.enabled ? 'On' : 'Off'}</span></td></tr>)}
        </tbody></table></div>)}</Paged>
      </Panel>
    </>
  );
}
