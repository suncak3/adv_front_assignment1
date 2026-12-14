import type { ClaimDto, ClaimVerdict } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { Badge, ConfidenceMeter, type BadgeTone } from '@/shared/ui';
import { CitationChip } from './CitationChip';

const verdictTone: Record<ClaimVerdict, BadgeTone> = { supported: 'success', contested: 'warning', insufficient: 'neutral' };

interface Props {
  claims: ClaimDto[];
  onCitationClick?: (evidenceId: string) => void;
}

export function ClaimsTable({ claims, onCitationClick }: Props) {
  return (
    <div className="table-wrap">
      <table className="table claims-table">
        <thead>
          <tr>
            <th>Claim</th>
            <th>Verdict</th>
            <th>Confidence</th>
            <th>For</th>
            <th>Against</th>
          </tr>
        </thead>
        <tbody>
          {claims.map((c) => (
            <tr key={c.id}>
              <td>
                <div className="claim-topic">{c.topic}</div>
                <div className="claim-statement">{c.statement.replace(`${c.topic}: `, '')}</div>
              </td>
              <td>
                <Badge tone={verdictTone[c.verdict]}>
                  {humanize(c.verdict)}
                </Badge>
              </td>
              <td style={{ minWidth: 140 }}>
                <ConfidenceMeter value={c.confidence} />
              </td>
              <td>
                <div className="citations">
                  {c.supporting.map((r) => (
                    <CitationChip key={r.id} id={r.id} title={r.title} onClick={onCitationClick} />
                  ))}
                </div>
              </td>
              <td>
                <div className="citations">
                  {c.contradicting.length === 0 && <span className="muted">—</span>}
                  {c.contradicting.map((r) => (
                    <CitationChip key={r.id} id={r.id} title={r.title} onClick={onCitationClick} />
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
