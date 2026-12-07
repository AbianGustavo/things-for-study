import type { Question } from '../../Question/Domain/Question';
import { statusOf, type Progress } from '../../Progress/Domain/Progress';
import type { QuizConfig, QuizMode } from '../Domain/QuizConfig';
import { shuffle } from '../../Shared/Domain/Format';

export function getPool(questions: Question[], progress: Progress, mode: QuizMode): Question[] {
  switch (mode) {
    case 'falladas':
      return questions.filter((q) => statusOf(progress.questions[q.id]) === 'wrong');
    case 'pendientes':
      return questions.filter((q) => statusOf(progress.questions[q.id]) === 'pending');
    case 'marcadas':
      return questions.filter((q) => progress.questions[q.id]?.flagged);
    default:
      return questions;
  }
}

export class BuildQuiz {
  execute(questions: Question[], progress: Progress, config: QuizConfig): Question[] {
    if (config.mode === 'secuencial') {
      const from = Math.min(config.from, config.to);
      const to = Math.max(config.from, config.to);
      return questions.filter((q) => q.id >= from && q.id <= to);
    }
    const pool = getPool(questions, progress, config.mode);
    return shuffle(pool).slice(0, Math.max(1, config.count));
  }
}
