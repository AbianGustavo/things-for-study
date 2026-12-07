<template>
  <div class="bank">
    <div class="bank-head">
      <div>
        <h1>Banco de preguntas</h1>
        <p>Consulta, busca y marca las {{ questionStore.total }} preguntas. Practica cualquier selección con un clic.</p>
      </div>
      <el-button type="primary" size="large" :disabled="!filtered.length" @click="practiceSelection">
        <template #icon>
          <IEpVideoPlay />
        </template>
        Practicar {{ filtered.length }} {{ filtered.length === 1 ? 'pregunta' : 'preguntas' }}
      </el-button>
    </div>

    <div class="toolbar card">
      <el-input v-model="search" size="large" clearable placeholder="Buscar en preguntas y respuestas…" class="search">
        <template #prefix>
          <IEpSearch />
        </template>
      </el-input>
      <el-segmented v-model="filter" :options="filterOptions" class="filter" />
      <label class="show-answers">
        <el-switch v-model="showAnswers" />
        Mostrar respuestas
      </label>
    </div>

    <el-skeleton v-if="!questionStore.total" :rows="8" animated />

    <template v-else>
      <div v-if="!filtered.length" class="empty card">
        <IEpSearch class="empty-icon" />
        <p>No hay preguntas que coincidan con la búsqueda.</p>
      </div>

      <div class="list">
        <article v-for="q in pageItems" :key="q.id" class="item card">
          <header class="item-top">
            <span class="item-id">#{{ q.id }}</span>
            <span class="status" :class="progressStore.statusFor(q.id)">{{ STATUS_LABEL[progressStore.statusFor(q.id)] }}</span>
            <span v-if="progressStore.get(q.id)?.attempts" class="attempts">
              {{ progressStore.get(q.id)!.correct }}/{{ progressStore.get(q.id)!.attempts }} aciertos
            </span>
            <button type="button" class="flag-btn" :class="{ active: progressStore.isFlagged(q.id) }"
              :aria-label="progressStore.isFlagged(q.id) ? 'Quitar marca' : 'Marcar para repasar'"
              @click="progressStore.toggleFlag(q.id)">
              <IEpStarFilled v-if="progressStore.isFlagged(q.id)" />
              <IEpStar v-else />
            </button>
          </header>

          <p class="item-q">{{ q.text }}</p>

          <ul class="item-options">
            <li v-for="(option, i) in q.options" :key="i" :class="{ correct: isRevealed(q.id) && i === q.correctIndex }">
              <span class="letter">{{ letterFor(i) }}</span>
              <span>{{ option }}</span>
            </li>
          </ul>

          <el-button v-if="!showAnswers" text size="small" class="reveal-btn" @click="toggleReveal(q.id)">
            <template #icon>
              <IEpHide v-if="revealed.has(q.id)" />
              <IEpView v-else />
            </template>
            {{ revealed.has(q.id) ? 'Ocultar respuesta' : 'Ver respuesta' }}
          </el-button>
        </article>
      </div>

      <el-pagination v-if="filtered.length > PAGE_SIZE" v-model:current-page="page" class="pagination" background
        layout="prev, pager, next" :page-size="PAGE_SIZE" :total="filtered.length" :pager-count="5" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { refDebounced } from '@vueuse/core';
import { letterFor } from '../../core/Question/Domain/Question';
import type { QuestionStatus } from '../../core/Progress/Domain/Progress';
import { defaultConfig } from '../../core/Quiz/Domain/QuizConfig';
import { normalizeText, shuffle } from '../../core/Shared/Domain/Format';
import { useQuestionStore } from '../../stores/useQuestionStore';
import { useProgressStore } from '../../stores/useProgressStore';
import { useQuizStore } from '../../stores/useQuizStore';

type Filter = 'all' | QuestionStatus | 'flagged'

const PAGE_SIZE = 20;
const STATUS_LABEL: Record<QuestionStatus, string> = { pending: 'Sin ver', correct: 'Acertada', wrong: 'Fallada' };

const router = useRouter();
const questionStore = useQuestionStore();
const progressStore = useProgressStore();
const quizStore = useQuizStore();

const search = ref('');
const debouncedSearch = refDebounced(search, 200);
const filter = ref<Filter>('all');
const showAnswers = ref(false);
const revealed = reactive(new Set<number>());
const page = ref(1);

const index = computed(() =>
  questionStore.questions.map((q) => ({ q, haystack: normalizeText(`${q.id} ${q.text} ${q.options.join(' ')}`) })),
);

const filtered = computed(() => {
  const term = normalizeText(debouncedSearch.value.trim());
  return index.value
    .filter(({ q, haystack }) => {
      if (term && !haystack.includes(term)) return false;
      if (filter.value === 'flagged') return progressStore.isFlagged(q.id);
      if (filter.value !== 'all') return progressStore.statusFor(q.id) === filter.value;
      return true;
    })
    .map(({ q }) => q);
});

const pageItems = computed(() => filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));

const filterOptions = computed(() => [
  { label: 'Todas', value: 'all' },
  { label: 'Sin ver', value: 'pending' },
  { label: 'Falladas', value: 'wrong' },
  { label: 'Acertadas', value: 'correct' },
  { label: 'Marcadas', value: 'flagged' },
]);

watch([debouncedSearch, filter], () => (page.value = 1));
watch(page, () => window.scrollTo({ top: 0, behavior: 'smooth' }));

const isRevealed = (id: number) => showAnswers.value || revealed.has(id);

function toggleReveal(id: number) {
  if (revealed.has(id)) revealed.delete(id);
  else revealed.add(id);
}

async function practiceSelection() {
  if (quizStore.isRunning) {
    try {
      await ElMessageBox.confirm('Tienes un test sin terminar. Si empiezas uno nuevo se descartará.', '¿Empezar un test nuevo?', {
        confirmButtonText: 'Empezar nuevo',
        cancelButtonText: 'Cancelar',
        type: 'warning',
      });
    } catch {
      return;
    }
  }
  const list = shuffle(filtered.value);
  quizStore.start({ ...defaultConfig(), mode: 'personalizado', count: list.length }, list);
  router.push('/test');
}
</script>

<style scoped>
.bank {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.bank-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}

.bank-head h1 {
  margin: 0;
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  letter-spacing: -0.03em;
}

.bank-head p {
  margin: 6px 0 0;
  color: var(--text-2);
}

.toolbar {
  position: sticky;
  top: 80px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 12px;
}

.search {
  flex: 1;
  min-width: 220px;
}

.show-answers {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
  cursor: pointer;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item {
  padding: 18px 20px;
  transition: box-shadow 0.15s;
}

.item:hover {
  box-shadow: var(--shadow-md);
}

.item-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.item-id {
  font-weight: 800;
  color: var(--brand);
  font-size: 14px;
}

.status {
  font-size: 11.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text-2);
}

.status.correct {
  background: var(--ok-bg);
  color: var(--ok);
}

.status.wrong {
  background: var(--ko-bg);
  color: var(--ko);
}

.attempts {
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

.item-q {
  margin: 12px 0;
  font-weight: 600;
  line-height: 1.5;
}

.item-options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

.item-options li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 7px 10px;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.45;
  color: var(--text-2);
  transition: background 0.2s;
}

.item-options li.correct {
  background: var(--ok-bg);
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

.reveal-btn {
  margin-top: 8px;
}

.pagination {
  justify-content: center;
}

.empty {
  text-align: center;
  padding: 36px;
  color: var(--text-2);
}

.empty-icon {
  font-size: 32px;
  color: var(--muted);
}

@media (max-width: 720px) {
  .toolbar {
    position: static;
  }

  .filter {
    width: 100%;
    overflow-x: auto;
  }

  .bank-head > .el-button {
    width: 100%;
  }

  .item {
    padding: 14px;
  }
}
</style>
