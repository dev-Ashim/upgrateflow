// Fictional people. Platform users run UpgrateFlow, the rest belong to customer organizations.
// memberships: one entry per organization the person can open, with their role there.
// since / active = days and minutes before the demo starts.
export const mockUsers = [
  { id: 'u_admin', name: 'Arjun Menon', email: 'admin@upgrateflow.demo', platform: true, roleId: 'role_super', memberships: [], status: 'active', since: 240, active: 4 },
  { id: 'u_ops', name: 'Sana Qureshi', email: 'sana.ops@upgrateflow.demo', platform: true, roleId: 'role_super', memberships: [], status: 'active', since: 150, active: 95 },

  // The demo organization user works at an agency, so it can open its clients' organizations too.
  { id: 'u_demo', name: 'Kabir Sethi', email: 'user@upgrateflow.demo', memberships: [{ orgId: 'org_skyline', roleId: 'role_admin' }, { orgId: 'org_adcraft', roleId: 'role_owner' }, { orgId: 'org_velocity', roleId: 'role_viewer' }], status: 'active', since: 166, active: 1 },

  { id: 'u_meera', name: 'Meera Kulkarni', email: 'meera@skyline.example', memberships: [{ orgId: 'org_skyline', roleId: 'role_owner' }], status: 'active', since: 210, active: 38 },
  { id: 'u_nikhil', name: 'Nikhil Joshi', email: 'nikhil@skyline.example', memberships: [{ orgId: 'org_skyline', roleId: 'role_manager' }], status: 'active', since: 180, active: 12 },
  { id: 'u_priya', name: 'Priya Nair', email: 'priya@skyline.example', memberships: [{ orgId: 'org_skyline', roleId: 'role_agent' }], status: 'active', since: 120, active: 26 },
  { id: 'u_karan', name: 'Karan Verma', email: 'karan@skyline.example', memberships: [{ orgId: 'org_skyline', roleId: 'role_viewer' }], status: 'inactive', since: 160, active: 60 * 24 * 41 },

  { id: 'u_rohan', name: 'Rohan Desai', email: 'rohan@velocitymotors.example', memberships: [{ orgId: 'org_velocity', roleId: 'role_owner' }], status: 'active', since: 196, active: 140 },
  { id: 'u_farah', name: 'Farah Shaikh', email: 'farah@velocitymotors.example', memberships: [{ orgId: 'org_velocity', roleId: 'role_agent' }], status: 'active', since: 90, active: 55 },

  { id: 'u_anita', name: 'Anita Rao', email: 'anita@brightpath.example', memberships: [{ orgId: 'org_brightpath', roleId: 'role_owner' }], status: 'active', since: 181, active: 60 * 20 },
  { id: 'u_vivek', name: 'Vivek Pillai', email: 'vivek@brightpath.example', memberships: [{ orgId: 'org_brightpath', roleId: 'role_manager' }], status: 'invited', since: 3, active: null },

  { id: 'u_tanvi', name: 'Tanvi Shah', email: 'tanvi@adcraft.example', memberships: [{ orgId: 'org_adcraft', roleId: 'role_agent' }], status: 'active', since: 100, active: 210 },

  { id: 'u_leena', name: 'Leena Thomas', email: 'leena@harbourclinics.example', memberships: [{ orgId: 'org_harbour', roleId: 'role_owner' }], status: 'active', since: 9, active: 60 * 5 },
  { id: 'u_imran', name: 'Imran Siddiqui', email: 'imran@northwind.example', memberships: [{ orgId: 'org_northwind', roleId: 'role_owner' }], status: 'active', since: 120, active: 60 * 24 * 12 },
];

// Prototype sign-in only. These are made-up demo credentials, never real passwords.
export const DEMO_CREDENTIALS = {
  'admin@upgrateflow.demo': { password: 'admin123', userId: 'u_admin' },
  'user@upgrateflow.demo': { password: 'user123', userId: 'u_demo' },
};

export const USER_STATUS = {
  active: { label: 'Active', tone: 'success' },
  invited: { label: 'Invited', tone: 'info' },
  inactive: { label: 'Deactivated', tone: 'neutral' },
};
