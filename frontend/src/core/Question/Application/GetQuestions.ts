import type { IQuestionRepository } from '../Domain/Interfaces/IQuestionRepository';
import type { Question } from '../Domain/Question';

export class GetQuestions {
  private questionRepository: IQuestionRepository;

  constructor(questionRepository: IQuestionRepository) {
    this.questionRepository = questionRepository;
  }

  async execute(): Promise<Question[]> {
    return await this.questionRepository.getQuestions();
  }
}
