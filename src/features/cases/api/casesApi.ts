import type { HttpClient } from '@/core/http';
import type { CaseDto, CaseStatus, CreateCaseRequest, UpdateCaseRequest } from '@/shared/api/contracts';

export interface CaseFilters {
  status?: CaseStatus;
  search?: string;
}

export interface CasesApi {
  list(filters: CaseFilters): Promise<CaseDto[]>;
  get(id: string): Promise<CaseDto>;
  create(req: CreateCaseRequest): Promise<CaseDto>;
  update(id: string, req: UpdateCaseRequest): Promise<CaseDto>;
  remove(id: string): Promise<void>;
}

export const createCasesApi = (http: HttpClient): CasesApi => ({
  list: (filters) => http.get('/cases', { status: filters.status, search: filters.search || undefined }),
  get: (id) => http.get(`/cases/${id}`),
  create: (req) => http.post('/cases', req),
  update: (id, req) => http.patch(`/cases/${id}`, req),
  remove: (id) => http.delete(`/cases/${id}`),
});
