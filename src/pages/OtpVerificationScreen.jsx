import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../components/common';
import { colors } from '../theme';
import { useAuth } from '../routes/AuthContext';
import logo from '../assets/images/upgrateflow-logo-light.png';
import logoFull from '../assets/images/upgrateflow-logo-full-trimmed.png';

const OTP_LENGTH = 4;
const RESEND_SECONDS = 30;

export default function OtpVerificationScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { email, companyCode } = location.state || {};

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const inputRef = useRef(null);

  const canSubmit = code.length === OTP_LENGTH;

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleVerify = e => {
    e.preventDefault();
    if (code.length !== OTP_LENGTH) {
      setError(`Enter the ${OTP_LENGTH}-digit demo code.`);
      return;
    }
    setError('');
    login();
    navigate('/dashboard');
  };

  const handleResend = () => {
    setSecondsLeft(RESEND_SECONDS);
    setCode('');
    inputRef.current?.focus();
  };

  return (
    <div className="auth-page page-transition">
      <div className="auth-brand-col">
        <div className="brand-mark">
          <img src={logo} alt="UpgrateFlow" className="wordmark" style={{ height: 72 }} />
        </div>

        <div className="auth-trust-strip">
          <span className="stars">
            <Icon name="shieldCheck" size={14} color={colors.accent} />
          </span>
          <span className="label">Bank-grade encrypted verification</span>
        </div>

        <div className="auth-brand-quote">
          <h1 className="h1">Almost there.</h1>
          <p>
            We've sent a one-time verification code to confirm it's really you. This keeps your
            team's lead data safe, every time.
          </p>

          <div className="auth-benefit-list">
            {[
              'Your code expires automatically in 10 minutes',
              'We never store or share your verification code',
              'Only your registered company email receives it',
            ].map(item => (
              <div key={item} className="auth-benefit-item">
                <span className="check-dot">
                  <Icon name="check" size={12} color={colors.primaryDark} />
                </span>
                {item}
              </div>
            ))}
          </div>

          <div className="auth-brand-stat-card">
            <span className="stat-icon">
              <Icon name="lock" size={17} color={colors.primaryDark} />
            </span>
            <div>
              <p className="stat-value">4-digit code</p>
              <p className="stat-label">valid for this sign-in attempt only</p>
            </div>
          </div>
        </div>

        <div className="auth-trust-badges">
          <span className="badge-item"><Icon name="shieldCheck" size={15} /> Encrypted session</span>
          <span className="badge-item"><Icon name="check" size={15} /> No code stored</span>
        </div>
      </div>

      <div className="auth-form-col">
        <div className="auth-form-inner">
          <div className="auth-mobile-brand">
            <img src={logoFull} alt="UpgrateFlow — Your Business, Unified" style={{ height: 64, width: 'auto' }} />
          </div>

          <div className="step-pill-row">
            <span className="step-pill done" />
            <span className="step-pill active" />
          </div>

          <div className="otp-icon-circle">
            <Icon name="mail" size={24} color={colors.primary} />
          </div>

          <h1 className="h1" style={{ textAlign: 'center' }}>Verify your email</h1>
          <p className="body-text text-secondary" style={{ textAlign: 'center', marginTop: 10, marginBottom: 28 }}>
            We've sent a demo code to{' '}
            <strong style={{ color: colors.textPrimary }}>{email ?? 'your email'}</strong>
            {companyCode ? (
              <> for company code <strong style={{ color: colors.textPrimary }}>{companyCode}</strong></>
            ) : null}
            .
          </p>

          <form onSubmit={handleVerify}>
            <div className="otp-code-row" onClick={() => inputRef.current?.focus()}>
              {Array.from({ length: OTP_LENGTH }).map((_, i) => (
                <div key={i} className={`otp-digit ${code[i] ? 'filled' : ''}`}>
                  {code[i] ?? ''}
                </div>
              ))}
            </div>
            <input
              ref={inputRef}
              className="otp-hidden-input"
              value={code}
              onChange={e => {
                setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH));
                if (error) setError('');
              }}
              inputMode="numeric"
              maxLength={OTP_LENGTH}
              autoFocus
            />

            {error ? <p className="error-text" style={{ textAlign: 'center' }}>{error}</p> : null}

            <button type="submit" className="btn btn-primary btn-pill btn-block" style={{ marginTop: 24 }} disabled={!canSubmit}>
              Verify &amp; continue
            </button>

            <div style={{ textAlign: 'center', marginTop: 18 }}>
              {secondsLeft > 0 ? (
                <span className="caption">Resend code in {secondsLeft}s</span>
              ) : (
                <button type="button" className="link-btn caption-medium" onClick={handleResend}>Resend code</button>
              )}
            </div>

            <button
              type="button"
              className="link-btn caption-medium"
              style={{ display: 'block', margin: '12px auto 0', color: colors.textSecondary }}
              onClick={() => navigate('/login')}>
              ← Back to Login
            </button>
          </form>

          <div className="demo-note-row">
            <Icon name="info" size={16} color={colors.textSecondary} />
            <p className="demo-note">
              Demo-only verification. No real OTP is sent or validated — any {OTP_LENGTH}-digit code
              continues to the app in this prototype.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
