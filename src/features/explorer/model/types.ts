import type { CaseStatus, EvidenceDto, EvidenceStance, EvidenceType } from '@/shared/api/contracts';

/** An evidence item joined with the case it belongs to - one row of the explorer grid. */
export interface ExplorerRow extends EvidenceDto {
  caseTitle: string;
  caseStatus: CaseStatus | null;
  /** collectedAt as epoch ms, parsed once instead of on every comparison */
  collectedAtMs: number;
  /** lower-cased haystack of all searchable fields, built once per dataset */
  searchText: string;
}

export interface ExplorerFilters {
  search: string;
  type: EvidenceType | 'all';
  stance: EvidenceStance | 'all';
  /** minimum reliability in [0, 1] */
  minReliability: number;
  flaggedOnly: boolean;
}

export type SortKey = 'title' | 'caseTitle' | 'type' | 'stance' | 'reliability' | 'collectedAt';
export interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

export interface ExplorerSummary {
  total: number;
  supports: number;
  contradicts: number;
  neutral: number;
  avgReliability: number | null;
  cases: number;
}

export const DEFAULT_FILTERS: ExplorerFilters = {
  search: '',
  type: 'all',
  stance: 'all',
  minReliability: 0,
  flaggedOnly: false,
};

export const DATASET_SIZES = [2000, 5000, 10000] as const;
export const DEFAULT_DATASET_SIZE = 5000;
