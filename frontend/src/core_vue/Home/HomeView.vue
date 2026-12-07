<template>
  <div class="home">
    <section class="hero">
      <div class="hero-glow" aria-hidden="true" />
      <div class="hero-text">
        <div v-if="quizStore.isRunning" class="resume-card">
          <div class="resume-info">
            <span class="resume-label">Test en curso · {{ MODE_LABELS[quizStore.session!.config.mode] }}</span>
            <strong>{{ quizStore.answeredCount }} de {{ quizStore.session!.questionIds.length }} respondidas</strong>
            <div class="resume-bar">
              <span :style="{ width: resumePct + '%' }" />
            </div>
          </div>
          <div class="resume-actions">
            <el-button class="btn-white" @click="router.push('/test')">
              <template #icon>
                <IEpVideoPlay />
              </template>
              Continuar
            </el-button>
            <el-tooltip content="Descartar test" :disabled="isTouch">
              <el-button class="btn-ghost" circle aria-label="Descartar test" @click="discardQuiz">
                <template #icon>
                  <IEpDelete />
                </template>
              </el-button>
            </el-tooltip>
          </div>
        </div>

        <div class="hero-actions">
          <el-button size="large" class="btn-white" :disabled="!questionStore.total" @click="quickStart">
            <template #icon>
              <IEpLightning />
            </template>
            Test rápido · 20 preguntas
          </el-button>
          <el-button size="large" class="btn-ghost" @click="openSetup('aleatorio')">
            <template #icon>
              <IEpSetting />
            </template>
            Personalizar
          </el-button>
        </div>
      </div>

      <div class="hero-ring">
        <svg viewBox="0 0 120 120" class="ring">
          <circle cx="60" cy="60" r="52" class="ring-track" />
          <circle cx="60" cy="60" r="52" class="ring-ok" :stroke-dasharray="`${okArc} ${CIRC}`" />
          <circle cx="60" cy="60" r="52" class="ring-ko" :stroke-dasharray="`${koArc} ${CIRC}`"
            :stroke-dashoffset="-okArc" />
        </svg>
        <div class="ring-center">
          <strong>{{ coverage }}%</strong>
          <span>temario visto</span>
        </div>
      </div>
    </section>

    <section class="stats">
      <article v-for="stat in stats" :key="stat.label" class="stat card">
        <span class="stat-icon" :class="stat.tone">
          <component :is="stat.icon" />
        </span>
        <div>
          <span class="stat-label">{{ stat.label }}</span>
          <strong class="stat-value">{{ stat.value }}</strong>
          <span class="stat-sub">{{ stat.sub }}</span>
        </div>
      </article>
    </section>

    <div class="split">
      <section class="card panel">
        <div class="section-title">
          <div>
            <h2>Mapa del temario</h2>
            <p>Pulsa un bloque o una casilla para practicar desde ahí.</p>
          </div>
        </div>
        <el-skeleton v-if="!questionStore.total" :rows="6" animated />
        <TemarioMap v-else @pick="(from, to) => openSetup('secuencial', from, to)" />
      </section>

      <section class="card panel history">
        <div class="section-title">
          <div>
            <h2>Últimos tests</h2>
            <p>{{ progressStore.sessions.length ? `${progressStore.sessions.length} realizados` : 'Aún no hay ninguno' }}</p>
          </div>
        </div>

        <div v-if="!recentSessions.length" class="empty">
          <IEpDataLine class="empty-icon" />
          <p>Cuando termines tu primer test verás aquí tu evolución.</p>
        </div>

        <ul v-else class="session-list">
          <li v-for="s in recentSessions" :key="s.id" class="session">
            <span class="session-grade" :class="gradeTone(s.correct / s.total)">
              {{ Math.round((s.correct / s.total) * 100) }}%
            </span>
            <div class="session-info">
              <strong>{{ MODE_LABELS[s.mode] }} · {{ s.total }} preguntas</strong>
              <span>{{ formatRelative(s.finishedAt) }} · {{ formatDuration(s.durationSec) }}</span>
              <div class="session-bar">
                <span class="ok" :style="{ width: (s.correct / s.total) * 100 + '%' }" />
                <span class="ko" :style="{ width: (s.wrong / s.total) * 100 + '%' }" />
              </div>
            </div>
          </li>
        </ul>

        <el-button v-if="progressStore.seenCount || progressStore.sessions.length" text class="reset-btn"
          @click="resetProgress">
          <template #icon>
            <IEpRefreshLeft />
          </template>
          Reiniciar progreso
        </el-button>
      </section>
    </div>

    <QuizSetupDialog v-model="setup.open" :mode="setup.mode" :from="setup.from" :to="setup.to" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, type Component } from 'vue';
import { useRouter } from 'vue-router';
import QuizSetupDialog from './QuizSetupDialog.vue';
import TemarioMap from './TemarioMap.vue';
import { defaultConfig, MODE_LABELS, type QuizMode } from '../../core/Quiz/Domain/QuizConfig';
import { BuildQuiz } from '../../core/Quiz/Application/BuildQuiz';
import { formatDuration, formatRelative } from '../../core/Shared/Domain/Format';
import { useQuestionStore } from '../../stores/useQuestionStore';
import { useProgressStore } from '../../stores/useProgressStore';
import { useQuizStore } from '../../stores/useQuizStore';
import { useIsTouch } from '../Shared/useDevice';
import IEpDocument from '~icons/ep/document';
import IEpView from '~icons/ep/view';
import IEpAim from '~icons/ep/aim';
import IEpCircleClose from '~icons/ep/circle-close';
import IEpStarFilled from '~icons/ep/star-filled';

const router = useRouter();
const questionStore = useQuestionStore();
const progressStore = useProgressStore();
const quizStore = useQuizStore();
const isTouch = useIsTouch();

const CIRC = 2 * Math.PI * 52;

const total = computed(() => questionStore.total || 1);
const coverage = computed(() => Math.round((progressStore.seenCount / total.value) * 100));
const okArc = computed(() => (progressStore.correctCount / total.value) * CIRC);
const koArc = computed(() => (progressStore.wrongCount / total.value) * CIRC);
const pendingCount = computed(() => Math.max(0, questionStore.total - progressStore.seenCount));

const resumePct = computed(() => {
  const s = quizStore.session;
  return s ? (quizStore.answeredCount / s.questionIds.length) * 100 : 0;
});

const stats = computed<{ label: string; value: string | number; sub: string; icon: Component; tone: string }[]>(() => [
  { label: 'Preguntas', value: questionStore.total, sub: 'en el banco', icon: IEpDocument, tone: 'brand' },
  { label: 'Vistas', value: progressStore.seenCount, sub: `${pendingCount.value} sin ver`, icon: IEpView, tone: 'blue' },
  { label: 'Acierto', value: `${progressStore.accuracy}%`, sub: 'de todos tus intentos', icon: IEpAim, tone: 'ok' },
  { label: 'Por repasar', value: progressStore.wrongCount, sub: 'última vez falladas', icon: IEpCircleClose, tone: 'ko' },
  { label: 'Marcadas', value: progressStore.flaggedCount, sub: 'con estrella', icon: IEpStarFilled, tone: 'flag' },
]);

const recentSessions = computed(() => progressStore.sessions.filter((s) => s.total > 0).slice(0, 6));

const gradeTone = (ratio: number) => (ratio >= 0.8 ? 'great' : ratio >= 0.5 ? 'good' : 'low');

const setup = reactive<{ open: boolean; mode: QuizMode; from?: number; to?: number }>({
  open: false,
  mode: 'aleatorio',
});

function openSetup(mode: QuizMode, from?: number, to?: number) {
  Object.assign(setup, { mode, from, to, open: true });
}

async function quickStart() {
  if (quizStore.isRunning && !(await confirmDiscard())) return;
  const config = { ...defaultConfig(), mode: 'aleatorio' as const, count: 20 };
  quizStore.start(config, new BuildQuiz().execute(questionStore.questions, progressStore.progress, config));
  router.push('/test');
}

async function confirmDiscard(): Promise<boolean> {
  try {
    await ElMessageBox.confirm('Tienes un test sin terminar. Si empiezas uno nuevo se descartará.', '¿Empezar un test nuevo?', {
      confirmButtonText: 'Empezar nuevo',
      cancelButtonText: 'Cancelar',
      type: 'warning',
    });
    return true;
  } catch {
    return false;
  }
}

async function discardQuiz() {
  try {
    await ElMessageBox.confirm('Las respuestas ya corregidas se mantienen en tu progreso.', '¿Descartar el test en curso?', {
      confirmButtonText: 'Descartar',
      cancelButtonText: 'Cancelar',
      type: 'warning',
    });
    quizStore.discard();
  } catch {
  }
}

async function resetProgress() {
  try {
    await ElMessageBox.confirm(
      'Se borrarán tus aciertos, fallos, marcadas e historial de tests. Esta acción no se puede deshacer.',
      '¿Reiniciar todo el progreso?',
      { confirmButtonText: 'Reiniciar', cancelButtonText: 'Cancelar', type: 'error' },
    );
    progressStore.reset();
    ElMessage.success('Progreso reiniciado');
  } catch {
  }
}
</script>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.hero {
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 32px;
  padding: clamp(24px, 4vw, 44px);
  border-radius: 24px;
  color: #fff;
  background:
    radial-gradient(circle at 85% 20%, rgba(255, 255, 255, 0.14), transparent 40%),
    linear-gradient(135deg, #d8282b 0%, #ca1619 35%, #8d0f12 75%, #5c0a0c 100%);
  box-shadow: var(--shadow-brand);
}

.hero-glow {
  position: absolute;
  inset: auto -80px -160px auto;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.12), transparent 65%);
  pointer-events: none;
}

.hero-text {
  position: relative;
  max-width: 620px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.22);
  padding: 6px 12px;
  border-radius: 999px;
}

.hero h1 {
  margin: 16px 0 10px;
  font-size: clamp(26px, 3.6vw, 40px);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.hero p {
  margin: 0;
  font-size: 15.5px;
  line-height: 1.55;
  opacity: 0.9;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.hero-actions:first-child {
  margin-top: 0;
}

.hero-actions .el-button + .el-button {
  margin-left: 0;
}

.btn-white {
  --el-button-bg-color: #fff;
  --el-button-text-color: #a21214;
  --el-button-border-color: #fff;
  --el-button-hover-bg-color: #fff4f4;
  --el-button-hover-text-color: #8d0f12;
  --el-button-hover-border-color: #fff4f4;
  --el-button-active-bg-color: #fde2e2;
  --el-button-active-border-color: #fde2e2;
  --el-button-disabled-bg-color: rgba(255, 255, 255, 0.6);
  --el-button-disabled-border-color: transparent;
  box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.35);
}

.btn-ghost {
  --el-button-bg-color: rgba(255, 255, 255, 0.12);
  --el-button-text-color: #fff;
  --el-button-border-color: rgba(255, 255, 255, 0.35);
  --el-button-hover-bg-color: rgba(255, 255, 255, 0.22);
  --el-button-hover-text-color: #fff;
  --el-button-hover-border-color: rgba(255, 255, 255, 0.5);
  --el-button-active-bg-color: rgba(255, 255, 255, 0.28);
  --el-button-active-border-color: rgba(255, 255, 255, 0.5);
}

.resume-card {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 22px;
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(0, 0, 0, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(6px);
}

.resume-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resume-label {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.8;
}

.resume-bar {
  height: 5px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.2);
  overflow: hidden;
  margin-top: 4px;
}

.resume-bar span {
  display: block;
  height: 100%;
  background: #fff;
  border-radius: inherit;
}

.resume-actions {
  display: flex;
  gap: 6px;
}

.resume-actions .el-button + .el-button {
  margin-left: 0;
}

.hero-ring {
  position: relative;
  width: 190px;
  height: 190px;
}

.ring {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring circle {
  fill: none;
  stroke-width: 11;
  stroke-linecap: round;
  transition: stroke-dasharray 0.6s ease, stroke-dashoffset 0.6s ease;
}

.ring-track {
  stroke: rgba(255, 255, 255, 0.16);
}

.ring-ok {
  stroke: #fff;
}

.ring-ko {
  stroke: rgba(255, 255, 255, 0.45);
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
  font-size: 38px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
}

.ring-center span {
  font-size: 12px;
  opacity: 0.85;
  margin-top: 4px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
}

.stat {
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 16px;
}

.stat > div {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.stat-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-size: 20px;
}

.stat-icon.brand {
  background: var(--brand-soft);
  color: var(--brand);
}

.stat-icon.blue {
  background: color-mix(in srgb, #3b82f6 14%, transparent);
  color: #3b82f6;
}

.stat-icon.ok {
  background: var(--ok-bg);
  color: var(--ok);
}

.stat-icon.ko {
  background: var(--ko-bg);
  color: var(--ko);
}

.stat-icon.flag {
  background: color-mix(in srgb, var(--flag) 14%, transparent);
  color: var(--flag);
}

.stat-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
}

.stat-value {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.stat-sub {
  font-size: 11.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.split {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.panel {
  padding: 22px;
}

.history {
  display: flex;
  flex-direction: column;
}

.empty {
  text-align: center;
  padding: 28px 12px;
  color: var(--text-2);
  font-size: 13.5px;
}

.empty-icon {
  font-size: 36px;
  color: var(--muted);
}

.session-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.session {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px;
  border-radius: 12px;
  background: var(--surface-2);
}

.session-grade {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 15px;
}

.session-grade.great {
  background: var(--ok-bg);
  color: var(--ok);
}

.session-grade.good {
  background: color-mix(in srgb, #3b82f6 14%, transparent);
  color: #3b82f6;
}

.session-grade.low {
  background: var(--ko-bg);
  color: var(--ko);
}

.session-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.session-info strong {
  font-size: 13.5px;
}

.session-info > span {
  font-size: 12px;
  color: var(--text-2);
}

.session-bar {
  display: flex;
  height: 4px;
  border-radius: 4px;
  overflow: hidden;
  background: var(--border);
  margin-top: 6px;
}

.session-bar .ok {
  background: var(--ok);
}

.session-bar .ko {
  background: var(--ko);
}

.reset-btn {
  align-self: center;
  margin-top: 16px;
  color: var(--muted);
}

@media (max-width: 1100px) {
  .stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .split {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .hero {
    grid-template-columns: 1fr;
  }

  .hero-ring {
    display: none;
  }

  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .stat {
    gap: 10px;
    padding: 12px;
  }

  .stat-icon {
    width: 36px;
    height: 36px;
    font-size: 17px;
  }

  .stat-value {
    font-size: 20px;
  }

  .stat-sub {
    white-space: normal;
  }

  .stat:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }

  .panel {
    padding: 16px;
  }

  .hero-actions .el-button {
    flex: 1 1 auto;
  }

  .resume-card {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
