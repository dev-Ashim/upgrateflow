import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Ban, Building2, CheckCircle2, Eye, MoreHorizontal, Pencil, Plus, X } from 'lucide-react';
import { LEAD_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { SUB_STATUS } from '../../data/mockSubscriptions';
import { USER_STATUS } from '../../data/mockUsers';
import { INVOICE_STATUS, addonLines, computeBill, invoiceStatus, planOf, seatLimit, seatsUsed, subscriptionOf, usageFor } from '../../utils/billing';
import { fmtDate, fmtDateTime, monthKey, relTime } from '../../utils/dates';
import { inr, num, plural } from '../../utils/format';
import CreateOrgDrawer from '../../components/org/CreateOrgDrawer';
import InvoiceDrawer, { periodName } from '../../components/billing/InvoiceDrawer';
import { BaseDrawer } from '../../components/drawers';
import Avatar from '../../components/common/Avatar';
import { Confirm, Empty, Field, KV, Kpi, Menu, OrgMark, PageHead, Pill, SearchBox, Segment, Select, SortTh, sortRows } from '../../components/ui';
import { orgIssues } from './AdminOverview';
import { Paged } from '../../components/table/DataTable';

export const ORG_STATUS = { active: { label: 'Active', tone: 'success' }, suspended: { label: 'Suspended', tone: 'error' } };

function SuspendDrawer({ org, onClose }) {
  const { suspendOrganization, toast } = useApp();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  return (
    <BaseDrawer size="sm" title={`Suspend ${org.name}?`} description="Members lose access and lead collection pauses until the organization is activated again." onClose={onClose} saveLabel="Suspend organization"
      onSave={() => { if (reason.trim().length < 5) return setErr('Give a short reason (at least 5 characters).'); suspendOrganization(org.id, reason.trim()); toast(`${org.name} suspended.`); return onClose(); }}>
      <Field label="Reason" error={err} hint="Shown to the organization’s members."><textarea className="inp" rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Invoices overdue for more than 30 days." autoFocus /></Field>
    </BaseDrawer>
  );
}

function OrgDetail({ id, onClose, onEdit, onSuspend }) {
  const { db, allLeads, activateOrganization, updateSubscription, toast } = useApp();
  const [tab, setTab] = useState('overview');
  const [inv, setInv] = useState(null);
  const org = db.organizations.find(o => o.id === id);
  if (!org) return null;
  const sub = subscriptionOf(db, id);
  const plan = planOf(db, id);
  const month = monthKey(Date.now());
  const use = usageFor(allLeads, id, month);
  const bill = computeBill(db, id, use.billable);
  const users = db.users.filter(u => u.memberships.some(m => m.orgId === id));
  const leads = allLeads.filter(l => l.orgId === id);
  const invoices = db.invoices.filter(i => i.orgId === id);
  const roleOf = u => db.roles.find(r => r.id === u.memberships.find(m => m.orgId === id)?.roleId)?.name;
  const issues = orgIssues(db, id, db.accounts);
  return (
    <>
      <BaseDrawer size="lg" title={org.name} description={`${org.code} · ${org.industry}${org.city ? `, ${org.city}` : ''}`} onClose={onClose}
        footer={<>
          {org.status === 'active' ? <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={() => onSuspend(org)}><Ban size={14} />Suspend</button> : <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => { activateOrganization(id); toast(`${org.name} activated.`); }}><CheckCircle2 size={14} />Activate</button>}
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          <button className="btn btn-primary" onClick={() => onEdit(org)}><Pencil size={14} />Edit</button>
        </>}
        steps={<div style={{ padding: '10px 22px', borderBottom: '1px solid var(--border)' }}><Segment label="Section" value={tab} onChange={setTab} options={[['overview', 'Overview'], ['users', `Users ${users.length}`], ['leads', `Leads ${num(leads.length)}`], ['subscription', 'Subscription'], ['billing', 'Usage & billing']]} /></div>}>
        {tab === 'overview' ? <>
          <div className="row wrap" style={{ marginBottom: 14 }}><Pill map={ORG_STATUS} value={org.status} />{sub ? <Pill map={SUB_STATUS} value={sub.status} /> : null}{issues.map(([tone, t]) => <span key={t} className={`pill t-${tone}`}>{t}</span>)}</div>
          {org.status === 'suspended' ? <div className="banner t-error"><span className="grow"><b>Suspended.</b> {org.suspendedReason}</span></div> : null}
          <div className="panel kpis k4" style={{ marginBottom: 16 }}><Kpi label="Users" value={users.length} /><Kpi label="Total leads" value={num(leads.length)} /><Kpi label="Leads this month" value={num(use.total)} /><Kpi label="Estimated bill" value={inr(bill.total, 0)} /></div>
          <KV rows={[['Organization ID', <span key="c" className="mono">{org.code} ({org.id})</span>], ['Owner', org.contact || '—'], ['Email', org.email || '—'], ['Phone', org.phone || '—'], ['Industry', org.industry], ['City', org.city || '—'], ['Plan', plan?.name ?? 'None'], ['Created', fmtDate(org.createdAt)], ['Connected accounts', db.accounts.filter(a => a.orgId === id).length], ['Webhooks', db.webhooks.filter(w => w.orgId === id).length]]} />
        </> : null}
        {tab === 'users' ? (!users.length ? <Empty title="No users" text="Invite users from the Users page." /> : users.map(u => <div key={u.id} className="li" style={{ padding: '10px 0' }}><Avatar name={u.name} size={30} round /><span className="stack grow" style={{ gap: 0 }}><span className="strong">{u.name}</span><span className="muted small">{u.email}</span></span><span className="small">{roleOf(u)}</span><Pill map={USER_STATUS} value={u.status} /></div>)) : null}
        {tab === 'leads' ? (!leads.length ? <Empty title="No leads yet" text="Leads appear once the organization connects an advertising account." /> : <>
          <p className="muted small" style={{ marginBottom: 8 }}>Latest 25 of {num(leads.length)}. Super Admins see lead records read-only.</p>
          <Paged rows={leads} noun="leads">{page => (<div className="tbl-wrap" style={{ margin: '0 -22px' }}><table className="tbl"><thead><tr><th>Customer</th><th>Campaign</th><th>Received</th><th>Status</th></tr></thead><tbody>{page.map(l => <tr key={l.id}><td className="strong">{l.name}</td><td>{l.campaign}</td><td>{fmtDateTime(l.date)}</td><td><Pill map={LEAD_STATUS} value={l.status} /></td></tr>)}</tbody></table></div>)}</Paged>
        </>) : null}
        {tab === 'subscription' && sub ? <>
          <KV rows={[['Plan', plan?.name], ['Status', <Pill key="s" map={SUB_STATUS} value={sub.status} />], ['Started', fmtDate(sub.startedAt)], ['Seats', `${seatsUsed(db, id)} of ${seatLimit(db, id)}`], ['Add-ons', addonLines(db, id).map(l => `${l.addon.name}${l.qty > 1 ? ` × ${l.qty}` : ''}`).join(', ') || 'None']]} />
          <div className="sec" style={{ marginTop: 16 }}><h3>Change subscription</h3>
            <div className="cols-2">
              <Field label="Plan"><Select label="Plan" value={sub.planId} onChange={v => { updateSubscription(id, { planId: v }); toast('Plan changed.'); }} options={db.plans.map(p => [p.id, `${p.name}${p.active ? '' : ' (inactive)'}`])} /></Field>
              <Field label="Status"><Select label="Subscription status" value={sub.status} onChange={v => { updateSubscription(id, { status: v }); toast('Subscription status changed.'); }} options={Object.entries(SUB_STATUS).map(([k, v]) => [k, v.label])} /></Field>
            </div>
          </div>
          <div className="sec"><h3>History</h3>{sub.history.map(h => <div key={h.at} className="row between small" style={{ padding: '4px 0' }}><span>{h.from ? `${db.plans.find(p => p.id === h.from)?.name ?? 'Removed'} to ${db.plans.find(p => p.id === h.to)?.name ?? 'Removed'}` : `Started on ${db.plans.find(p => p.id === h.to)?.name ?? 'Removed'}`}</span><span className="muted">{fmtDate(h.at)}, {h.by}</span></div>)}</div>
        </> : null}
        {tab === 'billing' ? <>
          <h3 style={{ fontSize: 14, marginBottom: 8 }}>{periodName(month)} so far</h3>
          <div className="bill-line"><span>Maintenance</span><span className="num">{inr(bill.maintenance)}</span></div>
          <div className="bill-line"><span>{num(use.billable)} billable leads × {inr(plan?.perLead ?? 0)}</span><span className="num">{inr(bill.usage)}</span></div>
          <div className="bill-line"><span>Add-ons</span><span className="num">{inr(bill.addonTotal)}</span></div>
          <div className="bill-line total"><span>Estimated total</span><span className="num">{inr(bill.total)}</span></div>
          <div className="sec" style={{ marginTop: 16 }}><h3>Invoices</h3>{!invoices.length ? <p className="muted">No invoices yet.</p> : invoices.map(i => <button key={i.id} className="li" style={{ padding: '9px 0' }} onClick={() => setInv(i.id)}><span className="stack grow" style={{ gap: 0 }}><span className="strong mono">{i.number}</span><span className="muted small">{periodName(i.period)}</span></span><b className="num">{inr(i.amount)}</b><Pill map={INVOICE_STATUS} value={invoiceStatus(i)} /></button>)}</div>
        </> : null}
      </BaseDrawer>
      {inv ? <InvoiceDrawer id={inv} admin onClose={() => setInv(null)} /> : null}
    </>
  );
}

export default function AdminOrganizations() {
  const [params, setParams] = useSearchParams();
  const { db, allLeads, activateOrganization, toast } = useApp();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [plan, setPlan] = useState('all');
  const [sort, setSort] = useState({ key: 'createdAt', dir: 'desc' });
  const [edit, setEdit] = useState(params.get('new') ? {} : null);
  const [suspend, setSuspend] = useState(null);
  const [activate, setActivate] = useState(null);
  const openId = params.get('org');
  const open = id => setParams(p => { const n = new URLSearchParams(p); if (id) n.set('org', id); else n.delete('org'); n.delete('new'); return n; }, { replace: true });
  const month = monthKey(Date.now());

  const rows = useMemo(() => {
    const data = db.organizations.map(o => ({
      ...o,
      planName: planOf(db, o.id)?.name ?? '—',
      planId: subscriptionOf(db, o.id)?.planId,
      users: db.users.filter(u => u.memberships.some(m => m.orgId === o.id)).length,
      leads: allLeads.filter(l => l.orgId === o.id).length,
      usage: computeBill(db, o.id, usageFor(allLeads, o.id, month).billable).total,
    }));
    const term = q.trim().toLowerCase();
    return sortRows(data.filter(o => (status === 'all' || o.status === status) && (plan === 'all' || o.planId === plan) && (!term || `${o.name} ${o.code} ${o.contact} ${o.email} ${o.industry}`.toLowerCase().includes(term))), sort);
  }, [db, allLeads, q, status, plan, sort, month]);
  const dirty = q || status !== 'all' || plan !== 'all';

  return (
    <>
      <PageHead title="Organizations" text="Every customer organization on the platform, with plan, usage and status.">
        <button className="btn btn-primary" onClick={() => setEdit({})}><Plus size={15} />Create organization</button>
      </PageHead>
      <section className="panel">
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search name, ID, owner or email" />
          <Select label="Status" value={status} onChange={setStatus} options={[['all', 'All statuses'], ['active', 'Active'], ['suspended', 'Suspended']]} />
          <Select label="Plan" value={plan} onChange={setPlan} options={[['all', 'All plans'], ...db.plans.map(p => [p.id, p.name])]} />
          {dirty ? <button className="link" onClick={() => { setQ(''); setStatus('all'); setPlan('all'); }}><X size={14} />Clear</button> : null}
          <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'organization')}</span>
        </div>
        {!rows.length ? <Empty icon={Building2} title="No organizations found" text="Try another search or filter." /> : (
          <Paged rows={rows} noun="organizations">{page => (<div className="tbl-wrap"><table className="tbl">
            <thead><tr>
              <SortTh k="name" sort={sort} onSort={setSort}>Organization</SortTh><SortTh k="code" sort={sort} onSort={setSort}>ID</SortTh><SortTh k="contact" sort={sort} onSort={setSort}>Owner</SortTh><th>Phone</th>
              <SortTh k="industry" sort={sort} onSort={setSort}>Industry</SortTh><SortTh k="planName" sort={sort} onSort={setSort}>Plan</SortTh><SortTh k="status" sort={sort} onSort={setSort}>Status</SortTh>
              <SortTh k="createdAt" sort={sort} onSort={setSort}>Created</SortTh><SortTh k="users" sort={sort} onSort={setSort} className="r">Users</SortTh><SortTh k="leads" sort={sort} onSort={setSort} className="r">Leads</SortTh><SortTh k="usage" sort={sort} onSort={setSort} className="r">Monthly usage</SortTh><th />
            </tr></thead>
            <tbody>{page.map(o => (
              <tr key={o.id} className="click" onClick={() => open(o.id)}>
                <td><span className="row"><OrgMark name={o.name} /><span className="stack" style={{ gap: 0 }}><span className="strong clip">{o.name}</span><span className="muted small clip">{o.email || '—'}</span></span></span></td>
                <td className="mono">{o.code}</td><td>{o.contact || '—'}</td><td className="num">{o.phone || '—'}</td><td>{o.industry}</td>
                <td>{o.planName}</td><td><Pill map={ORG_STATUS} value={o.status} /></td><td title={relTime(o.createdAt)}>{fmtDate(o.createdAt)}</td>
                <td className="r">{o.users}</td><td className="r">{num(o.leads)}</td><td className="r">{inr(o.usage, 0)}</td>
                <td className="r" onClick={e => e.stopPropagation()} style={{ overflow: 'visible' }}>
                  <Menu floating width={190} trigger={p => <button className="ibtn" aria-label={`Actions for ${o.name}`} {...p}><MoreHorizontal size={16} /></button>}>{close => <>
                    <button className="pop-item" onClick={() => { close(); open(o.id); }}><Eye size={15} />View details</button>
                    <button className="pop-item" onClick={() => { close(); setEdit(o); }}><Pencil size={15} />Edit</button>
                    <hr />
                    {o.status === 'active' ? <button className="pop-item danger" onClick={() => { close(); setSuspend(o); }}><Ban size={15} />Suspend</button> : <button className="pop-item" onClick={() => { close(); setActivate(o); }}><CheckCircle2 size={15} />Activate</button>}
                  </>}</Menu>
                </td>
              </tr>
            ))}</tbody>
          </table></div>)}</Paged>
        )}
      </section>
      {openId ? <OrgDetail id={openId} onClose={() => open(null)} onEdit={o => setEdit(o)} onSuspend={o => setSuspend(o)} /> : null}
      {edit ? <CreateOrgDrawer admin org={edit.id ? edit : undefined} onClose={() => { setEdit(null); if (params.get('new')) open(null); }} /> : null}
      {suspend ? <SuspendDrawer org={suspend} onClose={() => setSuspend(null)} /> : null}
      {activate ? <Confirm tone="primary" title={`Activate ${activate.name}?`} text="Members get access again and lead collection resumes." action="Activate" onConfirm={() => { activateOrganization(activate.id); toast(`${activate.name} activated.`); }} onClose={() => setActivate(null)} /> : null}
    </>
  );
}
