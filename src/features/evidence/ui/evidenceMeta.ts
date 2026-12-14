import type { EvidenceStance, EvidenceType } from '@/shared/api/contracts';

export const EVIDENCE_TYPES: EvidenceType[] = ['document', 'log', 'testimony', 'transaction', 'media'];
export const STANCES: EvidenceStance[] = ['supports', 'contradicts', 'neutral'];

/** Typographic marks keep stance readable without relying on colour alone. */
export const stanceMark: Record<EvidenceStance, string> = { supports: '+', contradicts: '−', neutral: '○' };
