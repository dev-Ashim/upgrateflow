import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/common';
import { BrandLogo } from '../components/integrations';
import logo from '../assets/images/upgrateflow-logo.png';

const FEATURES = [
  { icon: 'link', title: 'Connect once', body: 'Add all your Facebook, Instagram, Google Ads, LinkedIn and WhatsApp accounts, for as many companies as you manage. Connecting is free.' },
  { icon: 'activity', title: 'Every lead in one list', body: 'No more logging in to every platform and joining CSV files. See which accounts are working and which need attention.' },
  { icon: 'connect', title: 'Send them anywhere', body: 'Push leads to the CRM or ERP you already use through an API or webhook, or download a CSV.' },
];

export default function WelcomeScreen() {
  const navigate = useNavigate();

  return (
    <div className="page-transition" style={{ background: 'var(--surface)' }}>
      <div className="content-container">
        <nav className="landing-nav">
          <img src={logo} alt="UpgrateFlow" style={{ height: 26 }} />
          <div className="landing-nav-actions">
            <button className="link-btn body-medium" onClick={() => navigate('/login')}>Log in</button>
            <button className="btn btn-primary btn-pill" onClick={() => navigate('/register')}>Get Started</button>
          </div>
        </nav>

        <section className="landing-hero">
          <div className="landing-hero-text">
            <span className="landing-eyebrow">
              <span className="dot" /> Open lead integration platform
            </span>
            <h1 className="landing-heading">
              All your ad leads.<br />
              In one <span className="accent underline">place.</span>
            </h1>
            <p className="landing-subtitle">
              Connect your advertising accounts. Collect all your leads in one place.
              Send them anywhere.
            </p>
            <div className="landing-cta-row">
              <button className="btn btn-primary btn-pill" onClick={() => navigate('/register')}>
                Get Started
                <Icon name="arrowRight" size={16} color="#fff" />
              </button>
              <button className="btn btn-secondary btn-pill" onClick={() => navigate('/login')}>
                Log in to the demo
              </button>
            </div>
            <div className="landing-stats-row">
              <div>
                <p className="landing-stat-value">5</p>
                <p className="caption">Lead platforms</p>
              </div>
              <div>
                <p className="landing-stat-value">1</p>
                <p className="caption">Shared lead list</p>
              </div>
              <div>
                <p className="landing-stat-value">Any</p>
                <p className="caption">CRM or ERP</p>
              </div>
            </div>
          </div>

          <div className="landing-hero-visual">
            <div className="landing-visual">
              <div className="landing-visual-grid" />
              <div style={{ position: 'relative', width: 'min(420px, 84%)', padding: '36px 0', color: '#fff' }}>
                {[['facebook', 'Facebook', 8], ['instagram', 'Instagram', 10], ['googleAds', 'Google Ads', 12]].map(([key, name, count]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#fff', color: 'var(--text-primary)', borderRadius: 10, padding: '13px 16px', marginBottom: 10 }}>
                    <BrandLogo brand={key} size={24} />
                    <span className="body-medium" style={{ flex: 1 }}>{name}</span>
                    <span className="h2">{count}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderTop: '2px solid var(--gold)', padding: '16px 16px 18px', marginTop: 18 }}>
                  <span>Leads in one list</span>
                  <span className="display-lg">30</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['Your CRM', 'Your ERP', 'CSV file'].map(name => (
                    <span key={name} style={{ flex: 1, textAlign: 'center', border: '1px solid rgba(255,255,255,0.4)', borderRadius: 10, padding: '11px 6px', fontSize: 13.5, fontWeight: 600 }}>{name}</span>
                  ))}
                </div>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)', marginTop: 14, textAlign: 'center' }}>Example numbers</p>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-feature-grid">
          {FEATURES.map(f => (
            <div key={f.title} className="landing-feature-card">
              <div className="landing-feature-icon">
                <Icon name={f.icon} size={20} />
              </div>
              <h3 className="h3">{f.title}</h3>
              <p className="body-text text-secondary" style={{ marginTop: 8, lineHeight: 1.6 }}>{f.body}</p>
            </div>
          ))}
        </section>

        <section className="landing-footer-cta">
          <h2 className="h1">See it with demo data</h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', marginTop: 10, maxWidth: 440, marginInline: 'auto' }}>
            Explore the full prototype. No real advertising account is needed.
          </p>
          <button className="btn btn-gold btn-pill" style={{ marginTop: 24 }} onClick={() => navigate('/login')}>
            Get Started
            <Icon name="arrowRight" size={16} color="#fff" />
          </button>
        </section>

        <div className="landing-footer-bar">
          <span>© 2026 UpgrateFlow · UI prototype — all data shown is sample data</span>
          <span>Built for demo purposes</span>
        </div>
      </div>
    </div>
  );
}
