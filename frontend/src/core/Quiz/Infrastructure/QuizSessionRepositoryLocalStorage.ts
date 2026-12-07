import type { IQuizSessionRepository } from '../Domain/Interfaces/IQuizSessionRepository';
import type { QuizSession } from '../Domain/QuizSession';
import { readJson, removeKey, writeJson } from '../../Shared/Infrastructure/SafeStorage';

const KEY = 'tfs.quiz.v1';

export class QuizSessionRepositoryLocalStorage implements IQuizSessionRepository {
  load(): QuizSession | null {
    const stored = readJson<QuizSession>(KEY);
    if (!stored || !Array.isArray(stored.questionIds) || !Array.isArray(stored.answers)) return null;
    if (stored.questionIds.length !== stored.answers.length || !stored.questionIds.length) return null;
    return stored;
  }

  save(session: QuizSession): void {
    writeJson(KEY, session);
  }

  clear(): void {
    removeKey(KEY);
  }
}
