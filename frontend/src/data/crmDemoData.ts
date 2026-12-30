export type CustomerType = 'Regular' | 'VIP' | 'New' | 'Follow-Up';

/** Separate from DemoPatient — represents marketing/CRM customer records. */
export interface CustomerRecord {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  dob: string; // YYYY-MM-DD
  anniversary: string; // YYYY-MM-DD or ''
  lastVisit: string; // YYYY-MM-DD
  nextAppointment: string; // YYYY-MM-DD or ''
  customerType: CustomerType;
}

export type AutomationScheduleType =
  | 'birthday'
  | 'anniversary'
  | 'annual_date'
  | 'weekly'
  | 'appointment_reminder'
  | 'followup_reminder'
  | 'manual_or_date';

export interface AutomationCampaign {
  id: string;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
  scheduleType: AutomationScheduleType;
  scheduleDate: string; // MM-DD for annual_date, or YYYY-MM-DD
  scheduleTime: string; // HH:mm
  frequency: 'Once' | 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
  targetAll: boolean;
  selectedCustomerIds: string[];
  template: string;
}

export interface SimulationHistoryEntry {
  id: string;
  date: string;
  timestamp: string;
  messagesGenerated: number;
  eligibleCustomers: number;
  automationsTriggered: string[];
}

export const INITIAL_CUSTOMERS: CustomerRecord[] = [
  { id: 'CUS-1001', fullName: 'Arjun Subramanian', mobile: '+91 98000 00101', email: 'arjun.s@example.com', dob: '1992-01-01', anniversary: '2019-06-12', lastVisit: '2026-10-15', nextAppointment: '2027-01-10', customerType: 'VIP' },
  { id: 'CUS-1002', fullName: 'Meera Krishnan', mobile: '+91 98000 00102', email: 'meera.k@example.com', dob: '1995-01-14', anniversary: '2021-01-14', lastVisit: '2026-11-02', nextAppointment: '2027-01-15', customerType: 'Regular' },
  { id: 'CUS-1003', fullName: 'Karthik Rajan', mobile: '+91 98000 00103', email: 'karthik.r@example.com', dob: '1988-01-26', anniversary: '2016-08-15', lastVisit: '2026-09-20', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1004', fullName: 'Divya Nair', mobile: '+91 98000 00104', email: 'divya.n@example.com', dob: '1993-08-15', anniversary: '', lastVisit: '2026-12-01', nextAppointment: '2026-12-30', customerType: 'Follow-Up' },
  { id: 'CUS-1005', fullName: 'Surya Prakash', mobile: '+91 98000 00105', email: 'surya.p@example.com', dob: '1990-12-29', anniversary: '2018-12-29', lastVisit: '2026-11-18', nextAppointment: '2027-01-02', customerType: 'VIP' },
  { id: 'CUS-1006', fullName: 'Lakshmi Narayanan', mobile: '+91 98000 00106', email: 'lakshmi.n@example.com', dob: '1985-03-11', anniversary: '2012-05-20', lastVisit: '2026-08-10', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1007', fullName: 'Vikramaditya Menon', mobile: '+91 98000 00107', email: 'vikram.m@example.com', dob: '1994-04-22', anniversary: '2022-02-14', lastVisit: '2026-12-05', nextAppointment: '2027-01-05', customerType: 'New' },
  { id: 'CUS-1008', fullName: 'Priyadharshini S', mobile: '+91 98000 00108', email: 'priya.s@example.com', dob: '1997-05-09', anniversary: '', lastVisit: '2026-11-28', nextAppointment: '', customerType: 'New' },
  { id: 'CUS-1009', fullName: 'Raghavendra Rao', mobile: '+91 98000 00109', email: 'raghav.r@example.com', dob: '1982-06-18', anniversary: '2010-11-25', lastVisit: '2026-10-04', nextAppointment: '2027-01-20', customerType: 'VIP' },
  { id: 'CUS-1010', fullName: 'Nandhini Balasubramanian', mobile: '+91 98000 00110', email: 'nandhini.b@example.com', dob: '1991-07-03', anniversary: '2017-07-03', lastVisit: '2026-09-12', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1011', fullName: 'Siddharth Iyer', mobile: '+91 98000 00111', email: 'siddharth.i@example.com', dob: '1989-02-17', anniversary: '2015-04-30', lastVisit: '2026-12-10', nextAppointment: '2026-12-31', customerType: 'Follow-Up' },
  { id: 'CUS-1012', fullName: 'Keerthana Venkatesh', mobile: '+91 98000 00112', email: 'keerthana.v@example.com', dob: '1996-09-25', anniversary: '', lastVisit: '2026-07-22', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1013', fullName: 'Harishankar Pillai', mobile: '+91 98000 00113', email: 'hari.p@example.com', dob: '1984-10-12', anniversary: '2011-09-09', lastVisit: '2026-11-09', nextAppointment: '2027-02-01', customerType: 'Regular' },
  { id: 'CUS-1014', fullName: 'Shruti Ramaswamy', mobile: '+91 98000 00114', email: 'shruti.r@example.com', dob: '1998-11-04', anniversary: '', lastVisit: '2026-12-14', nextAppointment: '', customerType: 'New' },
  { id: 'CUS-1015', fullName: 'Pradeep Kumar', mobile: '+91 98000 00115', email: 'pradeep.k@example.com', dob: '1987-03-28', anniversary: '2014-01-26', lastVisit: '2026-10-29', nextAppointment: '2027-01-12', customerType: 'VIP' },
  { id: 'CUS-1016', fullName: 'Aishwarya Mohan', mobile: '+91 98000 00116', email: 'aishwarya.m@example.com', dob: '1993-04-06', anniversary: '2020-08-19', lastVisit: '2026-11-21', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1017', fullName: 'Dinesh Karthik', mobile: '+91 98000 00117', email: 'dinesh.k@example.com', dob: '1986-05-14', anniversary: '2013-02-22', lastVisit: '2026-08-30', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1018', fullName: 'Swathi Jayaraman', mobile: '+91 98000 00118', email: 'swathi.j@example.com', dob: '1995-06-30', anniversary: '', lastVisit: '2026-12-03', nextAppointment: '2027-01-03', customerType: 'Follow-Up' },
  { id: 'CUS-1019', fullName: 'Gautam Selvam', mobile: '+91 98000 00119', email: 'gautam.s@example.com', dob: '1990-07-21', anniversary: '2018-05-05', lastVisit: '2026-09-25', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1020', fullName: 'Bhavana Gopal', mobile: '+91 98000 00120', email: 'bhavana.g@example.com', dob: '1994-08-08', anniversary: '2022-11-11', lastVisit: '2026-11-15', nextAppointment: '2027-01-18', customerType: 'VIP' },
  { id: 'CUS-1021', fullName: 'Manoj Thirumalai', mobile: '+91 98000 00121', email: 'manoj.t@example.com', dob: '1983-09-14', anniversary: '2009-12-01', lastVisit: '2026-10-10', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1022', fullName: 'Janani Sundaram', mobile: '+91 98000 00122', email: 'janani.s@example.com', dob: '1999-10-20', anniversary: '', lastVisit: '2026-12-18', nextAppointment: '2027-01-08', customerType: 'New' },
  { id: 'CUS-1023', fullName: 'Vigneshwaran N', mobile: '+91 98000 00123', email: 'vignesh.n@example.com', dob: '1991-11-27', anniversary: '2019-01-01', lastVisit: '2026-11-05', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1024', fullName: 'Pavithra Chandran', mobile: '+91 98000 00124', email: 'pavithra.c@example.com', dob: '1992-12-08', anniversary: '2020-03-14', lastVisit: '2026-12-11', nextAppointment: '2026-12-29', customerType: 'Follow-Up' },
  { id: 'CUS-1025', fullName: 'Nitin Rajagopal', mobile: '+91 98000 00125', email: 'nitin.r@example.com', dob: '1988-02-02', anniversary: '2016-06-18', lastVisit: '2026-09-01', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1026', fullName: 'Revathi Balasubramani', mobile: '+91 98000 00126', email: 'revathi.b@example.com', dob: '1996-03-19', anniversary: '', lastVisit: '2026-11-30', nextAppointment: '2027-01-14', customerType: 'New' },
  { id: 'CUS-1027', fullName: 'Ashwin Srinivasan', mobile: '+91 98000 00127', email: 'ashwin.s@example.com', dob: '1985-04-29', anniversary: '2012-10-10', lastVisit: '2026-10-22', nextAppointment: '', customerType: 'VIP' },
  { id: 'CUS-1028', fullName: 'Lavanya Natarajan', mobile: '+91 98000 00128', email: 'lavanya.n@example.com', dob: '1994-05-23', anniversary: '2021-09-25', lastVisit: '2026-12-08', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1029', fullName: 'Saravanan Murugan', mobile: '+91 98000 00129', email: 'saravanan.m@example.com', dob: '1981-06-05', anniversary: '2008-04-14', lastVisit: '2026-08-19', nextAppointment: '2027-01-25', customerType: 'Regular' },
  { id: 'CUS-1030', fullName: 'Deepika Velayudham', mobile: '+91 98000 00130', email: 'deepika.v@example.com', dob: '1997-07-16', anniversary: '', lastVisit: '2026-12-19', nextAppointment: '2027-01-04', customerType: 'Follow-Up' },
  { id: 'CUS-1031', fullName: 'Bala Subramanian', mobile: '+91 98000 00131', email: 'bala.s@example.com', dob: '1990-10-02', anniversary: '2017-12-15', lastVisit: '2026-11-12', nextAppointment: '', customerType: 'Regular' },
  { id: 'CUS-1032', fullName: 'Harini Venkataraman', mobile: '+91 98000 00132', email: 'harini.v@example.com', dob: '1993-01-01', anniversary: '', lastVisit: '2026-12-01', nextAppointment: '', customerType: 'VIP' },
];

export const INITIAL_AUTOMATIONS: AutomationCampaign[] = [
  {
    id: 'auto_birthday',
    name: 'Birthday Wishes',
    description: 'Send warm birthday greetings with a complimentary dental check-up note.',
    icon: 'Cake',
    enabled: true,
    scheduleType: 'birthday',
    scheduleDate: '',
    scheduleTime: '09:00',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Happy Birthday, {{name}}! 🎂✨ Wishing you a joyful year ahead filled with bright smiles. Celebrate your special day with a complimentary dental check-up at SHINE ARK Dental Clinic!',
  },
  {
    id: 'auto_anniversary',
    name: 'Wedding Anniversary Wishes',
    description: 'Celebrate customer wedding anniversaries with personalized clinic greetings.',
    icon: 'Heart',
    enabled: true,
    scheduleType: 'anniversary',
    scheduleDate: '',
    scheduleTime: '09:30',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Happy Wedding Anniversary, {{name}}! 💐 Wishing you both lifelong happiness, good health, and endless smiles. Warm wishes from SHINE ARK Dental Clinic.',
  },
  {
    id: 'auto_newyear',
    name: 'New Year Greetings',
    description: 'Automated New Year wishes every January 1.',
    icon: 'Sparkles',
    enabled: true,
    scheduleType: 'annual_date',
    scheduleDate: '01-01',
    scheduleTime: '08:00',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Happy New Year, {{name}}! 🎉 May this year bring great health, happiness, and confident smiles. Warm greetings from SHINE ARK Dental Clinic!',
  },
  {
    id: 'auto_pongal',
    name: 'Pongal Festival Wishes',
    description: 'Celebrate harvest festival greetings every January 14.',
    icon: 'Sun',
    enabled: true,
    scheduleType: 'annual_date',
    scheduleDate: '01-14',
    scheduleTime: '08:30',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Iniya Pongal Nalvazhthukkal, {{name}}! 🌾✨ May your home be filled with prosperity, joy, and bright smiles. Warm wishes from SHINE ARK Dental Clinic.',
  },
  {
    id: 'auto_diwali',
    name: 'Diwali Festival Wishes',
    description: 'Send festival of lights greetings with festive dental care reminders.',
    icon: 'Flame',
    enabled: true,
    scheduleType: 'annual_date',
    scheduleDate: '10-20',
    scheduleTime: '09:00',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Happy Diwali, {{name}}! 🪔 Wishing you and your family a sparkling celebration! Remember to rinse after sweets to keep your smile glowing — SHINE ARK Dental Clinic.',
  },
  {
    id: 'auto_republic',
    name: 'Republic Day Greetings',
    description: 'Patriotic greeting sent every January 26.',
    icon: 'Flag',
    enabled: true,
    scheduleType: 'annual_date',
    scheduleDate: '01-26',
    scheduleTime: '08:30',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Happy Republic Day, {{name}}! Wishing you pride, peace, and good health on this special occasion. Warm regards from SHINE ARK Dental Clinic.',
  },
  {
    id: 'auto_independence',
    name: 'Independence Day Greetings',
    description: 'Patriotic greeting sent every August 15.',
    icon: 'Award',
    enabled: true,
    scheduleType: 'annual_date',
    scheduleDate: '08-15',
    scheduleTime: '08:30',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Happy Independence Day, {{name}}! Wishing you freedom, happiness, and healthy smiles always. Warm wishes from SHINE ARK Dental Clinic.',
  },
  {
    id: 'auto_holiday',
    name: 'National & Government Holiday Greetings',
    description: 'Holiday wishes and clinic timing updates for national holidays.',
    icon: 'CalendarHeart',
    enabled: true,
    scheduleType: 'annual_date',
    scheduleDate: '10-02',
    scheduleTime: '09:00',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Warm holiday greetings, {{name}}! Wishing you a peaceful and joyful day with your loved ones. — SHINE ARK Dental Clinic.',
  },
  {
    id: 'auto_seasonal',
    name: 'Seasonal Campaigns (Summer / Winter)',
    description: 'Seasonal oral health tips for hydration and tooth sensitivity.',
    icon: 'CloudSun',
    enabled: true,
    scheduleType: 'manual_or_date',
    scheduleDate: '04-01',
    scheduleTime: '10:00',
    frequency: 'Yearly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Hello {{name}}! Stay hydrated and protect your enamel this season. Book a refreshing dental cleaning at SHINE ARK Dental Clinic!',
  },
  {
    id: 'auto_weekly',
    name: 'Weekly Customer Reminders',
    description: 'Friendly weekly oral hygiene tip sent to selected customers.',
    icon: 'BellRing',
    enabled: false,
    scheduleType: 'weekly',
    scheduleDate: '',
    scheduleTime: '10:00',
    frequency: 'Weekly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Hi {{name}}, weekly smile tip from SHINE ARK Dental Clinic: Brush twice daily for 2 minutes and floss once a day for healthy gums! 😁',
  },
  {
    id: 'auto_free_checkup',
    name: 'Free Dental Checkup Invitations',
    description: 'Invite customers for periodic free dental screening camps.',
    icon: 'Gift',
    enabled: true,
    scheduleType: 'manual_or_date',
    scheduleDate: '01-20',
    scheduleTime: '10:30',
    frequency: 'Monthly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Hello {{name}}! You’re invited to our Free Dental Checkup Camp at SHINE ARK Dental Clinic. Reply "Hi" to reserve your preferred slot with Dr. Jeba Alan!',
  },
  {
    id: 'auto_routine',
    name: 'Routine Dental Checkup Reminders',
    description: 'Six-month routine checkup reminder to maintain oral health.',
    icon: 'ShieldCheck',
    enabled: true,
    scheduleType: 'manual_or_date',
    scheduleDate: '06-01',
    scheduleTime: '11:00',
    frequency: 'Monthly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Hi {{name}}, it’s a great time for your routine dental check-up at SHINE ARK Dental Clinic! Early care keeps your smile strong and healthy.',
  },
  {
    id: 'auto_appt_reminder',
    name: 'Appointment Reminders',
    description: 'Remind customers who have an upcoming scheduled appointment date.',
    icon: 'CalendarCheck',
    enabled: true,
    scheduleType: 'appointment_reminder',
    scheduleDate: '',
    scheduleTime: '09:00',
    frequency: 'Daily',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Reminder: Hello {{name}}, you have an upcoming visit at SHINE ARK Dental Clinic. Please reply if you need to reschedule!',
  },
  {
    id: 'auto_followup',
    name: 'Post-Treatment Follow-up Reminders',
    description: 'Gentle check-in for customers tagged as Follow-Up.',
    icon: 'Stethoscope',
    enabled: true,
    scheduleType: 'followup_reminder',
    scheduleDate: '',
    scheduleTime: '11:00',
    frequency: 'Daily',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Hi {{name}}, checking in from SHINE ARK Dental Clinic! How are you feeling after your recent visit? Reply anytime if you need assistance.',
  },
  {
    id: 'auto_offers',
    name: 'Special Offers & Promotional Campaigns',
    description: 'Promote whitening, scaling, or seasonal family dental packages.',
    icon: 'Tag',
    enabled: false,
    scheduleType: 'manual_or_date',
    scheduleDate: '12-29',
    scheduleTime: '12:00',
    frequency: 'Monthly',
    targetAll: true,
    selectedCustomerIds: [],
    template: 'Exclusive Smile Offer for you, {{name}}! Enjoy 20% off routine scaling & polishing this month at SHINE ARK Dental Clinic. Reply "Hi" to book!',
  },
];

export const CRM_STORAGE_KEYS = {
  customers: 'shine_ark_customers_v1',
  campaigns: 'shine_ark_campaigns_v1',
  simHistory: 'shine_ark_sim_history_v1',
};

export function loadCustomers(): CustomerRecord[] {
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEYS.customers);
    if (!raw) return INITIAL_CUSTOMERS;
    return JSON.parse(raw) as CustomerRecord[];
  } catch {
    return INITIAL_CUSTOMERS;
  }
}

export function loadCampaigns(): AutomationCampaign[] {
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEYS.campaigns);
    if (!raw) return INITIAL_AUTOMATIONS;
    return JSON.parse(raw) as AutomationCampaign[];
  } catch {
    return INITIAL_AUTOMATIONS;
  }
}

export function loadSimHistory(): SimulationHistoryEntry[] {
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEYS.simHistory);
    if (!raw) return [];
    return JSON.parse(raw) as SimulationHistoryEntry[];
  } catch {
    return [];
  }
}
