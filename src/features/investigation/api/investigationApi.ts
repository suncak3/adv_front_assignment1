import type { HttpClient } from '@/core/http';
import type { InvestigationRunDto, StartRunRequest } from '@/shared/api/contracts';

export interface InvestigationApi {
  listRuns(caseId?: string): Promise<InvestigationRunDto[]>;
  getRun(id: string): Promise<InvestigationRunDto>;
  startRun(caseId: string, req: StartRunRequest): Promise<InvestigationRunDto>;
}

export const createInvestigationApi = (http: HttpClient): InvestigationApi => ({
  listRuns: (caseId) => http.get('/runs', { caseId }),
  getRun: (id) => http.get(`/runs/${id}`),
  startRun: (caseId, req) => http.post(`/cases/${caseId}/runs`, req),
});
