<template>
  <div class="timer" :class="{ urgent: seconds <= 10 && seconds > 0 && !paused, done: seconds === 0, paused }"
    :title="paused ? 'Temporizador detenido' : 'Tiempo restante'">
    <svg viewBox="0 0 44 44">
      <circle cx="22" cy="22" r="19" class="track" />
      <circle cx="22" cy="22" r="19" class="bar" :stroke-dasharray="`${arc} ${CIRC}`" />
    </svg>
    <span class="value">{{ seconds }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ seconds: number; total: number; paused: boolean }>();

const CIRC = 2 * Math.PI * 19;
const arc = computed(() => (props.total ? (props.seconds / props.total) * CIRC : 0));
</script>

<style scoped>
.timer {
  position: relative;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
}

svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

circle {
  fill: none;
  stroke-width: 4;
}

.track {
  stroke: var(--border);
}

.bar {
  stroke: var(--brand);
  stroke-linecap: round;
  transition: stroke-dasharray 1s linear, stroke 0.3s;
}

.value {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

.paused .bar {
  stroke: var(--muted);
}

.paused .value {
  color: var(--text-2);
}

.urgent {
  animation: beat 1s ease-in-out infinite;
}

.urgent .bar {
  stroke: var(--ko);
}

.urgent .value,
.done .value {
  color: var(--ko);
}

@keyframes beat {
  50% {
    transform: scale(1.08);
  }
}
</style>
