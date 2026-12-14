import type { HttpClient } from '@/core/http';
import type { CreateEvidenceRequest, EvidenceDto } from '@/shared/api/contracts';

export interface EvidenceApi {
  listByCase(caseId: string): Promise<EvidenceDto[]>;
  create(caseId: string, req: CreateEvidenceRequest): Promise<EvidenceDto>;
  remove(id: string): Promise<void>;
}

export const createEvidenceApi = (http: HttpClient): EvidenceApi => ({
  listByCase: (caseId) => http.get(`/cases/${caseId}/evidence`),
  create: (caseId, req) => http.post(`/cases/${caseId}/evidence`, req),
  remove: (id) => http.delete(`/evidence/${id}`),
});
