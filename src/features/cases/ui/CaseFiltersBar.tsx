import type { CaseStatus } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';

const STATUSES: CaseStatus[] = ['open', 'in_progress', 'closed'];

interface Props {
  search: string;
  status: CaseStatus | undefined;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: CaseStatus | undefined) => void;
}

export function CaseFiltersBar({ search, status, onSearchChange, onStatusChange }: Props) {
  return (
    <div className="toolbar">
      <input
        type="search"
        className="toolbar__search"
        placeholder="Search cases…"
        aria-label="Search cases"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <div className="segmented" role="group" aria-label="Filter by status">
        <button type="button" aria-pressed={!status} onClick={() => onStatusChange(undefined)}>
          All
        </button>
        {STATUSES.map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => onStatusChange(s)}>
            {humanize(s)}
          </button>
        ))}
      </div>
    </div>
  );
}
