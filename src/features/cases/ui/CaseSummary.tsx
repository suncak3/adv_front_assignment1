import type { CaseDto, CaseStatus } from '@/shared/api/contracts';
import { formatDate, formatPercent, humanize } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';
import { priorityTone, statusTone } from './caseTones';

interface Props {
  caseDto: CaseDto;
  onStatusChange: (status: CaseStatus) => void;
  updating: boolean;
}

export function CaseSummary({ caseDto, onStatusChange, updating }: Props) {
  return (
    <div className="case-summary">
      <div className="case-summary__badges">
        <Badge tone={statusTone[caseDto.status]}>{humanize(caseDto.status)}</Badge>
        <Badge tone={priorityTone[caseDto.priority]}>{humanize(caseDto.priority)} priority</Badge>
        <Badge>{humanize(caseDto.category)}</Badge>
      </div>
      <p>{caseDto.description}</p>
      <div className="hypothesis">
        <span className="hypothesis__label">Hypothesis under investigation</span>
        <p>{caseDto.hypothesis}</p>
      </div>
      <dl className="meta-grid">
        <div>
          <dt>Lead investigator</dt>
          <dd>{caseDto.leadInvestigator}</dd>
        </div>
        <div>
          <dt>Opened</dt>
          <dd>{formatDate(caseDto.createdAt)}</dd>
        </div>
        <div>
          <dt>Evidence items</dt>
          <dd>{caseDto.evidenceCount}</dd>
        </div>
        <div>
          <dt>Last confidence</dt>
          <dd>{formatPercent(caseDto.lastConfidence)}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <select
              aria-label="Change case status"
              value={caseDto.status}
              disabled={updating}
              onChange={(e) => onStatusChange(e.target.value as CaseStatus)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="closed">Closed</option>
            </select>
          </dd>
        </div>
      </dl>
    </div>
  );
}
