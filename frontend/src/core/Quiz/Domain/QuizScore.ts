import type { Question } from '../../Question/Domain/Question';
import type { QuizAnswer } from './QuizSession';

export interface QuizScore {
    total: number
    correct: number
    wrong: number
    unanswered: number
    percent: number
    grade: number
    penalizedGrade: number
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeScore(questions: Question[], answers: QuizAnswer[]): QuizScore {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    questions.forEach((question, i) => {
        const selected = answers[i]?.selected ?? null;
        if (selected === null) unanswered++;
        else if (selected === question.correctIndex) correct++;
        else wrong++;
    });

    const total = questions.length;
    if (!total) return { total, correct, wrong, unanswered, percent: 0, grade: 0, penalizedGrade: 0 };

    return {
        total,
        correct,
        wrong,
        unanswered,
        percent: Math.round((correct / total) * 100),
        grade: round1((correct / total) * 10),
        penalizedGrade: Math.max(0, round1(((correct - wrong / 3) / total) * 10)),
    };
}
