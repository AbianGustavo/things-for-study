import type { IProgressRepository } from '../Domain/Interfaces/IProgressRepository';
import { emptyProgress, type Progress } from '../Domain/Progress';
import { readJson, writeJson } from '../../Shared/Infrastructure/SafeStorage';

const KEY = 'tfs.progress.v1';

export class ProgressRepositoryLocalStorage implements IProgressRepository {
  load(): Progress {
    const stored = readJson<Progress>(KEY);
    if (!stored || stored.version !== 1 || typeof stored.questions !== 'object') return emptyProgress();
    return { ...emptyProgress(), ...stored, sessions: Array.isArray(stored.sessions) ? stored.sessions : [] };
  }

  save(progress: Progress): void {
    writeJson(KEY, progress);
  }
}
