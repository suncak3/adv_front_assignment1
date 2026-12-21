/**
 * REST API contracts (DTOs) shared between the client-side data-access layer
 * and the mock backend. This file is the single source of truth for the wire format:
 * features map these DTOs to their own view models where needed.
 */

export type ID = string;
export type ISODate = string;

/* ---------- Auth / users ---------- */

export type UserRole = 'investigator' | 'analyst' | 'supervisor';

export interface UserDto {
  id: ID;
  email: string;
  fullName: string;
  role: UserRole;
  organization: string;
  title: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserDto;
}

export type UpdateProfileRequest = Partial<Pick<UserDto, 'fullName' | 'organization' | 'title'>>;

/* ---------- Cases ---------- */

export type CaseStatus = 'open' | 'in_progress' | 'closed';
export type CasePriority = 'low' | 'medium' | 'high' | 'critical';
export type CaseCategory = 'financial_fraud' | 'cyber_incident' | 'compliance' | 'misconduct';

export interface CaseDto {
  id: ID;
  title: string;
  description: string;
  /** The working hypothesis the agents try to confirm or refute. */
  hypothesis: string;
  status: CaseStatus;
  priority: CasePriority;
  category: CaseCategory;
  leadInvestigator: string;
  createdAt: ISODate;
  updatedAt: ISODate;
  evidenceCount: number;
  lastConfidence: number | null;
}

export type CreateCaseRequest = Pick<CaseDto, 'title' | 'description' | 'hypothesis' | 'priority' | 'category'>;
export type UpdateCaseRequest = Partial<Pick<CaseDto, 'title' | 'description' | 'hypothesis' | 'status' | 'priority'>>;

/* ---------- Evidence ---------- */

export type EvidenceType = 'document' | 'log' | 'testimony' | 'transaction' | 'media';
/** Relation of an evidence item to the case hypothesis, as annotated by the investigator. */
export type EvidenceStance = 'supports' | 'contradicts' | 'neutral';

export interface EvidenceDto {
  id: ID;
  caseId: ID;
  title: string;
  type: EvidenceType;
  source: string;
  excerpt: string;
  /** Source reliability in [0, 1]. */
  reliability: number;
  stance: EvidenceStance;
  /** Topic the evidence speaks to; agents group claims by topic. */
  topic: string;
  collectedAt: ISODate;
}

export type CreateEvidenceRequest = Omit<EvidenceDto, 'id' | 'caseId' | 'collectedAt'>;

/** Minimal case reference shipped with the organisation-wide evidence archive. */
export interface ArchiveCaseDto {
  id: ID;
  title: string;
  status: CaseStatus;
  category: CaseCategory;
  priority: CasePriority;
}

/**
 * Organisation-wide evidence archive (all cases, active and historical).
 * Items reference cases by id only, as a normalised REST payload would; the client joins them.
 */
export interface EvidenceArchiveDto {
  items: EvidenceDto[];
  cases: ArchiveCaseDto[];
}

/* ---------- Multi-agent investigation ---------- */

export type AgentRole = 'planner' | 'collector' | 'analyst' | 'verifier' | 'reporter';
export type StepStatus = 'pending' | 'running' | 'completed' | 'failed';
export type RunStatus = 'queued' | 'running' | 'completed' | 'failed';
export type ClaimVerdict = 'supported' | 'contested' | 'insufficient';

export interface EvidenceRefDto {
  id: ID;
  title: string;
  reliability: number;
}

export interface AgentStepDto {
  agent: AgentRole;
  status: StepStatus;
  startedAt: ISODate | null;
  finishedAt: ISODate | null;
  /** Natural-language output of the agent (an LLM completion in production). */
  output: string | null;
  /** Evidence the agent cited in its output. */
  citations: ID[];
}

export interface ClaimDto {
  id: ID;
  topic: string;
  statement: string;
  confidence: number;
  verdict: ClaimVerdict;
  supporting: EvidenceRefDto[];
  contradicting: EvidenceRefDto[];
}

export interface InvestigationRunDto {
  id: ID;
  caseId: ID;
  caseTitle: string;
  status: RunStatus;
  model: string;
  createdAt: ISODate;
  finishedAt: ISODate | null;
  steps: AgentStepDto[];
  claims: ClaimDto[];
  overallConfidence: number | null;
  report: string | null;
}

export interface StartRunRequest {
  /** How deep the verifier cross-checks claims (number of debate rounds in production). */
  verificationDepth: 1 | 2 | 3;
}

/* ---------- Notifications ---------- */

export type NotificationKind = 'info' | 'success' | 'warning' | 'error';

export interface NotificationDto {
  id: ID;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: ISODate;
  read: boolean;
  link?: string;
}

/* ---------- Analytics ---------- */

export interface AnalyticsSummaryDto {
  totals: { cases: number; openCases: number; evidence: number; runs: number; avgConfidence: number | null };
  casesByStatus: { status: CaseStatus; count: number }[];
  evidenceByType: { type: EvidenceType; count: number }[];
  confidenceTrend: { date: ISODate; confidence: number; caseTitle: string }[];
  agentDurations: { agent: AgentRole; avgSeconds: number }[];
  verdicts: { verdict: ClaimVerdict; count: number }[];
}
