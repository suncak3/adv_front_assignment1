import type { RunStatus } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { Badge, type BadgeTone } from '@/shared/ui';

const tone: Record<RunStatus, BadgeTone> = { queued: 'neutral', running: 'accent', completed: 'success', failed: 'danger' };

export function RunStatusBadge({ status }: { status: RunStatus }) {
  return <Badge tone={tone[status]}>{humanize(status)}</Badge>;
}
