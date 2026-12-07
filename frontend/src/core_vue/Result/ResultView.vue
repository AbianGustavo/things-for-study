<template>
  <div v-if="session && quizStore.isFinished && questions.length" class="result">
    <section class="score-hero card">
      <div class="score-ring" :class="tone">
        <svg viewBox="0 0 160 160">
          <circle cx="80" cy="80" r="68" class="track" />
          <circle cx="80" cy="80" r="68" class="ok" :stroke-dasharray="`${arc(score.correct)} ${CIRC}`" />
          <circle cx="80" cy="80" r="68" class="ko" :stroke-dasharray="`${arc(score.wrong)} ${CIRC}`"
            :stroke-dashoffset="-arc(score.correct)" />
        </svg>
        <div class="ring-center">
          <strong>{{ animatedPct }}%</strong>
          <span>aciertos</span>
        </div>
      </div>

      <div class="score-text">
        <span class="badge" :class="tone">{{ verdict.badge }}</span>
        <h1>{{ verdict.title }}</h1>
        <p>{{ verdict.text }}</p>

        <div class="grades">
          <div class="grade">
            <span>Nota</span>
            <strong>{{ score.grade.toLocaleString('es-ES') }}<small>/10</small></strong>
          </div>
          <el-tooltip content="Cada fallo resta 1/3 de acierto, como en muchas oposiciones" placement="top">
            <div class="grade">
              <span>Con penalización <IEpInfoFilled class="info" /></span>
              <strong>{{ score.penalizedGrade.toLocaleString('es-ES') }}<small>/10</small></strong>
            </div>
          </el-tooltip>
          <div class="grade">
            <span>Tiempo</span>
            <strong class="time">{{ formatDuration(quizStore.durationSec) }}</strong>
          </div>
        </div>

        <div class="chips">
          <span class="chip ok">
            <IEpSuccessFilled /> {{ score.correct }} {{ score.correct === 1 ? 'correcta' : 'correctas' }}
          </span>
          <span class="chip ko">
            <IEpCircleCloseFilled /> {{ score.wrong }} {{ score.wrong === 1 ? 'fallada' : 'falladas' }}
          </span>
          <span class="chip">
            <IEpRemoveFilled /> {{ score.unanswered }} sin responder
          </span>
        </div>

        <div class="actions">
          <el-button v-if="toReview.length" type="primary" size="large" @click="retry(toReview, 'falladas')">
            <template #icon>
              <IEpRefreshRight />
            </template>
            Repasar {{ toReview.length }} {{ score.unanswered ? (toReview.length === 1 ? 'pendiente' : 'pendientes') : (toReview.length === 1 ? 'fallo' : 'fallos') }}
          </el-button>
          <el-button size="large" @click="retry(questions, session.config.mode)">
            <template #icon>
              <IEpRefresh />
            </template>
            Repetir test
          </el-button>
          <el-button size="large" text @click="router.push('/inicio')">
            <template #icon>
              <IEpHouse />
            </template>
            Inicio
          </el-button>
        </div>
      </div>
    </section>

    <section>
      <div class="section-title review-head">
        <div>
          <h2>Revisión de respuestas</h2>
          <p>Repasa cada pregunta con tu respuesta y la correcta.</p>
        </div>
        <el-segmented v-model="filter" :options="filterOptions" />
      </div>

      <TransitionGroup name="fade" tag="div" class="review-list">
        <article v-for="item in filteredItems" :key="item.question.id" class="review card" :class="item.status">
          <header class="review-top">
            <span class="review-num">{{ item.index + 1 }}</span>
            <span class="review-status" :class="item.status">{{ STATUS_LABEL[item.status] }}</span>
            <span class="review-id">Nº {{ item.question.id }}</span>
            <button type="button" class="flag-btn" :class="{ active: progressStore.isFlagged(item.question.id) }"
              :aria-label="progressStore.isFlagged(item.question.id) ? 'Quitar marca' : 'Marcar para repasar'"
              @click="progressStore.toggleFlag(item.question.id)">
              <IEpStarFilled v-if="progressStore.isFlagged(item.question.id)" />
              <IEpStar v-else />
            </button>
          </header>
          <p class="review-q">{{ item.question.text }}</p>
          <ul class="review-options">
            <li v-for="(option, i) in item.question.options" :key="i" :class="{
              correct: i === item.question.correctIndex,
              wrong: i === item.selected && i !== item.question.correctIndex,
            }">
              <span class="letter">{{ letterFor(i) }}</span>
              <span>{{ option }}</span>
              <em v-if="i === item.selected" class="yours">tu respuesta</em>
            </li>
          </ul>
        </article>
      </TransitionGroup>

      <div v-if="!filteredItems.length" class="empty card">
        <IEpSuccessFilled class="empty-icon" />
        <p>No hay preguntas en esta categoría.</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useTransition } from '@vueuse/core';
import { letterFor, type Question } from '../../core/Question/Domain/Question';
import type { QuizMode } from '../../core/Quiz/Domain/QuizConfig';
import { formatDuration, shuffle } from '../../core/Shared/Domain/Format';
import { useQuestionStore } from '../../stores/useQuestionStore';
import { useProgressStore } from '../../stores/useProgressStore';
import { useQuizStore } from '../../stores/useQuizStore';

type ItemStatus = 'correct' | 'wrong' | 'unanswered'
type Filter = 'all' | ItemStatus

const STATUS_LABEL: Record<ItemStatus, string> = { correct: 'Correcta', wrong: 'Fallada', unanswered: 'Sin responder' };
const CIRC = 2 * Math.PI * 68;

const router = useRouter();
const questionStore = useQuestionStore();
const progressStore = useProgressStore();
const quizStore = useQuizStore();

const session = computed(() => quizStore.session);
const questions = computed(() => quizStore.questions);
const score = computed(() => quizStore.score);
const filter = ref<Filter>('all');

onMounted(async () => {
  await questionStore.load();
  if (!quizStore.session) router.replace('/inicio');
  else if (!quizStore.isFinished) router.replace('/test');
});

const pct = computed(() => score.value.percent);
const animated = useTransition(pct, { duration: 900 });
const animatedPct = computed(() => Math.round(animated.value));

const arc = (n: number) => (score.value.total ? (n / score.value.total) * CIRC : 0);

const tone = computed(() => (score.value.percent >= 80 ? 'great' : score.value.percent >= 50 ? 'good' : 'low'));

const verdict = computed(() => {
  switch (tone.value) {
    case 'great':
      return { badge: 'Excelente', title: '¡Lo tienes dominado!', text: 'Gran resultado. Mantén el ritmo con un test aleatorio o ataca preguntas sin ver.' };
    case 'good':
      return { badge: 'Aprobado', title: '¡Buen trabajo!', text: 'Vas por buen camino. Repasa los fallos para afianzar lo que se te resiste.' };
    default:
      return { badge: 'A seguir', title: 'Sigue practicando', text: 'Cada repaso cuenta. Revisa abajo las respuestas y vuelve a por los fallos.' };
  }
});

const items = computed(() =>
  questions.value.map((question, index) => {
    const selected = session.value?.answers[index]?.selected ?? null;
    const status: ItemStatus = selected === null ? 'unanswered' : selected === question.correctIndex ? 'correct' : 'wrong';
    return { question, index, selected, status };
  }),
);

const filteredItems = computed(() => (filter.value === 'all' ? items.value : items.value.filter((i) => i.status === filter.value)));

const filterOptions = computed(() => [
  { label: `Todas (${items.value.length})`, value: 'all' },
  { label: `Falladas (${score.value.wrong})`, value: 'wrong' },
  { label: `Correctas (${score.value.correct})`, value: 'correct' },
  { label: `Sin responder (${score.value.unanswered})`, value: 'unanswered' },
]);

const toReview = computed(() => items.value.filter((i) => i.status !== 'correct').map((i) => i.question));

function retry(list: Question[], mode: QuizMode) {
  if (!session.value) return;
  const config = { ...session.value.config, mode, count: list.length };
  quizStore.start(config, mode === 'secuencial' ? list : shuffle(list));
  router.push('/test');
}
</script>

<style scoped>
.result {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.score-hero {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: clamp(24px, 4vw, 48px);
  align-items: center;
  padding: clamp(22px, 4vw, 40px);
  border-radius: 24px;
}

.score-ring {
  position: relative;
  width: 220px;
  height: 220px;
}

.score-ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.score-ring circle {
  fill: none;
  stroke-width: 14;
  stroke-linecap: round;
  transition: stroke-dasharray 0.9s ease, stroke-dashoffset 0.9s ease;
}

.track {
  stroke: var(--border);
}

.score-ring .ok {
  stroke: var(--ok);
}

.score-ring .ko {
  stroke: var(--ko);
}

.ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ring-center strong {
  font-size: 48px;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
}

.ring-center span {
  color: var(--text-2);
  font-size: 13px;
  font-weight: 600;
  margin-top: 4px;
}

.badge {
  display: inline-block;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 5px 11px;
  border-radius: 999px;
}

.badge.great {
  background: var(--ok-bg);
  color: var(--ok);
}

.badge.good {
  background: color-mix(in srgb, #3b82f6 14%, transparent);
  color: #3b82f6;
}

.badge.low {
  background: var(--brand-soft);
  color: var(--brand);
}

.score-text h1 {
  margin: 12px 0 6px;
  font-size: clamp(26px, 3.4vw, 36px);
  font-weight: 800;
  letter-spacing: -0.03em;
}

.score-text p {
  margin: 0;
  color: var(--text-2);
  line-height: 1.55;
  max-width: 560px;
}

.grades {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 22px 0 16px;
}

.grade {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 18px;
  border-radius: 14px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  min-width: 130px;
}

.grade span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
}

.grade strong {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.grade strong.time {
  font-size: 18px;
  line-height: 39px;
}

.grade small {
  font-size: 14px;
  color: var(--muted);
  font-weight: 600;
}

.info {
  color: var(--muted);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text-2);
}

.chip.ok {
  background: var(--ok-bg);
  color: var(--ok);
}

.chip.ko {
  background: var(--ko-bg);
  color: var(--ko);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.actions .el-button + .el-button {
  margin-left: 0;
}

.review-head {
  flex-wrap: wrap;
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.review {
  padding: 18px 20px;
  border-left: 4px solid var(--border);
}

.review.correct {
  border-left-color: var(--ok);
}

.review.wrong {
  border-left-color: var(--ko);
}

.review-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.review-num {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: var(--surface-2);
  font-weight: 800;
  font-size: 13px;
}

.review-status {
  font-size: 12px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text-2);
}

.review-status.correct {
  background: var(--ok-bg);
  color: var(--ok);
}

.review-status.wrong {
  background: var(--ko-bg);
  color: var(--ko);
}

.review-id {
  font-size: 12px;
  color: var(--muted);
  font-weight: 600;
}

.flag-btn {
  margin-left: auto;
  border: 0;
  background: none;
  font-size: 18px;
  color: var(--muted);
  cursor: pointer;
  display: grid;
  padding: 4px;
}

.flag-btn:hover,
.flag-btn.active {
  color: var(--flag);
}

.review-q {
  margin: 12px 0;
  font-weight: 600;
  line-height: 1.5;
}

.review-options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.review-options li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.45;
  color: var(--text-2);
}

.review-options li.correct {
  background: var(--ok-bg);
  color: var(--text);
}

.review-options li.wrong {
  background: var(--ko-bg);
  color: var(--text);
}

.letter {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 800;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

li.correct .letter {
  background: var(--ok);
  border-color: var(--ok);
  color: #fff;
}

li.wrong .letter {
  background: var(--ko);
  border-color: var(--ko);
  color: #fff;
}

.yours {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  font-style: normal;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-2);
}

.empty {
  text-align: center;
  padding: 36px;
  color: var(--text-2);
}

.empty-icon {
  font-size: 36px;
  color: var(--ok);
}

@media (max-width: 760px) {
  .score-hero {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }

  .score-text p {
    margin: 0 auto;
  }

  .grades,
  .chips,
  .actions {
    justify-content: center;
  }

  .score-ring {
    width: 180px;
    height: 180px;
  }

  .review-head :deep(.el-segmented) {
    width: 100%;
    overflow-x: auto;
  }

  .grades {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .grade {
    min-width: 0;
    padding: 10px 6px;
    align-items: center;
  }

  .grade span {
    font-size: 11px;
    text-align: center;
  }

  .grade strong {
    font-size: 22px;
  }

  .grade strong.time {
    font-size: 15px;
    line-height: 33px;
  }

  .actions .el-button {
    flex: 1 1 auto;
  }

  .review {
    padding: 14px;
  }

  .review-options li {
    flex-wrap: wrap;
  }

  .review-options li > span:nth-child(2) {
    flex: 1;
    min-width: 0;
  }

  .yours {
    flex-basis: 100%;
    margin-left: 34px;
  }
}
</style>
