import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { PLATFORMS, brand } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { useAuth } from '../../routes/AuthContext';
import { uid } from '../../utils/format';
import { homeFor } from '../../utils/access';
import { DEMO_CREDENTIALS } from '../../data/mockUsers';
import { Field, PlatformLogo } from '../../components/ui';

const EMAIL = /^\S+@\S+\.\S+$/;

function Frame({ title, text, children }) {
  return (
    <div className="portal auth-page">
      <div className="auth-brand-col">
        <img src={brand.logoLight} alt={brand.name} style={{ height: 56, width: 'auto', position: 'relative', alignSelf: 'flex-start' }} />
        <div className="auth-brand-quote">
          <div className="h1">All your ad leads.<br />One place.</div>
          <p>{brand.tagline}</p>
          <div style={{ marginTop: 30, width: '100%' }}>{['facebook', 'instagram', 'googleAds'].map((k, i) => <div key={k} className="row" style={{ padding: '10px 14px', background: 'rgba(255,255,255,.96)', color: 'var(--text-primary)', borderRadius: 8, marginBottom: 8, gap: 12 }}><PlatformLogo platform={k} size={22} /><span className="grow strong">{PLATFORMS[k].name}</span><b className="num">{[8, 10, 12][i]}</b></div>)}
            <div className="row between" style={{ padding: '12px 14px', borderTop: '2px solid #c9a45a', marginTop: 14 }}><span>Leads collected today (example)</span><b className="num" style={{ fontSize: 24, fontFamily: 'var(--font-display)' }}>30</b></div></div>
        </div>
      </div>
      <main className="auth-form-col"><div className="auth-form-inner">
        <div className="auth-mobile-brand"><img src={brand.logoFull} alt={brand.name} style={{ height: 56, width: 'auto' }} /></div>
        <h1 style={{ fontSize: 25 }}>{title}</h1><p className="muted" style={{ margin: '6px 0 24px' }}>{text}</p>
        {children}
        <p className="muted small row" style={{ marginTop: 24, alignItems: 'flex-start' }}><Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />Prototype: demo credentials only. No password is saved and no real account is created. Please do not use a real password.</p>
      </div></main>
    </div>
  );
}

const DEMO_ACCOUNTS = [
  { email: 'admin@upgrateflow.demo', password: 'admin123', title: 'Super Admin', text: 'UpgrateFlow team: organizations, plans, billing, webhook monitoring.', icon: ShieldCheck },
  { email: 'user@upgrateflow.demo', password: 'user123', title: 'Organization user', text: 'Agency user with access to three client organizations.', icon: Building2 },
];

export function Login() {
  const { login, isAuthenticated } = useAuth();
  const { db, me, logActivity, patch } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: DEMO_ACCOUNTS[1].email, password: DEMO_ACCOUNTS[1].password });
  const [error, setError] = useState('');
  if (isAuthenticated && me && me.status !== 'inactive') return <Navigate to={homeFor(me)} replace />;
  const submit = e => {
    e.preventDefault();
    const email = f.email.trim().toLowerCase();
    if (!EMAIL.test(email) || !f.password) return setError('Enter a valid email and password.');
    // Demo accounts need their demo password. People who registered in this browser can use any password.
    const demo = DEMO_CREDENTIALS[email];
    const user = demo ? (demo.password === f.password ? db.users.find(u => u.id === demo.userId) : null) : db.users.find(u => u.email.toLowerCase() === email && u.registered);
    if (!user) {
      logActivity('Login failed', 'Auth', { status: 'failed', target: email, actor: null });
      return setError('Email or password is incorrect. Use one of the demo accounts above.');
    }
    if (user.status === 'inactive') return setError('This account has been deactivated. Contact your organization owner.');
    login(user.id);
    patch(s => ({ users: s.users.map(u => (u.id === user.id ? { ...u, status: u.status === 'invited' ? 'active' : u.status, lastActive: new Date().toISOString() } : u)) }));
    logActivity('Login', 'Auth', { target: user.platform ? 'Super Admin portal' : 'Organization portal', actor: user });
    return navigate(homeFor(user));
  };
  return (
    <Frame title="Log in" text="Choose a demo account, or type the demo credentials.">
      <div className="demo-accts" role="radiogroup" aria-label="Demo account">
        {DEMO_ACCOUNTS.map(a => {
          const on = f.email === a.email;
          return (
            <label key={a.email} className={`pickrow ${on ? 'on' : ''}`} style={{ alignItems: 'flex-start' }}>
              <input type="radio" name="demo-account" checked={on} onChange={() => { setF({ email: a.email, password: a.password }); setError(''); }} style={{ marginTop: 3 }} />
              <a.icon size={20} style={{ flexShrink: 0, color: 'var(--primary)' }} />
              <span className="stack grow" style={{ gap: 2 }}><span className="strong">{a.title}</span><span className="muted small">{a.text}</span><span className="small num" style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>{a.email} / {a.password}</span></span>
            </label>
          );
        })}
      </div>
      <form onSubmit={submit} noValidate style={{ marginTop: 18 }}>
        <Field label="Email"><input className="inp" type="email" autoComplete="off" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password" error={error}><input className="inp" type="password" autoComplete="off" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
        <div className="row between" style={{ margin: '-4px 0 18px' }}><span /><Link className="link" to="/forgot-password">Forgot password?</Link></div>
        <button className="btn btn-primary btn-block">Log in to the demo</button>
      </form>
      <p style={{ marginTop: 18 }}>New here? <Link className="link" style={{ fontSize: 14 }} to="/register">Create an account</Link></p>
    </Frame>
  );
}

export function Register() {
  const { login, isAuthenticated } = useAuth();
  const { db, patch, logActivity } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', org: '', email: '', password: '' });
  const [err, setErr] = useState({});
  const set = k => e => setF({ ...f, [k]: e.target.value });
  if (isAuthenticated) return <Navigate to="/login" replace />;
  const submit = e => {
    e.preventDefault();
    const x = {};
    if (!f.name.trim()) x.name = 'Enter your name.';
    if (!f.org.trim()) x.org = 'Enter your organization name.';
    else if (db.organizations.some(o => o.name.toLowerCase() === f.org.trim().toLowerCase())) x.org = 'An organization with this name already exists.';
    if (!EMAIL.test(f.email)) x.email = 'Enter a valid email.';
    else if (db.users.some(u => u.email.toLowerCase() === f.email.trim().toLowerCase())) x.email = 'An account with this email already exists. Log in instead.';
    if (f.password.length < 8) x.password = 'Use at least 8 characters.';
    if (!db.system.allowSignups) x.email = 'New sign-ups are turned off for this demo.';
    setErr(x);
    if (Object.keys(x).length) return;
    const now = new Date().toISOString();
    const orgId = uid('org');
    const user = { id: uid('u'), name: f.name.trim(), email: f.email.trim(), memberships: [{ orgId, roleId: 'role_owner' }], status: 'active', registered: true, createdAt: now, lastActive: now };
    const plan = db.system.defaultPlanId;
    patch(s => ({
      organizations: [...s.organizations, { id: orgId, code: `UF-${1001 + s.organizations.length}`, name: f.org.trim(), industry: 'Other', city: '', contact: user.name, email: user.email, phone: '', status: 'active', createdAt: now }],
      subscriptions: [...s.subscriptions, { id: uid('sub'), orgId, planId: plan, status: 'trial', startedAt: now, addons: [], history: [{ from: null, to: plan, at: now, by: user.name }] }],
      users: [user, ...s.users],
      orgScope: orgId,
    }));
    logActivity('Organization created', 'Organizations', { orgId, target: f.org.trim(), actor: user, details: { signup: true } });
    login(user.id);
    navigate('/dashboard');
  };
  return (
    <Frame title="Create your account" text="Connecting advertising accounts is free.">
      <form onSubmit={submit} noValidate>
        <Field label="Full name" error={err.name}><input className="inp" value={f.name} onChange={set('name')} /></Field>
        <Field label="Organization name" error={err.org}><input className="inp" value={f.org} onChange={set('org')} /></Field>
        <Field label="Work email" error={err.email}><input className="inp" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Password" error={err.password} hint="At least 8 characters. Use a made-up one; it is not stored."><input className="inp" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        <button className="btn btn-primary btn-block">Create account</button>
      </form>
      <p style={{ marginTop: 18 }}>Already have an account? <Link className="link" style={{ fontSize: 14 }} to="/login">Log in</Link></p>
    </Frame>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const submit = e => { e.preventDefault(); if (EMAIL.test(email)) setSent(true); else setError('Enter a valid email.'); };
  return (
    <Frame title="Reset your password" text={sent ? '' : 'Enter your email and we will send you a reset link.'}>
      {sent ? <div className="banner t-success" role="status"><CheckCircle2 size={18} /><span className="grow">In the live product, a reset link would now be sent to {email}.</span></div> : <form onSubmit={submit} noValidate><Field label="Email" error={error}><input className="inp" type="email" value={email} onChange={e => setEmail(e.target.value)} /></Field><button className="btn btn-primary btn-block">Send reset link</button></form>}
      <p style={{ marginTop: 18 }}><Link className="link" style={{ fontSize: 14 }} to="/login">Back to log in</Link></p>
    </Frame>
  );
}
