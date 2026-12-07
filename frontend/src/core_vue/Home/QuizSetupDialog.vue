<template>
  <el-dialog :model-value="modelValue" width="min(620px, 94vw)" align-center class="setup-dialog"
    @update:model-value="emit('update:modelValue', $event)">
    <template #header>
      <div class="dialog-head">
        <span class="dialog-icon">
          <IEpSetting />
        </span>
        <div>
          <h3>Configura tu test</h3>
          <p>Elige qué preguntas, cuántas y cómo quieres corregirlas.</p>
        </div>
      </div>
    </template>

    <div class="setup-body">
      <div class="field">
        <label>Modo</label>
        <el-segmented v-model="config.mode" :options="modeOptions" block class="mode-segmented"
          :direction="isPhone ? 'vertical' : 'horizontal'" />
      </div>

      <div v-if="config.mode === 'secuencial'" class="field">
        <label>Rango de preguntas <span class="hint">{{ range[0] }} – {{ range[1] }}</span></label>
        <el-slider v-model="range" range :min="1" :max="total" :step="1" />
        <div class="chips">
          <button v-for="block in blocks" :key="block.from" type="button" class="chip"
            :class="{ active: range[0] === block.from && range[1] === block.to }" @click="range = [block.from, block.to]">
            {{ block.from }}–{{ block.to }}
          </button>
        </div>
      </div>

      <div v-else class="field">
        <label>Número de preguntas <span class="hint">{{ poolSize }} disponibles</span></label>
        <div v-if="poolSize" class="count-row">
          <el-slider v-model="config.count" :min="1" :max="poolSize" class="count-slider" />
          <el-input-number v-model="config.count" :min="1" :max="poolSize" controls-position="right" />
        </div>
        <el-alert v-else type="info" :closable="false" show-icon :title="emptyMessage" />
        <div v-if="poolSize" class="chips">
          <button v-for="n in countPresets" :key="n" type="button" class="chip" :class="{ active: config.count === n }"
            @click="config.count = n">
            {{ n === poolSize ? `Todas (${n})` : n }}
          </button>
        </div>
      </div>

      <div class="field">
        <label>Tiempo por pregunta</label>
        <el-radio-group v-model="config.timerSeconds" class="timer-group">
          <el-radio-button v-for="t in TIMER_OPTIONS" :key="t" :value="t">
            {{ t ? `${t} s` : 'Sin límite' }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <div class="field">
        <label>Corrección</label>
        <div class="feedback-cards">
          <button type="button" class="feedback-card" :class="{ active: config.feedback === 'inmediato' }"
            @click="config.feedback = 'inmediato'">
            <IEpCircleCheck class="fc-icon" />
            <strong>Inmediata</strong>
            <span>Ves si aciertas al responder cada pregunta.</span>
          </button>
          <button type="button" class="feedback-card" :class="{ active: config.feedback === 'final' }"
            @click="config.feedback = 'final'">
            <IEpTrophy class="fc-icon" />
            <strong>Modo examen</strong>
            <span>Puedes cambiar respuestas y se corrige al final.</span>
          </button>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-foot">
        <span class="summary">
          <IEpDocument />
          {{ selectionSize }} preguntas
          <template v-if="config.timerSeconds"> · máx. {{ Math.ceil((selectionSize * config.timerSeconds) / 60) }} min</template>
        </span>
        <div>
          <el-button @click="emit('update:modelValue', false)">Cancelar</el-button>
          <el-button type="primary" :disabled="!selectionSize" @click="startQuiz">
            Empezar
            <el-icon class="el-icon--right">
              <IEpRight />
            </el-icon>
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { defaultConfig, MODE_LABELS, TIMER_OPTIONS, type QuizConfig, type QuizMode } from '../../core/Quiz/Domain/QuizConfig';
import { BuildQuiz, getPool } from '../../core/Quiz/Application/BuildQuiz';
import { useQuestionStore } from '../../stores/useQuestionStore';
import { useProgressStore } from '../../stores/useProgressStore';
import { useQuizStore } from '../../stores/useQuizStore';
import { useIsPhone } from '../Shared/useDevice';

const props = defineProps<{
  modelValue: boolean
  mode: QuizMode
  from?: number
  to?: number
}>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const router = useRouter();
const questionStore = useQuestionStore();
const progressStore = useProgressStore();
const quizStore = useQuizStore();
const buildQuiz = new BuildQuiz();
const isPhone = useIsPhone();

const BLOCK_SIZE = 25;
const SELECTABLE_MODES: QuizMode[] = ['secuencial', 'aleatorio', 'falladas', 'pendientes', 'marcadas'];

const config = reactive<QuizConfig>(defaultConfig());
const range = ref<[number, number]>([1, BLOCK_SIZE]);

const total = computed(() => questionStore.total || 1);

const poolFor = (mode: QuizMode) => getPool(questionStore.questions, progressStore.progress, mode).length;
const poolSize = computed(() => poolFor(config.mode));

const modeOptions = computed(() =>
  SELECTABLE_MODES.map((mode) => ({
    label: MODE_LABELS[mode],
    value: mode,
    disabled: mode !== 'secuencial' && poolFor(mode) === 0,
  })),
);

const blocks = computed(() => {
  const list: { from: number; to: number }[] = [];
  for (let from = 1; from <= questionStore.total; from += BLOCK_SIZE) {
    list.push({ from, to: Math.min(from + BLOCK_SIZE - 1, questionStore.total) });
  }
  return list;
});

const countPresets = computed(() => {
  const presets = [10, 20, 50, 100].filter((n) => n < poolSize.value);
  return [...presets, poolSize.value];
});

const selectionSize = computed(() =>
  config.mode === 'secuencial' ? range.value[1] - range.value[0] + 1 : Math.min(config.count, poolSize.value),
);

const emptyMessage = computed(() => {
  switch (config.mode) {
    case 'falladas':
      return '¡No tienes preguntas falladas pendientes de repasar!';
    case 'marcadas':
      return 'Aún no has marcado preguntas. Usa la estrella durante un test o en el banco.';
    case 'pendientes':
      return 'Ya has visto todas las preguntas. ¡Enhorabuena!';
    default:
      return 'No hay preguntas disponibles.';
  }
});

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    config.mode = props.mode;
    const from = props.from ?? 1;
    const to = props.to ?? Math.min(from + BLOCK_SIZE - 1, questionStore.total);
    range.value = [from, to];
  },
  { immediate: true },
);

watch(poolSize, (size) => {
  if (config.count > size) config.count = Math.max(1, size);
  if (config.count < 1) config.count = Math.min(20, size);
});

async function startQuiz() {
  if (quizStore.isRunning) {
    try {
      await ElMessageBox.confirm(
        'Tienes un test sin terminar. Si empiezas uno nuevo se descartará.',
        '¿Empezar un test nuevo?',
        { confirmButtonText: 'Empezar nuevo', cancelButtonText: 'Cancelar', type: 'warning' },
      );
    } catch {
      return;
    }
  }
  const finalConfig: QuizConfig = { ...config, from: range.value[0], to: range.value[1] };
  const list = buildQuiz.execute(questionStore.questions, progressStore.progress, finalConfig);
  if (!list.length) return;
  quizStore.start(finalConfig, list);
  emit('update:modelValue', false);
  router.push('/test');
}
</script>

<style scoped>
.dialog-head {
  display: flex;
  gap: 14px;
  align-items: center;
}

.dialog-head h3 {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
}

.dialog-head p {
  margin: 2px 0 0;
  font-size: 13px;
  color: var(--text-2);
}

.dialog-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 22px;
}

.setup-body {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.field label {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-weight: 700;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-2);
  margin-bottom: 10px;
}

.hint {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  color: var(--brand);
}

.mode-segmented {
  padding: 4px;
}

.count-row {
  display: flex;
  align-items: center;
  gap: 18px;
}

.count-slider {
  flex: 1;
  padding-left: 8px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.chip {
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text-2);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s;
}

.chip:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.chip.active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.timer-group {
  display: flex;
}

.feedback-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.feedback-card {
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  border-radius: 14px;
  border: 1.5px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
  transition: all 0.15s;
}

.feedback-card:hover {
  border-color: var(--el-color-primary-light-5);
}

.feedback-card.active {
  border-color: var(--brand);
  background: var(--brand-softer);
  box-shadow: 0 0 0 3px var(--brand-soft);
}

.feedback-card strong {
  font-size: 14.5px;
}

.feedback-card span {
  font-size: 12.5px;
  color: var(--text-2);
  line-height: 1.4;
}

.fc-icon {
  font-size: 20px;
  color: var(--brand);
  margin-bottom: 4px;
}

.dialog-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}

@media (max-width: 560px) {
  .feedback-cards {
    grid-template-columns: 1fr;
  }

  .mode-segmented {
    width: 100%;
  }

  .count-row {
    gap: 12px;
  }

  .count-row :deep(.el-input-number) {
    width: 110px;
  }

  .timer-group {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
  }

  .timer-group :deep(.el-radio-button__inner) {
    width: 100%;
    border-radius: 0 !important;
    border-left: var(--el-border);
  }

  .timer-group :deep(.el-radio-button:first-child .el-radio-button__inner) {
    border-top-left-radius: var(--el-border-radius-base) !important;
  }

  .timer-group :deep(.el-radio-button:nth-child(2) .el-radio-button__inner) {
    border-top-right-radius: var(--el-border-radius-base) !important;
  }

  .timer-group :deep(.el-radio-button:nth-last-child(2) .el-radio-button__inner) {
    border-bottom-left-radius: var(--el-border-radius-base) !important;
  }

  .timer-group :deep(.el-radio-button:last-child .el-radio-button__inner) {
    border-bottom-right-radius: var(--el-border-radius-base) !important;
  }

  .dialog-head p {
    display: none;
  }

  .dialog-foot {
    flex-direction: column;
    align-items: stretch;
  }

  .dialog-foot > div {
    display: flex;
  }

  .dialog-foot .el-button {
    flex: 1;
  }
}
</style>
