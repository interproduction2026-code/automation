import { AutomationCampaign, CustomerRecord } from '../data/crmDemoData';
import { DemoMessage } from '../lib/demoStore';

export type AutomationMode = 'simulation' | 'live';

export interface ParsedDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  iso: string; // YYYY-MM-DD
  monthDay: string; // MM-DD
}

/**
 * Parses YYYY-MM-DD or DD-MM-YYYY strictly without UTC timezone shifts.
 */
export function parseNormalizedDate(input: string): ParsedDate | null {
  const s = (input || '').trim();
  if (!s) return null;

  let year = 0;
  let month = 0;
  let day = 0;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  const dmyMatch = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(s);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    year,
    month,
    day,
    iso: `${year}-${mm}-${dd}`,
    monthDay: `${mm}-${dd}`,
  };
}

function getMonthDay(dateStr: string): string {
  const s = (dateStr || '').trim();
  if (!s) return '';
  if (/^\d{2}-\d{2}$/.test(s)) return s; // MM-DD
  const parsed = parseNormalizedDate(s);
  return parsed ? parsed.monthDay : '';
}

export function getTodayKolkataDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

/**
 * Centralized reference date resolver.
 * In `simulation` mode, ALWAYS returns the user-selected date (never system date).
 * In `live` mode, returns today's date in Asia/Kolkata timezone.
 */
export function getAutomationReferenceDate(
  mode: AutomationMode,
  selectedSimulationDate?: string
): ParsedDate | null {
  if (mode === 'simulation') {
    return parseNormalizedDate(selectedSimulationDate || '');
  }
  return parseNormalizedDate(getTodayKolkataDate());
}

export function renderTemplate(template: string, customer: CustomerRecord, referenceDateIso?: string): string {
  return template
    .replace(/\{\{\s*(name|customer_name)\s*\}\}/gi, customer.fullName)
    .replace(/\{\{\s*clinic_name\s*\}\}/gi, 'SHINE ARK Dental Clinic')
    .replace(/\{\{\s*doctor_name\s*\}\}/gi, 'Dr. Jeba Alan')
    .replace(/\{\{\s*appointment_date\s*\}\}/gi, customer.nextAppointment || referenceDateIso || 'TBD')
    .replace(/\{\{\s*appointment_time\s*\}\}/gi, '11:00 AM')
    .replace(/\{\{\s*clinic_phone\s*\}\}/gi, '+91 98000 00000');
}

export function getEligibleCustomers(
  campaign: AutomationCampaign,
  customers: CustomerRecord[],
  ref: ParsedDate
): CustomerRecord[] {
  if (!campaign.enabled) return [];
  const pool = campaign.targetAll
    ? customers
    : customers.filter((c) => campaign.selectedCustomerIds.includes(c.id));

  switch (campaign.scheduleType) {
    case 'birthday':
      // Compare day & month only (ignore birth year)
      return pool.filter((c) => c.dob && getMonthDay(c.dob) === ref.monthDay);

    case 'anniversary':
      // Compare day & month only (ignore wedding year)
      return pool.filter((c) => c.anniversary && getMonthDay(c.anniversary) === ref.monthDay);

    case 'annual_date':
    case 'manual_or_date':
      if (campaign.scheduleDate && getMonthDay(campaign.scheduleDate) === ref.monthDay) {
        return pool;
      }
      return [];

    case 'weekly': {
      // UTC day-of-week prevents local timezone shifting Monday -> Sunday
      const dow = new Date(Date.UTC(ref.year, ref.month - 1, ref.day)).getUTCDay();
      return dow === 1 ? pool : [];
    }

    case 'appointment_reminder':
      return pool.filter((c) => {
        if (!c.nextAppointment) return false;
        const parsed = parseNormalizedDate(c.nextAppointment);
        return parsed ? parsed.iso === ref.iso : false;
      });

    case 'followup_reminder':
      return pool.filter((c) => c.customerType === 'Follow-Up');

    default:
      return [];
  }
}

export interface SimulationRunResult {
  valid: boolean;
  error?: string;
  selectedSimulationDate: string;
  referenceDate: string;
  customersChecked: number;
  birthdayMatches: number;
  anniversaryMatches: number;
  otherMatches: number;
  messages: DemoMessage[];
  messagesGenerated: number;
  eligibleCustomerCount: number;
  automationsTriggered: string[];
  matchReasons: string[];
  executionTimeMs: number;
}

/**
 * Centralized date-based automation simulation engine (DEMO MODE).
 * Always uses `getAutomationReferenceDate(mode, selectedSimulationDate)`.
 */
export function runDateSimulation(
  selectedSimulationDate: string,
  campaigns: AutomationCampaign[],
  customers: CustomerRecord[],
  existingDedupeKeys: Set<string> = new Set(),
  mode: AutomationMode = 'simulation'
): SimulationRunResult {
  const start = performance.now();
  const ref = getAutomationReferenceDate(mode, selectedSimulationDate);

  if (!ref) {
    return {
      valid: false,
      error: `Invalid simulation date: "${selectedSimulationDate}". Use YYYY-MM-DD or DD-MM-YYYY.`,
      selectedSimulationDate,
      referenceDate: '',
      customersChecked: 0,
      birthdayMatches: 0,
      anniversaryMatches: 0,
      otherMatches: 0,
      messages: [],
      messagesGenerated: 0,
      eligibleCustomerCount: 0,
      automationsTriggered: [],
      matchReasons: [],
      executionTimeMs: Math.round(performance.now() - start),
    };
  }

  const generated: DemoMessage[] = [];
  const matchedCustomers = new Set<string>();
  const triggeredCampaigns = new Set<string>();
  const matchReasons: string[] = [];
  let birthdayMatches = 0;
  let anniversaryMatches = 0;
  let otherMatches = 0;

  for (const campaign of campaigns) {
    if (!campaign.enabled) continue;
    const eligible = getEligibleCustomers(campaign, customers, ref);
    if (eligible.length === 0) continue;

    if (campaign.scheduleType === 'birthday') birthdayMatches += eligible.length;
    else if (campaign.scheduleType === 'anniversary') anniversaryMatches += eligible.length;
    else otherMatches += eligible.length;

    matchReasons.push(
      `${campaign.name}: ${eligible.length} match(es) on ${ref.iso} (${campaign.scheduleType})`
    );

    for (const customer of eligible) {
      // Unique key: Customer ID + Automation Type + Event Date + Mode
      const dedupeKey = `${customer.id}::${campaign.id}::${ref.iso}::${mode}`;
      if (existingDedupeKeys.has(dedupeKey)) continue;
      existingDedupeKeys.add(dedupeKey);

      matchedCustomers.add(customer.id);
      triggeredCampaigns.add(campaign.name);

      generated.push({
        id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        direction: 'OUTBOUND',
        body: renderTemplate(campaign.template, customer, ref.iso),
        timestamp: new Date().toISOString(),
        tag: `DEMO [${ref.iso}] • ${campaign.name} → ${customer.fullName}`,
        senderType: 'SYSTEM',
      });
    }
  }

  return {
    valid: true,
    selectedSimulationDate,
    referenceDate: ref.iso,
    customersChecked: customers.length,
    birthdayMatches,
    anniversaryMatches,
    otherMatches,
    messages: generated,
    messagesGenerated: generated.length,
    eligibleCustomerCount: matchedCustomers.size,
    automationsTriggered: Array.from(triggeredCampaigns),
    matchReasons,
    executionTimeMs: Math.max(1, Math.round(performance.now() - start)),
  };
}
