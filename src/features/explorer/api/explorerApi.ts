import { createToken } from '@/core/di';
import type { HttpClient } from '@/core/http';
import type { EvidenceArchiveDto } from '@/shared/api/contracts';

export interface ExplorerApi {
  /** Loads the organisation-wide evidence archive (`size` items across all cases). */
  getArchive(size: number): Promise<EvidenceArchiveDto>;
}

export const createExplorerApi = (http: HttpClient): ExplorerApi => ({
  getArchive: (size) => http.get('/evidence/archive', { size }),
});

/** Screen-local, read-only data: injected through DI and kept in component state (like analytics). */
export const ExplorerApiToken = createToken<ExplorerApi>('ExplorerApi');
