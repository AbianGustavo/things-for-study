import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { Question } from '../core/Question/Domain/Question';
import { GetQuestions } from '../core/Question/Application/GetQuestions';
import { QuestionRepositoryStatic } from '../core/Question/Infrastructure/QuestionRepositoryStatic';

const getQuestions = new GetQuestions(new QuestionRepositoryStatic());

export const useQuestionStore = defineStore('questions', () => {
  const questions = shallowRef<Question[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  let pending: Promise<void> | null = null;

  const total = computed(() => questions.value.length);
  const byId = computed(() => new Map(questions.value.map((q) => [q.id, q])));

  function load(): Promise<void> {
    if (questions.value.length) return Promise.resolve();
    if (pending) return pending;
    loading.value = true;
    error.value = null;
    pending = getQuestions
      .execute()
      .then((result) => {
        questions.value = result;
      })
      .catch((err) => {
        console.error('Error cargando preguntas', err);
        error.value = 'No se pudieron cargar las preguntas';
        pending = null;
      })
      .finally(() => {
        loading.value = false;
      });
    return pending;
  }

  return { questions, loading, error, total, byId, load };
});
