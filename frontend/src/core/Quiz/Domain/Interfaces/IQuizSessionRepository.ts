import type { QuizSession } from '../QuizSession';

export interface IQuizSessionRepository {
    load(): QuizSession | null
    save(session: QuizSession): void
    clear(): void
}
