import type { AgentRole } from '@/shared/api/contracts';

export interface AgentDescriptor {
  role: AgentRole;
  name: string;
  responsibility: string;
}

/** Static description of the multi-agent pipeline, in execution order. */
export const AGENTS: AgentDescriptor[] = [
  { role: 'planner', name: 'Planner', responsibility: 'Decomposes the hypothesis into verifiable sub-questions.' },
  { role: 'collector', name: 'Evidence Collector', responsibility: 'Retrieves and filters evidence for each sub-question.' },
  { role: 'analyst', name: 'Analyst', responsibility: 'Drafts claims and links them to supporting / contradicting evidence.' },
  { role: 'verifier', name: 'Verifier', responsibility: 'Cross-examines claims, scores confidence, flags weak support.' },
  { role: 'reporter', name: 'Reporter', responsibility: 'Writes an evidence-grounded conclusion with citations.' },
];

export const agentName = (role: AgentRole): string => AGENTS.find((a) => a.role === role)?.name ?? role;
