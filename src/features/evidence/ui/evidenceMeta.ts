import type { EvidenceStance, EvidenceType } from '@/shared/api/contracts';
import type { BadgeTone } from '@/shared/ui';

export const EVIDENCE_TYPES: EvidenceType[] = ['document', 'log', 'testimony', 'transaction', 'media'];
export const STANCES: EvidenceStance[] = ['supports', 'contradicts', 'neutral'];

export const stanceTone: Record<EvidenceStance, BadgeTone> = { supports: 'success', contradicts: 'danger', neutral: 'neutral' };
export const stanceIcon: Record<EvidenceStance, string> = { supports: '▲', contradicts: '▼', neutral: '●' };
