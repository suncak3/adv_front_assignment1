import type { CaseDto, EvidenceDto, NotificationDto, UserDto } from '@/shared/api/contracts';

const DAY = 86_400_000;
export const daysAgo = (d: number): string => new Date(Date.now() - d * DAY).toISOString();

export const DEMO_PASSWORD = 'demo1234';

export const seedUsers: UserDto[] = [
  {
    id: 'u_1',
    email: 'investigator@evidentia.dev',
    fullName: 'Alex Morgan',
    role: 'investigator',
    organization: 'Internal Investigations Unit',
    title: 'Senior Investigator',
  },
  {
    id: 'u_2',
    email: 'analyst@evidentia.dev',
    fullName: 'Dana Kim',
    role: 'analyst',
    organization: 'Forensic Analytics',
    title: 'Data Analyst',
  },
];

type SeedCase = Omit<CaseDto, 'evidenceCount' | 'lastConfidence'>;

export const seedCases: SeedCase[] = [
  {
    id: 'c_1',
    title: 'Procurement kickbacks - Regional Logistics',
    description:
      'Whistleblower report alleges that tenders for warehouse equipment were systematically awarded to a single vendor at inflated prices.',
    hypothesis: 'The procurement manager steered contracts to a related vendor in exchange for undisclosed payments.',
    status: 'in_progress',
    priority: 'critical',
    category: 'financial_fraud',
    leadInvestigator: 'Alex Morgan',
    createdAt: daysAgo(26),
    updatedAt: daysAgo(2),
  },
  {
    id: 'c_2',
    title: 'Credential-stuffing attack on customer portal',
    description: 'Spike of successful logins from residential proxies followed by gift-card balance transfers.',
    hypothesis: 'External attackers reused leaked credentials; no internal system was compromised.',
    status: 'in_progress',
    priority: 'high',
    category: 'cyber_incident',
    leadInvestigator: 'Dana Kim',
    createdAt: daysAgo(18),
    updatedAt: daysAgo(1),
  },
  {
    id: 'c_3',
    title: 'HR archive retention policy breach',
    description: 'Personal files of former employees were found on a shared drive past the 3-year retention window.',
    hypothesis: 'Retention jobs were disabled during the 2024 storage migration and never re-enabled.',
    status: 'open',
    priority: 'medium',
    category: 'compliance',
    leadInvestigator: 'Alex Morgan',
    createdAt: daysAgo(12),
    updatedAt: daysAgo(4),
  },
  {
    id: 'c_4',
    title: 'Expense report manipulation - Sales Team B',
    description: 'Duplicate receipts and weekend client dinners flagged by the expense anomaly detector.',
    hypothesis: 'A team member submitted duplicated receipts across two reporting periods.',
    status: 'open',
    priority: 'low',
    category: 'misconduct',
    leadInvestigator: 'Dana Kim',
    createdAt: daysAgo(6),
    updatedAt: daysAgo(6),
  },
  {
    id: 'c_5',
    title: 'Phishing campaign targeting finance staff',
    description: 'Lookalike-domain emails requested urgent vendor bank-detail changes.',
    hypothesis: 'The campaign originated from a single actor using a lookalike domain registered last month.',
    status: 'closed',
    priority: 'high',
    category: 'cyber_incident',
    leadInvestigator: 'Alex Morgan',
    createdAt: daysAgo(40),
    updatedAt: daysAgo(15),
  },
  {
    id: 'c_6',
    title: 'Insider trading allegation - Q3 earnings',
    description: 'Unusual options activity by an employee relative two days before the Q3 earnings release.',
    hypothesis: 'Material non-public information was shared with a relative before the release.',
    status: 'open',
    priority: 'high',
    category: 'compliance',
    leadInvestigator: 'Alex Morgan',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
];

let n = 0;
const ev = (caseId: string, d: number, e: Omit<EvidenceDto, 'id' | 'caseId' | 'collectedAt'>): EvidenceDto => ({
  id: `e_${++n}`,
  caseId,
  collectedAt: daysAgo(d),
  ...e,
});

export const seedEvidence: EvidenceDto[] = [
  // c_1 procurement
  ev('c_1', 24, { title: 'Tender award register 2024-2025', type: 'document', source: 'ERP export', excerpt: '11 of 13 tenders awarded to Nordline Supply LLC, avg. 18% above median bid.', reliability: 0.92, stance: 'supports', topic: 'Contract steering' }),
  ev('c_1', 22, { title: 'Email thread on tender specifications', type: 'document', source: 'Mail server archive', excerpt: '"Use the spec sheet I sent you - it matches what Nordline can deliver."', reliability: 0.84, stance: 'supports', topic: 'Contract steering' }),
  ev('c_1', 20, { title: 'Interview: procurement clerk', type: 'testimony', source: 'Interview transcript #4', excerpt: 'Clerk states that specs were "always rewritten at the last minute by the manager".', reliability: 0.55, stance: 'supports', topic: 'Contract steering' }),
  ev('c_1', 19, { title: 'Transfers to Baltic Trade Holdings', type: 'transaction', source: 'Bank statements (subpoena)', excerpt: '7 transfers totalling 41,300 EUR from Nordline to an account co-owned by the manager\'s spouse.', reliability: 0.9, stance: 'supports', topic: 'Undisclosed payments' }),
  ev('c_1', 15, { title: 'Internal audit report 2025', type: 'document', source: 'Internal Audit', excerpt: 'No irregularities found in sampled procurement payments (sample size 20).', reliability: 0.6, stance: 'contradicts', topic: 'Undisclosed payments' }),
  ev('c_1', 12, { title: 'Corporate registry extract - Nordline', type: 'document', source: 'Public business registry', excerpt: 'Beneficial owner is the brother-in-law of the procurement manager.', reliability: 0.95, stance: 'supports', topic: 'Conflict of interest' }),
  ev('c_1', 10, { title: 'Annual conflict-of-interest declaration', type: 'document', source: 'HR compliance portal', excerpt: 'Manager declared "no related-party relationships with suppliers".', reliability: 0.5, stance: 'contradicts', topic: 'Conflict of interest' }),
  // c_2 credential stuffing
  ev('c_2', 17, { title: 'WAF logs - login endpoint', type: 'log', source: 'Cloud WAF', excerpt: '2.4M login attempts in 6 h from 18k residential IPs; 0.8% success rate.', reliability: 0.93, stance: 'supports', topic: 'Automated credential reuse' }),
  ev('c_2', 16, { title: 'Breach-corpus overlap analysis', type: 'document', source: 'Threat intel team', excerpt: '87% of compromised accounts appear in the 2025 "Combo-X" credential dump.', reliability: 0.8, stance: 'supports', topic: 'Automated credential reuse' }),
  ev('c_2', 15, { title: 'Auth service audit log', type: 'log', source: 'IAM', excerpt: 'No password-reset or MFA-bypass events for affected accounts.', reliability: 0.85, stance: 'supports', topic: 'Internal compromise' }),
  ev('c_2', 14, { title: 'Admin console session from unknown IP', type: 'log', source: 'Admin console', excerpt: 'One admin session from an unrecognised ASN during the attack window.', reliability: 0.7, stance: 'contradicts', topic: 'Internal compromise' }),
  ev('c_2', 13, { title: 'SOC analyst statement', type: 'testimony', source: 'SOC shift lead', excerpt: 'Admin session belonged to an on-call engineer using a travel VPN.', reliability: 0.65, stance: 'supports', topic: 'Internal compromise' }),
  ev('c_2', 11, { title: 'Gift-card ledger', type: 'transaction', source: 'Payments DB', excerpt: '1,912 balance transfers to 37 recipient accounts within 9 hours.', reliability: 0.9, stance: 'supports', topic: 'Monetisation' }),
  // c_3 HR retention
  ev('c_3', 11, { title: 'Storage migration runbook', type: 'document', source: 'IT wiki', excerpt: 'Step 14: "temporarily disable retention cron jobs".', reliability: 0.8, stance: 'supports', topic: 'Retention jobs disabled' }),
  ev('c_3', 9, { title: 'Scheduler configuration diff', type: 'log', source: 'Git history', excerpt: 'retention-purge job set to enabled=false on 2024-03-12; no later change.', reliability: 0.9, stance: 'supports', topic: 'Retention jobs disabled' }),
  ev('c_3', 7, { title: 'Interview: storage admin', type: 'testimony', source: 'Interview transcript #1', excerpt: 'Admin believes jobs were re-enabled "the following week".', reliability: 0.45, stance: 'contradicts', topic: 'Retention jobs disabled' }),
  ev('c_3', 5, { title: 'Shared-drive file inventory', type: 'media', source: 'DLP scan', excerpt: '3,214 HR files older than retention limit; 92% created before 2021.', reliability: 0.85, stance: 'neutral', topic: 'Scope of exposure' }),
  // c_4 expenses
  ev('c_4', 5, { title: 'Duplicate receipt pairs', type: 'transaction', source: 'Expense anomaly detector', excerpt: '14 receipt pairs with identical amount, merchant and timestamp across Q1/Q2 reports.', reliability: 0.75, stance: 'supports', topic: 'Duplicate submissions' }),
  ev('c_4', 4, { title: 'Manager approval comments', type: 'document', source: 'Expense system', excerpt: 'Approver notes "client dinner - confirmed" for 6 of the flagged receipts.', reliability: 0.5, stance: 'contradicts', topic: 'Duplicate submissions' }),
  // c_5 phishing (closed)
  ev('c_5', 38, { title: 'Email headers of 23 phishing messages', type: 'log', source: 'Mail gateway', excerpt: 'All messages relayed via the same VPS; SPF pass for finance-acme-pay.com.', reliability: 0.9, stance: 'supports', topic: 'Single actor' }),
  ev('c_5', 36, { title: 'Domain WHOIS record', type: 'document', source: 'Registrar lookup', excerpt: 'finance-acme-pay.com registered 26 days before first message.', reliability: 0.85, stance: 'supports', topic: 'Lookalike domain' }),
  ev('c_5', 33, { title: 'Threat-intel attribution note', type: 'document', source: 'External CTI vendor', excerpt: 'Infrastructure overlaps with a known BEC group active since 2023.', reliability: 0.7, stance: 'supports', topic: 'Single actor' }),
];

export const seedNotifications: NotificationDto[] = [
  {
    id: 'n_1',
    kind: 'warning',
    title: 'Contested claim detected',
    message: 'The verifier agent contested "Undisclosed payments" in Procurement kickbacks.',
    createdAt: daysAgo(2),
    read: false,
    link: '/cases/c_1',
  },
  {
    id: 'n_2',
    kind: 'info',
    title: 'New case assigned',
    message: 'Insider trading allegation - Q3 earnings was assigned to you.',
    createdAt: daysAgo(1),
    read: false,
    link: '/cases/c_6',
  },
  {
    id: 'n_3',
    kind: 'success',
    title: 'Case closed',
    message: 'Phishing campaign targeting finance staff was closed with a supported conclusion.',
    createdAt: daysAgo(15),
    read: true,
    link: '/cases/c_5',
  },
];

/** Past runs to give the dashboard some history: [caseId, days ago, verification depth]. */
export const seedRunPlan: Array<[string, number, 1 | 2 | 3]> = [
  ['c_5', 30, 2],
  ['c_5', 16, 3],
  ['c_1', 14, 1],
  ['c_2', 9, 2],
  ['c_3', 6, 1],
  ['c_1', 3, 2],
  ['c_2', 1, 3],
];
