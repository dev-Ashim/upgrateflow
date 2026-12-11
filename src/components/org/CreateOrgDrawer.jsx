import { useState } from 'react';
import { INDUSTRIES } from '../../data/mockOrganizations';
import { useApp } from '../../context/useApp';
import { BaseDrawer } from '../drawers';
import { Field, Select } from '../ui';

const EMAIL = /^\S+@\S+\.\S+$/;
export const blankOrg = { name: '', industry: 'Real estate', city: '', contact: '', email: '', phone: '' };

/**
 * Create or edit an organization. admin: shows plan, status and owner invitation (Super Admin portal).
 * In the organization portal the person creating it becomes its Organization Owner.
 */
export default function CreateOrgDrawer({ org = blankOrg, admin = false, onClose, onSaved }) {
  const { db, createOrganization, updateOrganization, toast } = useApp();
  const editing = Boolean(org.id);
  const [f, setF] = useState({ planId: db.system.defaultPlanId, ownerName: '', ownerEmail: '', ...org });
  const [err, setErr] = useState({});
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));

  const submit = e => {
    e.preventDefault();
    const x = {};
    const name = f.name.trim();
    if (!name) x.name = 'Enter an organization name.';
    else if (db.organizations.some(o => o.id !== f.id && o.name.toLowerCase() === name.toLowerCase())) x.name = 'An organization with this name already exists.';
    if (f.email && !EMAIL.test(f.email)) x.email = 'Enter a valid email.';
    if (f.phone && !/^[+\d][\d\s-]{6,}$/.test(f.phone)) x.phone = 'Enter a valid phone number.';
    if (admin && !editing && f.ownerEmail && !EMAIL.test(f.ownerEmail)) x.ownerEmail = 'Enter a valid email.';
    if (admin && !editing && f.ownerEmail && !f.ownerName.trim()) x.ownerName = 'Enter the owner’s name.';
    setErr(x);
    if (Object.keys(x).length) return;
    const data = { name, industry: f.industry, city: f.city.trim(), contact: f.contact.trim() || f.ownerName.trim(), email: f.email.trim(), phone: f.phone.trim() };
    if (editing) {
      updateOrganization(f.id, data);
      toast('Organization updated.');
      onSaved?.(f.id);
    } else {
      const created = createOrganization({ ...data, planId: f.planId, owner: admin && f.ownerEmail ? { name: f.ownerName.trim(), email: f.ownerEmail.trim() } : null });
      toast(admin ? `${name} created on a ${db.system.trialDays}-day trial.` : `${name} created. You are its owner and it is now active.`);
      onSaved?.(created.id);
    }
    onClose();
  };

  return (
    <BaseDrawer size="md" title={editing ? `Edit ${org.name}` : 'Create organization'} description={editing ? 'Update the organization profile.' : 'Each organization has its own accounts, leads, integrations, team and billing.'} onClose={onClose} formId="org-form" saveLabel={editing ? 'Save changes' : 'Create organization'}>
      <form id="org-form" onSubmit={submit} noValidate>
        <Field label="Organization name" error={err.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} autoFocus /></Field>
        <div className="cols-2">
          <Field label="Industry"><Select label="Industry" value={f.industry} onChange={v => set('industry', v)} options={INDUSTRIES.map(i => [i, i])} /></Field>
          <Field label="City"><input className="inp" value={f.city} onChange={e => set('city', e.target.value)} /></Field>
          <Field label="Billing email" error={err.email}><input className="inp" type="email" value={f.email} onChange={e => set('email', e.target.value)} placeholder="accounts@company.example" /></Field>
          <Field label="Phone" error={err.phone}><input className="inp" value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 5…" /></Field>
        </div>
        <Field label="Contact person"><input className="inp" value={f.contact} onChange={e => set('contact', e.target.value)} /></Field>
        {!editing ? (
          <div className="sec">
            <h3>Subscription</h3>
            <Field label="Plan" hint={`Starts with a ${db.system.trialDays}-day trial. Prices are set by UpgrateFlow.`}><Select label="Plan" value={f.planId} onChange={v => set('planId', v)} options={db.plans.filter(p => p.active).map(p => [p.id, `${p.name}, ₹${p.monthly.toLocaleString('en-IN')} a month + ₹${p.perLead.toFixed(2)} a lead`])} /></Field>
          </div>
        ) : null}
        {admin && !editing ? (
          <div className="sec">
            <h3>Organization owner</h3>
            <p className="muted small" style={{ marginBottom: 10 }}>Optional. The owner receives a (simulated) invitation and gets the Organization Owner role.</p>
            <div className="cols-2">
              <Field label="Owner name" error={err.ownerName}><input className="inp" value={f.ownerName} onChange={e => set('ownerName', e.target.value)} /></Field>
              <Field label="Owner email" error={err.ownerEmail}><input className="inp" type="email" value={f.ownerEmail} onChange={e => set('ownerEmail', e.target.value)} /></Field>
            </div>
          </div>
        ) : null}
      </form>
    </BaseDrawer>
  );
}
