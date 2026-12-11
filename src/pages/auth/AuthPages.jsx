import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import { PLATFORMS, brand } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { useAuth } from '../../routes/AuthContext';
import { uid } from '../../utils/format';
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
        <p className="muted small row" style={{ marginTop: 24, alignItems: 'flex-start' }}><Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />Prototype: no account is created and no password is saved. Please do not use a real password.</p>
      </div></main>
    </div>
  );
}

export function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: 'demo@upgrateflow.example', password: 'demo-only' });
  const [error, setError] = useState('');
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  const submit = e => {
    e.preventDefault();
    if (!EMAIL.test(f.email) || !f.password) return setError('Enter a valid email and any password.');
    login();
    return navigate('/dashboard');
  };
  return (
    <Frame title="Log in" text="The demo details are filled in for you.">
      <form onSubmit={submit} noValidate>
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
  const { patch, saveOrg } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', org: '', email: '', password: '' });
  const [err, setErr] = useState({});
  const set = k => e => setF({ ...f, [k]: e.target.value });
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  const submit = e => {
    e.preventDefault();
    const x = {};
    if (!f.name.trim()) x.name = 'Enter your name.';
    if (!f.org.trim()) x.org = 'Enter your organization name.';
    if (!EMAIL.test(f.email)) x.email = 'Enter a valid email.';
    if (f.password.length < 8) x.password = 'Use at least 8 characters.';
    setErr(x);
    if (Object.keys(x).length) return;
    const id = uid('org');
    saveOrg({ id, name: f.org.trim(), industry: 'Other', city: '', contact: f.name.trim() });
    patch(s => ({ user: { ...s.user, name: f.name.trim(), email: f.email, workspace: f.org.trim() }, orgScope: id }));
    login();
    navigate('/dashboard');
  };
  return (
    <Frame title="Create your account" text="Connecting advertising accounts is free.">
      <form onSubmit={submit} noValidate>
        <Field label="Full name" error={err.name}><input className="inp" value={f.name} onChange={set('name')} /></Field>
        <Field label="Organization name" error={err.org}><input className="inp" value={f.org} onChange={set('org')} /></Field>
        <Field label="Work email" error={err.email}><input className="inp" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Password" error={err.password} hint="At least 8 characters. Use a made-up one."><input className="inp" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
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
