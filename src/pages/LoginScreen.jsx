import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertBanner, Icon } from '../components/common';
import { BrandLogo } from '../components/integrations';
import { colors } from '../theme';
import logo from '../assets/images/upgrateflow-logo-light.png';
import logoFull from '../assets/images/upgrateflow-logo-full-trimmed.png';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const navigate = useNavigate();
  const [companyCode, setCompanyCode] = useState('');
  const [email, setEmail] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = companyCode.trim().length > 0 && EMAIL_PATTERN.test(email.trim()) && acceptedTerms;

  const handleSendOtp = e => {
    e.preventDefault();
    if (!companyCode.trim()) {
      setError('Enter your company code to continue.');
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid registered email address.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms of Use and Privacy Policy.');
      return;
    }
    setError('');
    navigate('/verify-otp', { state: { email: email.trim(), companyCode: companyCode.trim() } });
  };

  return (
    <div className="auth-page page-transition">
      <div className="auth-brand-col">
        <div className="brand-mark">
          <img src={logo} alt="UpgrateFlow" className="wordmark" style={{ height: 72 }} />
        </div>

        <div className="auth-trust-strip">
          <span className="stars">
            {Array.from({ length: 5 }).map((_, i) => (
              <Icon key={i} name="star" size={13} color={colors.accent} />
            ))}
          </span>
          <span className="label">Trusted by growing sales teams every day</span>
        </div>

        <div className="auth-brand-quote">
          <h1 className="h1">All your lead sources. One calm workspace.</h1>
          <p>
            Facebook, Instagram, WhatsApp, LinkedIn, Google Ads and 10 more platforms sync into
            UpgrateFlow automatically — so your team always works from one source of truth.
          </p>

          <div className="auth-benefit-list">
            {[
              'No credit card required to get started',
              'Live in minutes — we sync your existing sources',
              'Your company’s leads stay private, always',
            ].map(item => (
              <div key={item} className="auth-benefit-item">
                <span className="check-dot">
                  <Icon name="check" size={12} color={colors.primaryDark} />
                </span>
                {item}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 26, marginTop: 28 }}>
            {['facebook', 'whatsapp', 'linkedin', 'instagram', 'googleAds'].map(brand => (
              <div
                key={brand}
                style={{
                  width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.95)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-sm)',
                }}>
                <BrandLogo brand={brand} size={20} />
              </div>
            ))}
          </div>

          <div className="auth-brand-stat-card">
            <span className="stat-icon">
              <Icon name="zap" size={17} color={colors.primaryDark} />
            </span>
            <div>
              <p className="stat-value">15 platforms</p>
              <p className="stat-label">synced automatically, in real time</p>
            </div>
          </div>
        </div>

        <div className="auth-trust-badges">
          <span className="badge-item"><Icon name="shieldCheck" size={15} /> Secure sign-in</span>
          <span className="badge-item"><Icon name="zap" size={15} /> Real-time sync</span>
        </div>
      </div>

      <div className="auth-form-col">
        <div className="auth-form-inner">
          <div className="auth-mobile-brand">
            <img src={logoFull} alt="UpgrateFlow — Your Business, Unified" style={{ height: 64, width: 'auto' }} />
          </div>

          <div className="auth-step-label">
            <span>Step 1 of 2</span>
            <span>Sign in</span>
          </div>
          <div className="step-pill-row">
            <span className="step-pill active" />
            <span className="step-pill" />
          </div>

          <h1 className="h1">Sign in to your workspace</h1>
          <p className="body-text text-secondary" style={{ marginTop: 10, marginBottom: 28 }}>
            Enter your company code and email to receive a one-time code.
          </p>

          <form onSubmit={handleSendOtp}>
            <label className="field-label">
              Company code <span className="required">*</span>
            </label>
            <div className="input-icon-field">
              <span className="input-icon"><Icon name="building" size={16} color={colors.textTertiary} /></span>
              <input
                className="text-input"
                value={companyCode}
                onChange={e => {
                  setCompanyCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. SIV001"
                autoCapitalize="characters"
                autoCorrect="off"
                autoFocus
              />
            </div>

            <label className="field-label" style={{ marginTop: 20 }}>
              Registered email address <span className="required">*</span>
            </label>
            <div className="input-icon-field">
              <span className="input-icon"><Icon name="mail" size={16} color={colors.textTertiary} /></span>
              <input
                className="text-input"
                type="email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@company.com"
                autoCapitalize="none"
                autoCorrect="off"
              />
            </div>
            <p className="helper-text">We'll email a 4-digit code, valid for 10 minutes.</p>

            {error ? <div style={{ marginTop: 14 }}><AlertBanner message={error} severity="error" /></div> : null}

            <button type="button" className="checkbox-row" onClick={() => setAcceptedTerms(v => !v)}>
              <span className={`checkbox-box ${acceptedTerms ? 'checked' : ''}`}>
                {acceptedTerms && <Icon name="check" size={13} color="#fff" />}
              </span>
              <span className="terms-text">
                I accept the <span className="terms-link">Terms of Use</span> and{' '}
                <span className="terms-link">Privacy Policy</span>
              </span>
            </button>

            <button type="submit" className="btn btn-primary btn-pill btn-block" style={{ marginTop: 24 }} disabled={!canSubmit}>
              <Icon name="lock" size={15} color={canSubmit ? '#fff' : colors.textTertiary} />
              Send OTP
              <Icon name="arrowRight" size={15} color={canSubmit ? '#fff' : colors.textTertiary} />
            </button>
          </form>

          <button className="link-btn caption-medium auth-back-link" onClick={() => navigate('/')}>
            <Icon name="chevronLeft" size={14} color={colors.primary} /> Back to home
          </button>

          <div className="demo-note-row">
            <Icon name="info" size={16} color={colors.textSecondary} />
            <p className="demo-note">
              Access is restricted to authorised users of your company. This is a UI prototype —
              no real OTP is sent.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
