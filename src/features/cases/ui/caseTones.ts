import type { CasePriority, CaseStatus } from '@/shared/api/contracts';
import type { BadgeTone } from '@/shared/ui';

export const statusTone: Record<CaseStatus, BadgeTone> = { open: 'info', in_progress: 'accent', closed: 'neutral' };
export const priorityTone: Record<CasePriority, BadgeTone> = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
};
