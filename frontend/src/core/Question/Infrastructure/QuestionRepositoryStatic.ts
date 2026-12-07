import type { IQuestionRepository } from '../Domain/Interfaces/IQuestionRepository';
import type { Question } from '../Domain/Question';

interface RawQuestion {
  numb: number
  question: string
  answer: string
  options: string[]
}

const LETTER_PREFIX = /^[A-D]\)\s*/;

export class QuestionRepositoryStatic implements IQuestionRepository {
  async getQuestions(): Promise<Question[]> {
    const { default: raw } = await import('./questions.json');
    return (raw as RawQuestion[]).map(toQuestion);
  }
}

function toQuestion(raw: RawQuestion): Question {
  return {
    id: raw.numb,
    text: raw.question.trim(),
    options: raw.options.map((option) => option.replace(LETTER_PREFIX, '').trim()),
    correctIndex: raw.options.indexOf(raw.answer),
  };
}
