<template>
  <div class="navigator">
    <button v-for="item in items" :key="item.index" type="button" class="nav-cell"
      :class="[item.state, { current: item.index === current, flagged: item.flagged }]"
      :aria-label="`Ir a la pregunta ${item.index + 1}`" :aria-current="item.index === current ? 'step' : undefined"
      @click="emit('go', item.index)">
      {{ item.index + 1 }}
    </button>
  </div>
</template>

<script setup lang="ts">
export type NavState = 'pending' | 'answered' | 'correct' | 'wrong'

export interface NavItem {
  index: number
  state: NavState
  flagged: boolean
}

defineProps<{ items: NavItem[]; current: number }>();
const emit = defineEmits<{ go: [index: number] }>();
</script>

<style scoped>
.navigator {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
  gap: 6px;
  max-height: 320px;
  overflow-y: auto;
  padding: 3px;
}

.nav-cell {
  position: relative;
  aspect-ratio: 1;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.nav-cell:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.nav-cell.answered {
  background: var(--brand-soft);
  border-color: var(--el-color-primary-light-7);
  color: var(--brand);
}

.nav-cell.correct {
  background: var(--ok-bg);
  border-color: var(--ok-border);
  color: var(--ok);
}

.nav-cell.wrong {
  background: var(--ko-bg);
  border-color: var(--ko-border);
  color: var(--ko);
}

.nav-cell.current {
  border-color: var(--text);
  box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--text);
  color: var(--text);
}

.nav-cell.flagged::after {
  content: '';
  position: absolute;
  top: -3px;
  right: -3px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--flag);
  border: 2px solid var(--surface);
}
</style>
