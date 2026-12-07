<template>
  <button type="button" class="option" :class="`option--${state}`" :disabled="disabled" :aria-pressed="state === 'selected'"
    @click="emit('select')">
    <span class="letter">{{ letter }}</span>
    <span class="text">{{ text }}</span>
    <span class="status" aria-hidden="true">
      <IEpCheck v-if="state === 'correct'" />
      <IEpClose v-else-if="state === 'wrong'" />
    </span>
  </button>
</template>

<script setup lang="ts">
export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'

defineProps<{
  letter: string
  text: string
  state: OptionState
  disabled: boolean
}>();
const emit = defineEmits<{ select: [] }>();
</script>

<style scoped>
.option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  text-align: left;
  font: inherit;
  font-size: 15.5px;
  line-height: 1.5;
  color: var(--text);
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: 14px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, transform 0.15s, box-shadow 0.15s, opacity 0.2s;
}

.option:not(:disabled):hover {
  border-color: var(--el-color-primary-light-5);
  background: var(--brand-softer);
  transform: translateX(3px);
}

.option:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

.option:disabled {
  cursor: default;
}

.letter {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 10px;
  font-weight: 800;
  font-size: 14px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-2);
  transition: all 0.15s;
}

.text {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.status {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 15px;
}

.option:not(:disabled):hover .letter {
  border-color: var(--brand);
  color: var(--brand);
}

.option--selected {
  border-color: var(--brand);
  background: var(--brand-softer);
  box-shadow: 0 0 0 3px var(--brand-soft);
}

.option--selected .letter {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.option--correct {
  border-color: var(--ok);
  background: var(--ok-bg);
  animation: pop 0.35s ease;
}

.option--correct .letter {
  background: var(--ok);
  border-color: var(--ok);
  color: #fff;
}

.option--correct .status {
  background: var(--ok);
  color: #fff;
}

.option--wrong {
  border-color: var(--ko);
  background: var(--ko-bg);
  animation: shake 0.4s ease;
}

.option--wrong .letter {
  background: var(--ko);
  border-color: var(--ko);
  color: #fff;
}

.option--wrong .status {
  background: var(--ko);
  color: #fff;
}

.option--dim {
  opacity: 0.55;
}

@keyframes pop {
  50% {
    transform: scale(1.015);
  }
}

@keyframes shake {
  20%,
  60% {
    transform: translateX(-4px);
  }

  40%,
  80% {
    transform: translateX(4px);
  }
}

@media (max-width: 560px) {
  .option {
    font-size: 14.5px;
    padding: 12px;
    gap: 10px;
  }

  .letter {
    width: 30px;
    height: 30px;
  }
}
</style>
