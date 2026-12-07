import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import type { Question } from '../core/Question/Domain/Question';
import type { QuizConfig } from '../core/Quiz/Domain/QuizConfig';
import type { QuizAnswer, QuizSession } from '../core/Quiz/Domain/QuizSession';
import { computeScore } from '../core/Quiz/Domain/QuizScore';
import { QuizSessionRepositoryLocalStorage } from '../core/Quiz/Infrastructure/QuizSessionRepositoryLocalStorage';
import { createId } from '../core/Shared/Domain/Format';
import { useQuestionStore } from './useQuestionStore';
import { useProgressStore } from './useProgressStore';

const repository = new QuizSessionRepositoryLocalStorage();

export const useQuizStore = defineStore('quiz', () => {
  const questionStore = useQuestionStore();
  const progressStore = useProgressStore();

  const session = ref<QuizSession | null>(repository.load());
  watch(session, (value) => (value ? repository.save(value) : repository.clear()), { deep: true });

  const questions = computed<Question[]>(() =>
    (session.value?.questionIds ?? [])
      .map((id) => questionStore.byId.get(id))
      .filter((q): q is Question => !!q),
  );
  const isRunning = computed(() => !!session.value && !session.value.finishedAt);
  const isFinished = computed(() => !!session.value?.finishedAt);
  const isExam = computed(() => session.value?.config.feedback === 'final');
  const index = computed(() => session.value?.currentIndex ?? 0);
  const current = computed<Question | undefined>(() => questions.value[index.value]);
  const currentAnswer = computed<QuizAnswer | undefined>(() => session.value?.answers[index.value]);
  const answeredCount = computed(() => session.value?.answers.filter((a) => a.selected !== null).length ?? 0);
  const score = computed(() => computeScore(questions.value, session.value?.answers ?? []));
  const durationSec = computed(() => {
    if (!session.value) return 0;
    const end = session.value.finishedAt ? new Date(session.value.finishedAt).getTime() : Date.now();
    return (end - new Date(session.value.startedAt).getTime()) / 1000;
  });

  function isLocked(i: number): boolean {
    const answer = session.value?.answers[i];
    if (!answer || isFinished.value) return true;
    if (answer.timedOut) return true;
    return !isExam.value && answer.selected !== null;
  }

  function isRevealed(i: number): boolean {
    if (isFinished.value) return true;
    return !isExam.value && isLocked(i);
  }

  const timerActive = computed(() => {
    const answer = currentAnswer.value;
    return isRunning.value && !!answer && answer.timeLeft !== null && answer.selected === null && !answer.timedOut;
  });

  function start(config: QuizConfig, list: Question[]) {
    if (!list.length) return;
    session.value = {
      id: createId(),
      config: { ...config },
      questionIds: list.map((q) => q.id),
      answers: list.map(() => ({
        selected: null,
        timedOut: false,
        timeLeft: config.timerSeconds > 0 ? config.timerSeconds : null,
      })),
      currentIndex: 0,
      startedAt: new Date().toISOString(),
      finishedAt: null,
    };
  }

  function select(optionIndex: number) {
    const s = session.value;
    const question = current.value;
    if (!s || !question || isLocked(s.currentIndex)) return;
    s.answers[s.currentIndex].selected = optionIndex;
    if (!isExam.value) progressStore.recordAnswer(question.id, optionIndex === question.correctIndex);
  }

  function tick() {
    const answer = currentAnswer.value;
    if (!timerActive.value || !answer || answer.timeLeft === null) return;
    answer.timeLeft = Math.max(0, answer.timeLeft - 1);
    if (answer.timeLeft === 0) answer.timedOut = true;
  }

  function goTo(i: number) {
    if (session.value && i >= 0 && i < session.value.questionIds.length) session.value.currentIndex = i;
  }
  const next = () => goTo(index.value + 1);
  const prev = () => goTo(index.value - 1);

  function finish() {
    const s = session.value;
    if (!s || s.finishedAt) return;
    if (isExam.value) {
      questions.value.forEach((q, i) => {
        const selected = s.answers[i]?.selected;
        if (selected !== null && selected !== undefined) progressStore.recordAnswer(q.id, selected === q.correctIndex);
      });
    }
    s.finishedAt = new Date().toISOString();
    s.currentIndex = 0;
    const result = score.value;
    progressStore.addSession({
      id: s.id,
      finishedAt: s.finishedAt,
      mode: s.config.mode,
      total: result.total,
      correct: result.correct,
      wrong: result.wrong,
      unanswered: result.unanswered,
      durationSec: Math.round(durationSec.value),
    });
  }

  function discard() {
    session.value = null;
  }

  return {
    session,
    questions,
    isRunning,
    isFinished,
    isExam,
    index,
    current,
    currentAnswer,
    answeredCount,
    score,
    durationSec,
    timerActive,
    isLocked,
    isRevealed,
    start,
    select,
    tick,
    goTo,
    next,
    prev,
    finish,
    discard,
  };
});
