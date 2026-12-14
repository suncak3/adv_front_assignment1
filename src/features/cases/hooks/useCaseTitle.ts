import { useAppSelector } from '@/app/hooks';
import { selectCaseById } from '../model/casesSlice';

/** Lightweight hook for other compositions (page titles, breadcrumbs). */
export function useCaseTitle(caseId: string): string | undefined {
  return useAppSelector((s) => selectCaseById(s, caseId))?.title;
}
