<template>
  <div class="quiz-page">
    <div v-if="!session || !current" v-loading="true" class="quiz-loading" element-loading-text="Cargando test…" />

    <template v-else>
      <header class="quiz-header">
        <div class="quiz-header-inner">
          <el-button text class="exit-btn" @click="exitQuiz">
            <template #icon>
              <IEpArrowLeft />
            </template>
            <span class="hide-sm">Salir</span>
          </el-button>

          <div class="quiz-meta">
            <span class="pill pill--brand">{{ MODE_LABELS[session.config.mode] }}</span>
            <span v-if="quizStore.isExam" class="pill">
              <IEpTrophy /> Modo examen
            </span>
            <span class="counter">
              <strong>{{ quizStore.answeredCount }}</strong> / {{ questions.length }} respondidas
            </span>
          </div>

          <div class="header-right">
            <QuizTimer v-if="session.config.timerSeconds && currentAnswer" :seconds="currentAnswer.timeLeft ?? 0"
              :total="session.config.timerSeconds" :paused="!quizStore.timerActive" />
            <el-button class="drawer-btn" circle aria-label="Ver todas las preguntas" @click="drawer = true">
              <template #icon>
                <IEpGrid />
              </template>
            </el-button>
          </div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: progressPct + '%' }" />
        </div>
      </header>

      <main class="quiz-body">
        <section class="quiz-main">
          <div class="question-head">
            <span class="q-counter">Pregunta <strong>{{ index + 1 }}</strong> de {{ questions.length }}</span>
            <span class="q-id">Nº {{ current.id }} del banco</span>
            <el-tooltip :content="flagged ? 'Quitar marca (F)' : 'Marcar para repasar (F)'" :disabled="isTouch">
              <button type="button" class="flag-btn" :class="{ active: flagged }" :aria-pressed="flagged"
                aria-label="Marcar pregunta" @click="toggleFlag">
                <IEpStarFilled v-if="flagged" />
                <IEpStar v-else />
              </button>
            </el-tooltip>
          </div>

          <Transition :name="direction" mode="out-in">
            <article :key="current.id" class="question-card card">
              <h1 class="question-text">{{ current.text }}</h1>

              <div class="options" role="group" aria-label="Opciones de respuesta">
                <QuizOption v-for="(option, i) in current.options" :key="i" :letter="letterFor(i)" :text="option"
                  :state="optionState(i)" :disabled="locked" @select="quizStore.select(i)" />
              </div>

              <Transition name="fade">
                <div v-if="feedback" class="feedback" :class="feedback.tone" role="status">
                  <span class="feedback-icon">
                    <IEpSuccessFilled v-if="feedback.tone === 'ok'" />
                    <IEpAlarmClock v-else-if="feedback.tone === 'time'" />
                    <IEpCircleCloseFilled v-else />
                  </span>
                  <div>
                    <strong>{{ feedback.title }}</strong>
                    <span>{{ feedback.text }}</span>
                  </div>
                </div>
              </Transition>
            </article>
          </Transition>

          <footer class="quiz-footer">
            <el-button size="large" :disabled="index === 0" @click="go(index - 1)">
              <template #icon>
                <IEpArrowLeft />
              </template>
              <span class="hide-sm">Anterior</span>
            </el-button>

            <span class="kbd-hint">
              <kbd>A</kbd>–<kbd>D</kbd> responder · <kbd>←</kbd> <kbd>→</kbd> navegar · <kbd>F</kbd> marcar
            </span>

            <el-button v-if="!isLast" size="large" type="primary" @click="go(index + 1)">
              Siguiente
              <el-icon class="el-icon--right">
                <IEpArrowRight />
              </el-icon>
            </el-button>
            <el-button v-else size="large" type="primary" @click="confirmFinish">
              Finalizar test
              <el-icon class="el-icon--right">
                <IEpFinished />
              </el-icon>
            </el-button>
          </footer>
        </section>

        <aside class="quiz-side">
          <div class="side-card card">
            <h3>Resumen</h3>
            <div class="side-stats">
              <div v-if="!quizStore.isExam" class="side-stat ok">
                <strong>{{ liveScore.correct }}</strong><span>Aciertos</span>
              </div>
              <div v-if="!quizStore.isExam" class="side-stat ko">
                <strong>{{ liveScore.wrong }}</strong><span>Fallos</span>
              </div>
              <div class="side-stat">
                <strong>{{ questions.length - quizStore.answeredCount }}</strong><span>Pendientes</span>
              </div>
            </div>
            <QuizNavigator :items="navItems" :current="index" @go="go" />
            <el-button class="finish-btn" @click="confirmFinish">
              <template #icon>
                <IEpFinished />
              </template>
              Finalizar test
            </el-button>
          </div>
        </aside>
      </main>

      <el-drawer v-model="drawer" direction="btt" size="auto" title="Preguntas del test" class="nav-drawer">
        <QuizNavigator :items="navItems" :current="index" @go="(i) => { go(i); drawer = false; }" />
        <el-button class="finish-btn" type="primary" @click="confirmFinish">Finalizar test</el-button>
      </el-drawer>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useEventListener, useIntervalFn } from '@vueuse/core';
import QuizOption, { type OptionState } from './QuizOption.vue';
import QuizTimer from './QuizTimer.vue';
import QuizNavigator, { type NavItem } from './QuizNavigator.vue';
import { letterFor } from '../../core/Question/Domain/Question';
import { MODE_LABELS } from '../../core/Quiz/Domain/QuizConfig';
import { useQuestionStore } from '../../stores/useQuestionStore';
import { useProgressStore } from '../../stores/useProgressStore';
import { useQuizStore } from '../../stores/useQuizStore';
import { useIsTouch } from '../Shared/useDevice';

const router = useRouter();
const questionStore = useQuestionStore();
const progressStore = useProgressStore();
const quizStore = useQuizStore();

const isTouch = useIsTouch();
const drawer = ref(false);
const direction = ref<'slide-left' | 'slide-right'>('slide-left');

const session = computed(() => quizStore.session);
const questions = computed(() => quizStore.questions);
const current = computed(() => quizStore.current);
const currentAnswer = computed(() => quizStore.currentAnswer);
const index = computed(() => quizStore.index);
const isLast = computed(() => index.value === questions.value.length - 1);
const locked = computed(() => quizStore.isLocked(index.value));
const flagged = computed(() => (current.value ? progressStore.isFlagged(current.value.id) : false));
const progressPct = computed(() => (questions.value.length ? (quizStore.answeredCount / questions.value.length) * 100 : 0));
const liveScore = computed(() => quizStore.score);

onMounted(async () => {
  await questionStore.load();
  if (!quizStore.session) router.replace('/inicio');
  else if (quizStore.isFinished) router.replace('/resultado');
});

useIntervalFn(() => quizStore.tick(), 1000);

function optionState(i: number): OptionState {
  const q = current.value;
  const selected = currentAnswer.value?.selected ?? null;
  if (!q) return 'idle';
  if (quizStore.isRevealed(index.value)) {
    if (i === q.correctIndex) return 'correct';
    if (i === selected) return 'wrong';
    return 'dim';
  }
  return i === selected ? 'selected' : 'idle';
}

const feedback = computed(() => {
  const q = current.value;
  const a = currentAnswer.value;
  if (!q || !a || !quizStore.isRevealed(index.value)) return null;
  const correctLetter = letterFor(q.correctIndex);
  if (a.selected === q.correctIndex) return { tone: 'ok', title: '¡Correcto!', text: 'Bien hecho, sigue así.' };
  if (a.selected === null)
    return { tone: 'time', title: 'Se acabó el tiempo', text: `La respuesta correcta era la ${correctLetter}.` };
  return { tone: 'ko', title: 'Respuesta incorrecta', text: `La respuesta correcta es la ${correctLetter}.` };
});

const navItems = computed<NavItem[]>(() =>
  questions.value.map((q, i) => {
    const a = session.value?.answers[i];
    let state: NavItem['state'] = 'pending';
    if (a && quizStore.isRevealed(i) && (a.selected !== null || a.timedOut)) {
      state = a.selected === q.correctIndex ? 'correct' : 'wrong';
    } else if (a && a.selected !== null) {
      state = 'answered';
    }
    return { index: i, state, flagged: progressStore.isFlagged(q.id) };
  }),
);

watch(index, (newIndex, oldIndex) => {
  direction.value = newIndex > oldIndex ? 'slide-left' : 'slide-right';
});

function go(i: number) {
  quizStore.goTo(i);
}

function toggleFlag() {
  if (current.value) progressStore.toggleFlag(current.value.id);
}

function exitQuiz() {
  ElMessage({ message: 'Test guardado. Puedes continuarlo desde Inicio.', type: 'info', grouping: true });
  router.push('/inicio');
}

async function confirmFinish() {
  const pending = questions.value.length - quizStore.answeredCount;
  if (pending > 0) {
    try {
      await ElMessageBox.confirm(
        `Te ${pending === 1 ? 'queda 1 pregunta' : `quedan ${pending} preguntas`} sin responder. Contarán como no contestadas.`,
        '¿Finalizar el test?',
        { confirmButtonText: 'Finalizar', cancelButtonText: 'Seguir respondiendo', type: 'warning' },
      );
    } catch {
      return;
    }
  }
  drawer.value = false;
  quizStore.finish();
  router.push('/resultado');
}

const KEY_TO_OPTION: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };

useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  if (e.metaKey || e.ctrlKey || e.altKey || drawer.value) return;
  if (document.querySelector('.el-overlay-message-box')) return;
  const target = e.target as HTMLElement | null;
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

  const key = e.key.toLowerCase();
  if (key in KEY_TO_OPTION) {
    const option = KEY_TO_OPTION[key];
    if (current.value && option < current.value.options.length) quizStore.select(option);
  } else if (key === 'arrowright' || key === 'enter') {
    if (isLast.value) {
      if (key === 'enter') confirmFinish();
    } else go(index.value + 1);
  } else if (key === 'arrowleft') {
    go(index.value - 1);
  } else if (key === 'f') {
    toggleFlag();
  } else {
    return;
  }
  e.preventDefault();
});
</script>

<style scoped>
.quiz-page {
  min-height: 100vh;
  min-height: 100dvh;
  background:
    radial-gradient(ellipse at top, color-mix(in srgb, var(--brand) 7%, transparent), transparent 55%),
    var(--bg);
}

.quiz-loading {
  height: 100vh;
}

.quiz-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: color-mix(in srgb, var(--surface) 85%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}

.quiz-header-inner {
  max-width: 1240px;
  margin: 0 auto;
  height: 64px;
  padding: 0 clamp(12px, 3vw, 32px);
  display: flex;
  align-items: center;
  gap: 16px;
}

.exit-btn {
  color: var(--text-2);
}

.quiz-meta {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-2);
  white-space: nowrap;
}

.pill--brand {
  background: var(--brand-soft);
  border-color: transparent;
  color: var(--brand);
}

.counter {
  margin-left: auto;
  font-size: 13px;
  color: var(--text-2);
  white-space: nowrap;
}

.counter strong {
  color: var(--text);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.drawer-btn {
  display: none;
}

.progress-track {
  height: 3px;
  background: var(--border);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #e0393c, var(--brand));
  transition: width 0.4s ease;
}

.quiz-body {
  max-width: 1240px;
  margin: 0 auto;
  padding: 28px clamp(12px, 3vw, 32px) 40px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 24px;
  align-items: start;
}

.question-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.q-counter {
  font-size: 14px;
  color: var(--text-2);
}

.q-counter strong {
  color: var(--brand);
  font-size: 18px;
}

.q-id {
  font-size: 12px;
  color: var(--muted);
  font-weight: 600;
}

.flag-btn {
  margin-left: auto;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 18px;
  cursor: pointer;
  transition: all 0.15s;
}

.flag-btn:hover {
  color: var(--flag);
  border-color: var(--flag);
}

.flag-btn.active {
  color: var(--flag);
  border-color: var(--flag);
  background: color-mix(in srgb, var(--flag) 12%, transparent);
  animation: star 0.35s ease;
}

@keyframes star {
  50% {
    transform: scale(1.2) rotate(12deg);
  }
}

.question-card {
  padding: clamp(20px, 3.5vw, 36px);
  border-radius: 22px;
  box-shadow: var(--shadow-md);
}

.question-text {
  overflow-wrap: anywhere;
  margin: 0 0 26px;
  font-size: clamp(18px, 2.1vw, 22px);
  line-height: 1.5;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feedback {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-top: 20px;
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid;
}

.feedback > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 14px;
}

.feedback-icon {
  font-size: 26px;
  display: grid;
}

.feedback.ok {
  background: var(--ok-bg);
  border-color: var(--ok-border);
  color: var(--ok);
}

.feedback.ko,
.feedback.time {
  background: var(--ko-bg);
  border-color: var(--ko-border);
  color: var(--ko);
}

.feedback span {
  color: var(--text-2);
}

.quiz-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 22px;
}

.kbd-hint {
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}

.quiz-side {
  position: sticky;
  top: 96px;
}

.side-card {
  padding: 18px;
}

.side-card h3 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-2);
}

.side-stats {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.side-stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px;
  border-radius: 12px;
  background: var(--surface-2);
}

.side-stat strong {
  font-size: 20px;
  font-weight: 800;
}

.side-stat span {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-2);
}

.side-stat.ok strong {
  color: var(--ok);
}

.side-stat.ko strong {
  color: var(--ko);
}

.finish-btn {
  width: 100%;
  margin-top: 16px;
}

.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.slide-left-enter-from,
.slide-right-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

.slide-left-leave-to,
.slide-right-enter-from {
  opacity: 0;
  transform: translateX(-24px);
}

@media (max-width: 1024px) {
  .quiz-body {
    grid-template-columns: 1fr;
  }

  .quiz-side {
    display: none;
  }

  .drawer-btn {
    display: inline-flex;
  }
}

@media (max-width: 720px) {
  .kbd-hint,
  .hide-sm,
  .q-id {
    display: none;
  }

  .counter {
    display: none;
  }

  .quiz-footer .el-button:last-child {
    flex: 1;
  }

  .quiz-body {
    padding-top: 16px;
    padding-bottom: calc(24px + env(safe-area-inset-bottom));
  }

  .question-text {
    margin-bottom: 18px;
  }

  .options {
    gap: 10px;
  }
}
</style>
