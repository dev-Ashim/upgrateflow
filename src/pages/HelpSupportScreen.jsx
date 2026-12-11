import { useMemo, useState } from 'react';
import { Icon, ScreenHeader, SectionHeader } from '../components/common';
import { colors } from '../theme';
import { faqs, SUPPORT_EMAIL, BUSINESS_EMAIL, SUPPORT_PHONE_LABEL, SUPPORT_WHATSAPP_NUMBER } from '../data/faqs';

export default function HelpSupportScreen() {
  const [query, setQuery] = useState('');
  const [expandedFaqId, setExpandedFaqId] = useState(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return faqs;
    return faqs.filter(
      faq => faq.question.toLowerCase().includes(normalizedQuery) || faq.answer.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const openMailto = (email, subject) => {
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}`;
  };

  const openWhatsapp = () => {
    const message = encodeURIComponent("Hi, I need help with UpgrateFlow.");
    window.open(`https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  const contactItems = [
    {
      id: 'email',
      icon: 'mail',
      label: 'Email support',
      purpose: 'Customer queries, technical problems and general assistance.',
      value: SUPPORT_EMAIL,
      isLink: true,
      onClick: () => openMailto(SUPPORT_EMAIL, 'UpgrateFlow support request'),
    },
    {
      id: 'business',
      icon: 'rocket',
      label: 'Sales & demo requests',
      purpose: 'Product enquiries, pricing, business partnerships and demo requests.',
      value: BUSINESS_EMAIL,
      isLink: true,
      onClick: () => openMailto(BUSINESS_EMAIL, 'UpgrateFlow business enquiry'),
    },
    {
      id: 'whatsapp',
      icon: 'connect',
      label: 'WhatsApp support',
      purpose: "Quick questions when email isn't convenient.",
      value: SUPPORT_PHONE_LABEL,
      isLink: true,
      onClick: openWhatsapp,
    },
  ];

  return (
    <div>
      <ScreenHeader title="Help & Support" showBack />
      <div className="page-scroll narrow-page">
        <div className="help-hero">
          <h2 className="h2">How can we help you today?</h2>
          <p className="body-text text-secondary" style={{ marginTop: 6 }}>Search our FAQs or reach out directly.</p>
        </div>

        <div className="search-field" style={{ marginBottom: 24 }}>
          <Icon name="search" size={16} color={colors.textTertiary} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search FAQs..." />
        </div>

        <SectionHeader title="Contact us" />
        <div className="menu-card">
          {contactItems.map(item => (
            <button key={item.id} className="contact-row" onClick={item.onClick}>
              <div className="contact-icon-wrap">
                <Icon name={item.icon} size={16} color={colors.primary} />
              </div>
              <div className="contact-body">
                <p className="body-medium">{item.label}</p>
                <p className="caption" style={{ marginTop: 2 }}>{item.purpose}</p>
                <p className="caption-medium" style={{ marginTop: 4, color: item.isLink ? colors.primary : colors.textSecondary }}>{item.value}</p>
              </div>
              <Icon name="arrowRight" size={16} color={colors.textSecondary} />
            </button>
          ))}
        </div>
        <div className="warning-row">
          <Icon name="warning" size={13} color={colors.warning} />
          <p className="warning-text">Never share passwords, OTPs or API secrets over email or WhatsApp.</p>
        </div>

        <SectionHeader title="Frequently asked questions" />
        {filteredFaqs.length > 0 ? (
          <div className="menu-card">
            {filteredFaqs.map(faq => {
              const expanded = expandedFaqId === faq.id;
              return (
                <div key={faq.id} className="faq-item">
                  <button className="faq-question-row" onClick={() => setExpandedFaqId(expanded ? null : faq.id)}>
                    <span className="body-medium" style={{ flex: 1 }}>{faq.question}</span>
                    <Icon name={expanded ? 'close' : 'plus'} size={14} color={colors.textSecondary} />
                  </button>
                  {expanded ? <p className="caption faq-answer">{faq.answer}</p> : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="menu-card" style={{ padding: '20px 0', textAlign: 'center' }}>
            <p className="body-text">No results for "{query}".</p>
          </div>
        )}

        <div className="demo-note-row" style={{ marginBottom: 24 }}>
          <Icon name="info" size={16} color={colors.textSecondary} />
          <p className="demo-note">This is a UI prototype — the contact details above are placeholders and aren't monitored yet.</p>
        </div>
      </div>
    </div>
  );
}
