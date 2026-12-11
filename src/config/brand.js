// Change the product name, tagline or logos here. Every new screen reads from this file.
import logo from '../assets/images/upgrateflow-logo.png';
import logoLight from '../assets/images/upgrateflow-logo-light.png';
import logoFull from '../assets/images/upgrateflow-logo-full-trimmed.png';
import icon from '../assets/images/upgrateflow-icon.png';

export const brand = {
  name: 'UpgrateFlow',
  tagline: 'Connect your advertising accounts. Collect all your leads in one place. Send them anywhere.',
  supportEmail: 'support@example.com',
  logo,
  logoLight,
  logoFull,
  icon,
};

export const PLATFORMS = {
  facebook: { key: 'facebook', name: 'Facebook', color: '#1877F2', accountNoun: 'Page', connectNoun: 'Facebook Pages' },
  instagram: { key: 'instagram', name: 'Instagram', color: '#C13C76', accountNoun: 'Profile', connectNoun: 'Instagram accounts' },
  googleAds: { key: 'googleAds', name: 'Google Ads', color: '#B8860B', accountNoun: 'Ads account', connectNoun: 'Google Ads accounts' },
  // Chart colours differ from the logos on purpose: LinkedIn's blue is too close to Facebook's.
  linkedin: { key: 'linkedin', name: 'LinkedIn', color: '#8B4FC6', accountNoun: 'Company page', connectNoun: 'LinkedIn pages' },
  whatsapp: { key: 'whatsapp', name: 'WhatsApp', color: '#12A150', accountNoun: 'Business number', connectNoun: 'WhatsApp numbers', formNoun: 'chat link' },
};
export const PLATFORM_KEYS = Object.keys(PLATFORMS);

export const LEAD_STATUS = {
  new: { label: 'New', tone: 'info' },
  contacted: { label: 'Contacted', tone: 'gold' },
  interested: { label: 'Interested', tone: 'violet' },
  followup: { label: 'Follow-up', tone: 'warning' },
  converted: { label: 'Converted', tone: 'success' },
  not_interested: { label: 'Not interested', tone: 'neutral' },
};

export const ACCOUNT_STATUS = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'warning' },
  error: { label: 'Connection error', tone: 'error' },
};

export const DELIVERY_STATUS = {
  delivered: { label: 'Delivered', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  failed: { label: 'Failed', tone: 'error' },
};
