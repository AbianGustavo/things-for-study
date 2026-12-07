import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import {
  emptyProgress,
  emptyQuestionProgress,
  MAX_SESSIONS,
  statusOf,
  type Progress,
  type QuestionProgress,
  type QuestionStatus,
  type SessionRecord,
} from '../core/Progress/Domain/Progress';
import { ProgressRepositoryLocalStorage } from '../core/Progress/Infrastructure/ProgressRepositoryLocalStorage';

const repository = new ProgressRepositoryLocalStorage();

export const useProgressStore = defineStore('progress', () => {
  const progress = ref<Progress>(repository.load());
  watch(progress, (value) => repository.save(value), { deep: true });

  const entries = computed(() => Object.values(progress.value.questions));
  const seenCount = computed(() => entries.value.filter((e) => e.lastResult !== null).length);
  const correctCount = computed(() => entries.value.filter((e) => e.lastResult === 'correct').length);
  const wrongCount = computed(() => entries.value.filter((e) => e.lastResult === 'wrong').length);
  const flaggedCount = computed(() => entries.value.filter((e) => e.flagged).length);
  const accuracy = computed(() => {
    const attempts = entries.value.reduce((sum, e) => sum + e.attempts, 0);
    const hits = entries.value.reduce((sum, e) => sum + e.correct, 0);
    return attempts ? Math.round((hits / attempts) * 100) : 0;
  });
  const sessions = computed(() => progress.value.sessions);

  const get = (id: number): QuestionProgress | undefined => progress.value.questions[id];
  const statusFor = (id: number): QuestionStatus => statusOf(get(id));
  const isFlagged = (id: number): boolean => !!get(id)?.flagged;

  function ensure(id: number): QuestionProgress {
    return (progress.value.questions[id] ??= emptyQuestionProgress());
  }

  function recordAnswer(id: number, isCorrect: boolean) {
    const entry = ensure(id);
    entry.attempts++;
    if (isCorrect) entry.correct++;
    entry.lastResult = isCorrect ? 'correct' : 'wrong';
    entry.lastAnsweredAt = new Date().toISOString();
  }

  function toggleFlag(id: number) {
    const entry = ensure(id);
    entry.flagged = !entry.flagged;
  }

  function addSession(record: SessionRecord) {
    progress.value.sessions.unshift(record);
    progress.value.sessions.splice(MAX_SESSIONS);
  }

  function reset() {
    progress.value = emptyProgress();
  }

  return {
    progress,
    seenCount,
    correctCount,
    wrongCount,
    flaggedCount,
    accuracy,
    sessions,
    get,
    statusFor,
    isFlagged,
    recordAnswer,
    toggleFlag,
    addSession,
    reset,
  };
});
