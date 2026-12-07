import type { QuizConfig } from './QuizConfig';

export interface QuizAnswer {
    selected: number | null
    timedOut: boolean
    timeLeft: number | null
}

export interface QuizSession {
    id: string
    config: QuizConfig
    questionIds: number[]
    answers: QuizAnswer[]
    currentIndex: number
    startedAt: string
    finishedAt: string | null
}
