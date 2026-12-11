// Demo advertising accounts. 10 Facebook, 5 Instagram and 6 Google Ads.
// weight = average leads per day. today = leads received today (8 + 10 + 12 = 30 in total).
// stopped = days since the connection stopped bringing in leads.
const F = (name, campaign) => ({ name, campaign });

const RAW = [
  ['fb_sky_res', 'facebook', 'Skyline Realty Residential', 'org_skyline', { weight: 1.5, today: 2, pages: [['Skyline Realty', [F('Buy Your Dream Property', 'Dream Homes 2026'), F('Book a Site Visit', 'Weekend Site Visits')]], ['Skyline Homes Pune', [F('Home Loan Help', 'Ready to Move')]]] }],
  ['fb_sky_villa', 'facebook', 'Skyline Luxury Villas', 'org_skyline', { weight: 1.1, today: 1, pages: [['Skyline Luxury Villas', [F('Private Villa Tour', 'Villa Launch'), F('Download Brochure', 'Villa Launch')]]] }],
  ['fb_sky_com', 'facebook', 'Skyline Commercial', 'org_skyline', { weight: 0.8, today: 1, pages: [['Skyline Commercial Spaces', [F('Office Space Enquiry', 'Office Leasing Q4')]]] }],
  ['fb_sky_plot', 'facebook', 'Skyline Plots & Land', 'org_skyline', { weight: 1, status: 'expired', stopped: 4, pages: [['Skyline Plots', [F('Plot Price List', 'Land Investment')]]] }],
  ['fb_vel_new', 'facebook', 'Velocity Motors New Cars', 'org_velocity', { weight: 1.2, today: 1, pages: [['Velocity Motors', [F('Book a Test Drive', 'SUV Test Drive'), F('Exchange Offer', 'Exchange Bonus')]]] }],
  ['fb_vel_old', 'facebook', 'Velocity Pre-owned', 'org_velocity', { weight: 0.9, today: 1, pages: [['Velocity Pre-owned', [F('Get Best Price', 'Certified Cars')]]] }],
  ['fb_vel_srv', 'facebook', 'Velocity Service Centre', 'org_velocity', { weight: 0.7, status: 'error', stopped: 1, pages: [['Velocity Service', [F('Service Booking', 'Monsoon Service Camp')]]] }],
  ['fb_bp_main', 'facebook', 'BrightPath Academy', 'org_brightpath', { weight: 1, today: 1, pages: [['BrightPath Academy', [F('Talk to a Counsellor', 'Admissions 2027'), F('Scholarship Test', 'Scholarship Drive')]]] }],
  ['fb_bp_on', 'facebook', 'BrightPath Online', 'org_brightpath', { weight: 0.5, status: 'inactive', stopped: 21, pages: [['BrightPath Online', [F('Free Demo Class', 'Online Courses')]]] }],
  ['fb_ad_gym', 'facebook', 'FitNest Gyms (client)', 'org_adcraft', { weight: 0.8, today: 1, pages: [['FitNest Gyms', [F('Free Trial Class', 'New Year Fitness')]]] }],

  ['ig_sky', 'instagram', '@skyline.realty', 'org_skyline', { weight: 2.8, today: 3, pages: [['@skyline.realty', [F('Dream Home Enquiry', 'Dream Homes Reels'), F('Virtual Tour', 'Story Ads')]]] }],
  ['ig_sky_villa', 'instagram', '@skyline.villas', 'org_skyline', { weight: 1.9, today: 2, pages: [['@skyline.villas', [F('Villa Walkthrough', 'Villa Launch Reels')]]] }],
  ['ig_vel', 'instagram', '@velocity.motors', 'org_velocity', { weight: 2.5, today: 3, pages: [['@velocity.motors', [F('Test Drive at Home', 'Electric Launch'), F('Festive Offer', 'Festive Reels')]]] }],
  ['ig_bp', 'instagram', '@brightpath.academy', 'org_brightpath', { weight: 1.4, status: 'expired', stopped: 2, pages: [['@brightpath.academy', [F('Course Finder', 'Student Stories')]]] }],
  ['ig_gym', 'instagram', '@fitnest.gyms', 'org_adcraft', { weight: 1.6, today: 2, pages: [['@fitnest.gyms', [F('Membership Offer', 'New Year Reels')]]] }],

  ['ga_sky', 'googleAds', 'Skyline Realty Ads', 'org_skyline', { weight: 2.2, today: 2, pages: [['Search campaigns', [F('Property Search Lead Form', 'Flats in Pune'), F('Callback Request', 'Brand Search')]]] }],
  ['ga_vel', 'googleAds', 'Velocity Motors Ads', 'org_velocity', { weight: 2.6, today: 3, pages: [['Search campaigns', [F('Car Quote Form', 'Cars Near Me')]], ['Video campaigns', [F('Test Drive Form', 'EV Awareness')]]] }],
  ['ga_bp', 'googleAds', 'BrightPath Admissions Ads', 'org_brightpath', { weight: 2.7, today: 3, pages: [['Search campaigns', [F('Admission Enquiry', 'MBA Coaching')]]] }],
  // One company can run several Google Ads accounts at the same time.
  ['ga_sky_lux', 'googleAds', 'Skyline Luxury Ads', 'org_skyline', { weight: 1.5, today: 2, pages: [['Display campaigns', [F('Villa Brochure Form', 'Luxury Villas Display')]]] }],
  ['ga_sky_com', 'googleAds', 'Skyline Commercial Ads', 'org_skyline', { weight: 0.9, today: 1, pages: [['Search campaigns', [F('Office Enquiry Form', 'Office Space Pune')]]] }],
  ['ga_vel_old', 'googleAds', 'Velocity Pre-owned Ads', 'org_velocity', { weight: 1.2, today: 1, pages: [['Search campaigns', [F('Used Car Quote Form', 'Used Cars Near Me')]]] }],
];

const ERRORS = {
  expired: 'The access permission has expired. Reconnect to continue receiving leads.',
  error: 'The platform rejected the last two sync attempts. Reconnect to check page permissions.',
  inactive: 'Monitoring was turned off for this account.',
};
export const accountIssue = status => ERRORS[status] || '';

function externalId(platform, i) {
  if (platform === 'googleAds') return `000-${410 + i}-${2200 + i * 37}`;
  return `${platform === 'facebook' ? 'FB' : 'IG'}-DEMO-${10240 + i * 61}`;
}

export const seedAccounts = RAW.map(([id, platform, name, orgId, o], i) => ({
  id,
  platform,
  name,
  orgId,
  externalId: externalId(platform, i),
  business: name,
  status: o.status || 'active',
  weight: o.weight,
  today: o.today || 0,
  stopped: o.stopped || 0,
  since: 200 - i * 5,
  sources: o.pages.map(([pageName, forms], p) => ({
    id: `${id}_p${p}`,
    name: pageName,
    forms: forms.map((f, k) => ({ id: `${id}_p${p}f${k}`, ...f, monitored: true })),
  })),
}));

/** Accounts shown as "available" inside the simulated connection flow. */
const avail = (id, platform, business, name, adAccount, page, forms) => ({
  id, platform, business, name, adAccount, externalId: adAccount, sources: [{ id: `${id}_p0`, name: page, forms: forms.map((f, k) => ({ id: `${id}_p0f${k}`, name: f[0], campaign: f[1], monitored: true })) }],
});
export const availableAccounts = [
  avail('av_fb1', 'facebook', 'Northwind Group', 'Northwind Interiors', 'ACT-DEMO-7701', 'Northwind Interiors', [['Free Design Consultation', 'Modular Kitchens'], ['Get a Quote', 'Home Makeover']]),
  avail('av_fb2', 'facebook', 'Northwind Group', 'Northwind Furniture', 'ACT-DEMO-7702', 'Northwind Furniture', [['Store Visit Booking', 'Winter Sale']]),
  avail('av_fb3', 'facebook', 'Northwind Group', 'Northwind Outdoor', 'ACT-DEMO-7703', 'Northwind Outdoor', [['Catalogue Download', 'Garden Range']]),
  avail('av_fb4', 'facebook', 'Harbour Clinics', 'Harbour Dental Care', 'ACT-DEMO-8120', 'Harbour Dental Care', [['Book an Appointment', 'Smile Month'], ['Ask a Doctor', 'Implants']]),
  avail('av_fb5', 'facebook', 'Harbour Clinics', 'Harbour Skin Studio', 'ACT-DEMO-8121', 'Harbour Skin Studio', [['Free Skin Check', 'Skin Care Week']]),
  avail('av_ig1', 'instagram', 'Northwind Group', '@northwind.interiors', 'ACT-DEMO-7701', '@northwind.interiors', [['Design Idea Request', 'Reels: Before & After']]),
  avail('av_ig2', 'instagram', 'Northwind Group', '@northwind.living', 'ACT-DEMO-7702', '@northwind.living', [['Offer Sign-up', 'Winter Sale Stories']]),
  avail('av_ig3', 'instagram', 'Harbour Clinics', '@harbour.dental', 'ACT-DEMO-8120', '@harbour.dental', [['Smile Quiz', 'Smile Month Reels'], ['Appointment Request', 'Story Ads']]),
  avail('av_li1', 'linkedin', 'Northwind Group', 'Northwind Group', 'LI-DEMO-5101', 'Northwind Group', [['Office Interiors Enquiry', 'Workspace Design'], ['Partner With Us', 'Architects Network']]),
  avail('av_li2', 'linkedin', 'Northwind Group', 'Northwind Careers', 'LI-DEMO-5102', 'Northwind Careers', [['Franchise Enquiry', 'Franchise 2027']]),
  avail('av_li3', 'linkedin', 'Harbour Clinics', 'Harbour Corporate Health', 'LI-DEMO-5210', 'Harbour Corporate Health', [['Employee Health Plan', 'Corporate Wellness']]),
  avail('av_wa1', 'whatsapp', 'Northwind Group', 'Northwind Sales', 'WA-DEMO-6301', 'Northwind Sales', [['Chat for a Quote', 'Click to WhatsApp: Kitchens'], ['Ask About Offers', 'Click to WhatsApp: Winter Sale']]),
  avail('av_wa2', 'whatsapp', 'Northwind Group', 'Northwind Support', 'WA-DEMO-6302', 'Northwind Support', [['Store Enquiry', 'Website Chat Button']]),
  avail('av_wa3', 'whatsapp', 'Harbour Clinics', 'Harbour Appointments', 'WA-DEMO-6410', 'Harbour Appointments', [['Book on WhatsApp', 'Click to WhatsApp: Smile Month']]),
  avail('av_ga1', 'googleAds', 'Northwind Group', 'Northwind Search Ads', '000-771-4410', 'Search campaigns', [['Kitchen Quote Form', 'Modular Kitchen Pune'], ['Callback Form', 'Brand Search']]),
  avail('av_ga3', 'googleAds', 'Northwind Group', 'Northwind Video Ads', '000-771-4411', 'Video campaigns', [['Showroom Visit Form', 'Home Makeover Video']]),
  avail('av_ga4', 'googleAds', 'Northwind Group', 'Northwind Shopping Ads', '000-771-4412', 'Performance Max', [['Offer Form', 'Winter Sale']]),
  avail('av_ga2', 'googleAds', 'Harbour Clinics', 'Harbour Clinics Ads', '000-812-9034', 'Search campaigns', [['Appointment Form', 'Dentist Near Me']]),
];
