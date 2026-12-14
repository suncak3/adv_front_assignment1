import type { CaseDto, EvidenceDto, NotificationDto, UserDto } from '@/shared/api/contracts';
import { storage, STORAGE_KEYS } from '@/core/storage/storage';
import { buildRunScript, MODEL_NAME, type StoredRun } from './agentEngine';
import { seedCases, seedEvidence, seedNotifications, seedRunPlan, seedUsers } from './seed';

type StoredCase = Omit<CaseDto, 'evidenceCount' | 'lastConfidence'>;

export interface MockDb {
  users: UserDto[];
  sessions: Record<string, string>; // token -> userId
  cases: StoredCase[];
  evidence: EvidenceDto[];
  runs: StoredRun[];
  notifications: NotificationDto[];
}

function createSeedDb(): MockDb {
  const runs: StoredRun[] = seedRunPlan.map(([caseId, days, depth], i) => {
    const startedAtMs = Date.now() - days * 86_400_000;
    const caseDto = seedCases.find((c) => c.id === caseId)!;
    // a historical run only sees evidence that existed at that moment
    const evidence = seedEvidence.filter((e) => e.caseId === caseId && new Date(e.collectedAt).getTime() <= startedAtMs);
    return {
      id: `r_seed_${i + 1}`,
      caseId,
      caseTitle: caseDto.title,
      model: MODEL_NAME,
      startedAtMs,
      script: buildRunScript({ ...caseDto, evidenceCount: evidence.length, lastConfidence: null }, evidence, depth),
    };
  });
  return {
    users: structuredClone(seedUsers),
    sessions: {},
    cases: structuredClone(seedCases),
    evidence: structuredClone(seedEvidence),
    runs,
    notifications: structuredClone(seedNotifications),
  };
}

/** In-memory database persisted to localStorage so that demo data survives page reloads. */
export class MockDatabase {
  private data: MockDb;

  constructor(private readonly persist = true) {
    this.data = (persist && storage.get<MockDb | null>(STORAGE_KEYS.mockDb, null)) || createSeedDb();
  }

  get state(): MockDb {
    return this.data;
  }

  /** Applies a mutation and persists the result. */
  write<T>(mutate: (db: MockDb) => T): T {
    const result = mutate(this.data);
    if (this.persist) storage.set(STORAGE_KEYS.mockDb, this.data);
    return result;
  }

  /** Restores the seed data but keeps active sessions, so the user stays signed in. */
  reset(): void {
    const sessions = this.data.sessions;
    this.data = createSeedDb();
    this.data.sessions = sessions;
    if (this.persist) storage.set(STORAGE_KEYS.mockDb, this.data);
  }
}
