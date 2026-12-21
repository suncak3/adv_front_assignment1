import type {
  ArchiveCaseDto,
  CaseCategory,
  CasePriority,
  CaseStatus,
  EvidenceArchiveDto,
  EvidenceDto,
  EvidenceStance,
  EvidenceType,
} from '@/shared/api/contracts';
import type { MockDb } from './db';

/**
 * Deterministic generator for the organisation-wide evidence archive.
 *
 * The archive holds thousands of historical evidence items, so it is generated on demand
 * from a fixed seed instead of being stored in localStorage: every run of the app (and every
 * benchmark run) sees exactly the same records.
 */

const DAY = 86_400_000;
const SEED = 20_261_221;

/** mulberry32 - small, fast, seedable PRNG. */
function createRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type Random = ReturnType<typeof createRandom>;
const pick = <T,>(rnd: Random, list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
const int = (rnd: Random, min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

const SUBJECTS: Record<CaseCategory, string[]> = {
  financial_fraud: ['Invoice splitting', 'Vendor kickbacks', 'Payroll ghost employees', 'Revenue recognition', 'Petty-cash diversion', 'Fake supplier onboarding'],
  cyber_incident: ['Ransomware intrusion', 'Credential stuffing', 'Data exfiltration', 'Business email compromise', 'Malicious OAuth app', 'Insider data leak'],
  compliance: ['GDPR retention breach', 'Sanctions screening gap', 'AML alert backlog', 'Export-control violation', 'Record-keeping lapse', 'Licensing breach'],
  misconduct: ['Expense manipulation', 'Harassment complaint', 'Timesheet fraud', 'Conflict of interest', 'Gift-policy breach', 'Misuse of company assets'],
};
const UNITS = ['Regional Logistics', 'Retail North', 'Treasury', 'Customer Portal', 'Plant 4', 'Shared Services', 'Sales Team B', 'R&D Lab', 'Field Ops', 'HQ Finance', 'Procurement', 'Call Centre'];
const LEADS = ['Alex Morgan', 'Dana Kim', 'Priya Natarajan', 'Tomás Ribeiro', 'Lena Vogel', 'Omar Haddad'];

const TOPICS: Record<CaseCategory, string[]> = {
  financial_fraud: ['Contract steering', 'Undisclosed payments', 'Conflict of interest', 'Inflated pricing', 'Approval bypass', 'Shell companies'],
  cyber_incident: ['Initial access', 'Lateral movement', 'Credential reuse', 'Exfiltration channel', 'Monetisation', 'Internal compromise'],
  compliance: ['Retention jobs disabled', 'Scope of exposure', 'Control ownership', 'Screening coverage', 'Regulator notification', 'Policy awareness'],
  misconduct: ['Duplicate submissions', 'Manager approval', 'Witness accounts', 'Policy breach', 'Timeline of events', 'Prior warnings'],
};

const TITLES: Record<EvidenceType, string[]> = {
  document: ['Signed purchase order', 'Board meeting minutes', 'Vendor master-data change form', 'Internal audit memo', 'Contract amendment', 'Policy acknowledgement', 'Corporate registry extract', 'Email thread export'],
  log: ['Firewall egress log', 'VPN session log', 'ERP approval trail', 'Badge access log', 'Mailbox rule audit', 'Privileged access log', 'DNS query log', 'Endpoint EDR alert'],
  testimony: ['Interview: line manager', 'Interview: accounts clerk', 'Witness statement', 'Interview: system admin', 'Whistleblower follow-up', 'Interview: vendor contact'],
  transaction: ['Wire transfer batch', 'Card statement extract', 'Ledger journal entries', 'Expense claim bundle', 'Payroll run diff', 'Gift-card ledger extract'],
  media: ['CCTV still frames', 'Screenshot of chat', 'Scanned handwritten note', 'Photo of shipping label', 'Voicemail recording', 'Phone screen recording'],
};
const SOURCES: Record<EvidenceType, string[]> = {
  document: ['ERP export', 'Mail server archive', 'Legal department', 'Public registry', 'SharePoint', 'Internal Audit'],
  log: ['Cloud WAF', 'SIEM', 'IAM', 'Physical security', 'EDR console', 'Git history'],
  testimony: ['Interview transcript', 'HR case file', 'Hotline report', 'Legal interview notes'],
  transaction: ['Bank statements (subpoena)', 'Payments DB', 'General ledger', 'Expense system', 'Card issuer portal'],
  media: ['CCTV archive', 'DLP scan', 'Seized device', 'Forensic image', 'Courier records'],
};
const EXCERPTS: Record<EvidenceStance, string[]> = {
  supports: [
    '{n} records match the pattern described in the hypothesis.',
    'Timestamps place the actor at the scene {n} minutes before the event.',
    'Amounts are on average {p}% above the market benchmark.',
    'Approval was granted by the same user in {n} of {m} cases.',
    'Counterparty account shares a beneficial owner with the subject.',
  ],
  contradicts: [
    'No anomalies found in a sample of {n} items.',
    'Subject was on approved leave during {n} of the flagged dates.',
    'Independent review rated the process as compliant ({p}% coverage).',
    'Witness recalls a different sequence of events.',
  ],
  neutral: [
    '{n} items require manual review before classification.',
    'Data covers {m} months; {n} days are missing due to log rotation.',
    'Context only: describes the standard process, not the incident.',
  ],
};
const TYPES: EvidenceType[] = ['document', 'log', 'testimony', 'transaction', 'media'];
const STATUSES: CaseStatus[] = ['closed', 'closed', 'closed', 'in_progress', 'open'];
const PRIORITIES: CasePriority[] = ['low', 'medium', 'medium', 'high', 'critical'];
const CATEGORIES = Object.keys(SUBJECTS) as CaseCategory[];

function stance(rnd: Random): EvidenceStance {
  const r = rnd();
  return r < 0.52 ? 'supports' : r < 0.78 ? 'contradicts' : 'neutral';
}

function fill(rnd: Random, template: string): string {
  return template
    .replace('{n}', String(int(rnd, 2, 480)))
    .replace('{m}', String(int(rnd, 6, 36)))
    .replace('{p}', String(int(rnd, 4, 64)));
}

/** Generates `size` evidence items: the live demo evidence first, then historical archive items. */
export function generateArchive(db: MockDb, size: number, now = Date.now()): EvidenceArchiveDto {
  const rnd = createRandom(SEED);
  const liveCases: ArchiveCaseDto[] = db.cases.map(({ id, title, status, category, priority }) => ({ id, title, status, category, priority }));

  const archiveCaseCount = Math.max(40, Math.round(size / 40));
  const archiveCases: ArchiveCaseDto[] = Array.from({ length: archiveCaseCount }, (_, i) => {
    const category = pick(rnd, CATEGORIES);
    return {
      id: `ac_${String(i + 1).padStart(4, '0')}`,
      title: `${pick(rnd, SUBJECTS[category])} - ${pick(rnd, UNITS)}`,
      status: pick(rnd, STATUSES),
      category,
      priority: pick(rnd, PRIORITIES),
    };
  });
  const leads = new Map(archiveCases.map((c) => [c.id, pick(rnd, LEADS)]));

  const items: EvidenceDto[] = db.evidence.slice(0, size);
  for (let i = items.length; i < size; i++) {
    const c = archiveCases[Math.floor(rnd() * archiveCases.length)];
    const type = pick(rnd, TYPES);
    const s = stance(rnd);
    // average of two uniforms: reliability clusters around the middle, as real source ratings do
    const reliability = Math.round(((rnd() + rnd()) / 2) * 100) / 100;
    items.push({
      id: `ea_${String(i + 1).padStart(5, '0')}`,
      caseId: c.id,
      title: `${pick(rnd, TITLES[type])} #${int(rnd, 100, 9999)}`,
      type,
      source: `${pick(rnd, SOURCES[type])} · ${leads.get(c.id)}`,
      excerpt: fill(rnd, pick(rnd, EXCERPTS[s])),
      reliability,
      stance: s,
      topic: pick(rnd, TOPICS[c.category]),
      collectedAt: new Date(now - Math.floor(rnd() * 900 * DAY) - int(rnd, 0, 86_399) * 1000).toISOString(),
    });
  }
  return { items, cases: [...liveCases, ...archiveCases] };
}
