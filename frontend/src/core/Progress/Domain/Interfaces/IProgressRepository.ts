import type { Progress } from '../Progress';

export interface IProgressRepository {
    load(): Progress
    save(progress: Progress): void
}
