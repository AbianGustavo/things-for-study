import type { Question } from '../Question';

export interface IQuestionRepository {
    getQuestions(): Promise<Question[]>
}
