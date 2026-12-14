import type { AgentStepDto, StepStatus } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { Spinner } from '@/shared/ui';
import { AGENTS } from '../model/agents';
import { CitationChip } from './CitationChip';

const statusIcon: Record<StepStatus, string> = { pending: '○', running: '', completed: '✓', failed: '✕' };

function duration(step: AgentStepDto): string | null {
  if (!step.startedAt || !step.finishedAt) return null;
  return `${((new Date(step.finishedAt).getTime() - new Date(step.startedAt).getTime()) / 1000).toFixed(1)} s`;
}

interface Props {
  steps: AgentStepDto[];
  onCitationClick?: (evidenceId: string) => void;
}

export function AgentPipeline({ steps, onCitationClick }: Props) {
  return (
    <ol className="pipeline">
      {AGENTS.map((agent) => {
        const step = steps.find((s) => s.agent === agent.role);
        const status: StepStatus = step?.status ?? 'pending';
        return (
          <li key={agent.role} className={cx('pipeline__step', `pipeline__step--${status}`)}>
            <span className="pipeline__icon" aria-label={status}>
              {status === 'running' ? <Spinner size={14} /> : statusIcon[status]}
            </span>
            <div className="pipeline__content">
              <div className="pipeline__head">
                <strong>{agent.name}</strong>
                <span className="muted small">{step && duration(step)}</span>
              </div>
              <p className="muted small">{agent.responsibility}</p>
              {step?.output && <p className="pipeline__output">{step.output}</p>}
              {step && step.citations.length > 0 && (
                <div className="citations">
                  {step.citations.slice(0, 12).map((id) => (
                    <CitationChip key={id} id={id} onClick={onCitationClick} />
                  ))}
                  {step.citations.length > 12 && <span className="muted small">+{step.citations.length - 12}</span>}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
