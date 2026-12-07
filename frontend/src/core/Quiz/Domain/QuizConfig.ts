export type QuizMode = 'secuencial' | 'aleatorio' | 'falladas' | 'pendientes' | 'marcadas' | 'personalizado'
export type FeedbackMode = 'inmediato' | 'final'

export interface QuizConfig {
    mode: QuizMode
    from: number
    to: number
    count: number
    timerSeconds: number
    feedback: FeedbackMode
}

export const MODE_LABELS: Record<QuizMode, string> = {
    secuencial: 'Por orden',
    aleatorio: 'Aleatorio',
    falladas: 'Repaso de fallos',
    pendientes: 'Sin ver',
    marcadas: 'Marcadas',
    personalizado: 'Selección',
};

export const TIMER_OPTIONS = [0, 30, 60, 90] as const;

export const defaultConfig = (): QuizConfig => ({
    mode: 'aleatorio',
    from: 1,
    to: 25,
    count: 20,
    timerSeconds: 0,
    feedback: 'inmediato',
});
