<template>
  <div class="temario">
    <div class="legend">
      <span><i class="dot pending" /> Sin ver</span>
      <span><i class="dot correct" /> Acertada</span>
      <span><i class="dot wrong" /> Fallada</span>
      <span><i class="dot flagged" /> Marcada</span>
    </div>

    <div class="blocks">
      <div v-for="block in blocks" :key="block.from" class="block">
        <button type="button" class="block-head" :title="`Practicar preguntas ${block.from}–${block.to}`"
          @click="emit('pick', block.from, block.to)">
          <span class="block-range">{{ block.from }}–{{ block.to }}</span>
          <span class="block-pct">{{ block.seenPct }}%</span>
        </button>
        <div class="block-bar">
          <span class="bar-correct" :style="{ width: block.correctPct + '%' }" />
          <span class="bar-wrong" :style="{ width: block.wrongPct + '%' }" />
        </div>
        <div class="cells">
          <button v-for="cell in block.cells" :key="cell.id" type="button" class="cell" :class="[cell.status, { flagged: cell.flagged }]"
            :title="`Pregunta ${cell.id} · ${STATUS_LABEL[cell.status]}${cell.flagged ? ' · Marcada' : ''}`"
            @click="emit('pick', cell.id, block.to)" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { QuestionStatus } from '../../core/Progress/Domain/Progress';
import { useQuestionStore } from '../../stores/useQuestionStore';
import { useProgressStore } from '../../stores/useProgressStore';

const emit = defineEmits<{ pick: [from: number, to: number] }>();

const BLOCK_SIZE = 25;
const STATUS_LABEL: Record<QuestionStatus, string> = { pending: 'Sin ver', correct: 'Acertada', wrong: 'Fallada' };

const questionStore = useQuestionStore();
const progressStore = useProgressStore();

const blocks = computed(() => {
  const ids = questionStore.questions.map((q) => q.id);
  const result = [];
  for (let i = 0; i < ids.length; i += BLOCK_SIZE) {
    const cells = ids.slice(i, i + BLOCK_SIZE).map((id) => ({
      id,
      status: progressStore.statusFor(id),
      flagged: progressStore.isFlagged(id),
    }));
    const size = cells.length;
    const correct = cells.filter((c) => c.status === 'correct').length;
    const wrong = cells.filter((c) => c.status === 'wrong').length;
    result.push({
      from: cells[0].id,
      to: cells[size - 1].id,
      cells,
      seenPct: Math.round(((correct + wrong) / size) * 100),
      correctPct: (correct / size) * 100,
      wrongPct: (wrong / size) * 100,
    });
  }
  return result;
});
</script>

<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 12.5px;
  color: var(--text-2);
  font-weight: 500;
  margin-bottom: 16px;
}

.legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  display: inline-block;
}

.blocks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 14px;
}

.block {
  padding: 12px;
  border-radius: 14px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.block-head {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  color: var(--text);
  cursor: pointer;
}

.block-head:hover .block-range {
  color: var(--brand);
}

.block-range {
  font-weight: 700;
  font-size: 13px;
  transition: color 0.15s;
}

.block-pct {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
}

.block-bar {
  display: flex;
  height: 4px;
  border-radius: 4px;
  background: var(--border);
  overflow: hidden;
  margin: 8px 0 10px;
}

.bar-correct {
  background: var(--ok);
}

.bar-wrong {
  background: var(--ko);
}

.cells {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
}

.cell {
  aspect-ratio: 1;
  border: 0;
  padding: 0;
  border-radius: 5px;
  cursor: pointer;
  position: relative;
  transition: transform 0.12s;
}

.cell:hover {
  transform: scale(1.18);
  z-index: 1;
}

.cell:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 1px;
}

.pending,
.cell.pending {
  background: var(--border);
}

.correct,
.cell.correct {
  background: var(--ok);
}

.wrong,
.cell.wrong {
  background: var(--ko);
}

.dot.flagged {
  background: transparent;
  box-shadow: inset 0 0 0 2px var(--flag);
}

.cell.flagged {
  box-shadow: inset 0 0 0 2px var(--flag);
}

@media (max-width: 720px) {
  .blocks {
    grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
    gap: 10px;
  }

  .block {
    padding: 10px;
  }

  .legend {
    gap: 8px 14px;
  }
}
</style>
