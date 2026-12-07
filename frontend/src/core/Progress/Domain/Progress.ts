import type { QuizMode } from '../../Quiz/Domain/QuizConfig';

export type AnswerResult = 'correct' | 'wrong'
export type QuestionStatus = 'pending' | AnswerResult

export interface QuestionProgress {
    attempts: number
    correct: number
    lastResult: AnswerResult | null
    lastAnsweredAt: string | null
    flagged: boolean
}

export interface SessionRecord {
    id: string
    finishedAt: string
    mode: QuizMode
    total: number
    correct: number
    wrong: number
    unanswered: number
    durationSec: number
}

export interface Progress {
    version: 1
    questions: Record<number, QuestionProgress>
    sessions: SessionRecord[]
}

export const MAX_SESSIONS = 50;

export const emptyProgress = (): Progress => ({ version: 1, questions: {}, sessions: [] });

export const emptyQuestionProgress = (): QuestionProgress => ({
    attempts: 0,
    correct: 0,
    lastResult: null,
    lastAnsweredAt: null,
    flagged: false,
});

export const statusOf = (progress?: QuestionProgress): QuestionStatus =>
    progress?.lastResult ?? 'pending';
