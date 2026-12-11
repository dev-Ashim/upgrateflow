// All organizations are fictional. Phone numbers start with 5 so they cannot be real Indian mobiles.
// since = days before the demo starts that the organization signed up.
export const mockOrganizations = [
  { id: 'org_skyline', code: 'UF-1001', name: 'Skyline Realty', industry: 'Real estate', city: 'Pune', contact: 'Meera Kulkarni', email: 'accounts@skyline.example', phone: '+91 55120 44810', status: 'active', since: 210 },
  { id: 'org_velocity', code: 'UF-1002', name: 'Velocity Motors', industry: 'Automobile', city: 'Ahmedabad', contact: 'Rohan Desai', email: 'it@velocitymotors.example', phone: '+91 55410 22901', status: 'active', since: 196 },
  { id: 'org_brightpath', code: 'UF-1003', name: 'BrightPath Academy', industry: 'Education', city: 'Bengaluru', contact: 'Anita Rao', email: 'admissions@brightpath.example', phone: '+91 58020 61347', status: 'active', since: 181 },
  { id: 'org_adcraft', code: 'UF-1004', name: 'AdCraft Media', industry: 'Marketing agency', city: 'Mumbai', contact: 'Kabir Sethi', email: 'hello@adcraft.example', phone: '+91 59870 13302', status: 'active', since: 166 },
  { id: 'org_harbour', code: 'UF-1005', name: 'Harbour Clinics', industry: 'Healthcare', city: 'Kochi', contact: 'Leena Thomas', email: 'ops@harbourclinics.example', phone: '+91 57730 90412', status: 'active', since: 9 },
  { id: 'org_northwind', code: 'UF-1006', name: 'Northwind Interiors', industry: 'Retail', city: 'Hyderabad', contact: 'Imran Siddiqui', email: 'admin@northwind.example', phone: '+91 56640 77215', status: 'suspended', since: 120, suspendedReason: 'Two invoices overdue for more than 30 days.' },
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
