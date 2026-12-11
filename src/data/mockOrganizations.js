// All organizations are fictional.
export const mockOrganizations = [
  { id: 'org_skyline', name: 'Skyline Realty', industry: 'Real estate', city: 'Pune', contact: 'Meera Kulkarni' },
  { id: 'org_velocity', name: 'Velocity Motors', industry: 'Automobile', city: 'Ahmedabad', contact: 'Rohan Desai' },
  { id: 'org_brightpath', name: 'BrightPath Academy', industry: 'Education', city: 'Bengaluru', contact: 'Anita Rao' },
  { id: 'org_adcraft', name: 'AdCraft Media', industry: 'Marketing agency', city: 'Mumbai', contact: 'Kabir Sethi' },
];

export const INDUSTRIES = ['Real estate', 'Automobile', 'Education', 'Marketing agency', 'Healthcare', 'Retail', 'Other'];

/** What customers ask about, by industry. Used to write believable lead details. */
export const INTERESTS = {
  'Real estate': ['2 BHK apartment, Baner', '3 BHK apartment, Wakad', 'Villa plot, Lonavala', 'Office space, Hinjewadi', '4 BHK villa, Koregaon Park'],
  Automobile: ['Compact SUV', 'Premium hatchback', 'Electric sedan', 'Certified pre-owned car', 'Annual service package'],
  Education: ['Data analytics diploma', 'MBA entrance coaching', 'Digital marketing course', 'Class 12 science batch'],
  'Marketing agency': ['Annual gym membership', 'Personal training plan', 'Free trial class'],
  Other: ['Product demo', 'Price quotation', 'Call back request'],
};

export const REQUIREMENTS = [
  'Please share the price list and payment plan.',
  'Looking to decide within this month.',
  'Wants to visit on the weekend.',
  'Asked for a brochure on email.',
  'Comparing with two other options.',
  'Needs details on loan and EMI options.',
  '',
];
