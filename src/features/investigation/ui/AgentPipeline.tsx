import { Check, X } from 'lucide-react';
import type { AgentStepDto, StepStatus } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { Spinner } from '@/shared/ui';
import { AGENTS } from '../model/agents';
import { CitationChip } from './CitationChip';

function duration(step: AgentStepDto): string | null {
  if (step.status === 'running') return 'working…';
  if (!step.startedAt || !step.finishedAt) return null;
  return `${((new Date(step.finishedAt).getTime() - new Date(step.startedAt).getTime()) / 1000).toFixed(1)} s`;
}

function Marker({ status, index }: { status: StepStatus; index: number }) {
  if (status === 'running') return <Spinner size={14} />;
  if (status === 'completed') return <Check size={15} strokeWidth={2.25} />;
  if (status === 'failed') return <X size={15} strokeWidth={2.25} />;
  return <>{String(index + 1).padStart(2, '0')}</>;
}

interface Props {
  steps: AgentStepDto[];
  onCitationClick?: (evidenceId: string) => void;
}

export function AgentPipeline({ steps, onCitationClick }: Props) {
  return (
    <ol className="pipeline">
      {AGENTS.map((agent, index) => {
        const step = steps.find((s) => s.agent === agent.role);
        const status: StepStatus = step?.status ?? 'pending';
        return (
          <li key={agent.role} className={cx('pipeline__step', `pipeline__step--${status}`)}>
            <span className="pipeline__marker" aria-label={status}>
              <Marker status={status} index={index} />
            </span>
            <div className="pipeline__content">
              <div className="pipeline__head">
                <strong>{agent.name}</strong>
                <span className="pipeline__duration">{step && duration(step)}</span>
              </div>
              <p className="pipeline__role">{agent.responsibility}</p>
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
