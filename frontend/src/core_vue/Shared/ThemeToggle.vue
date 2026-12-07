<template>
  <el-tooltip :content="isDark ? 'Modo claro' : 'Modo oscuro'" placement="bottom" :disabled="isTouch">
    <button class="theme-toggle" type="button" :aria-label="isDark ? 'Activar modo claro' : 'Activar modo oscuro'"
      @click="toggleDark()">
      <Transition name="spin" mode="out-in">
        <IEpSunny v-if="isDark" key="sun" />
        <IEpMoon v-else key="moon" />
      </Transition>
    </button>
  </el-tooltip>
</template>

<script setup lang="ts">
import { useTheme } from './useTheme';
import { useIsTouch } from './useDevice';

const isTouch = useIsTouch();

const { isDark, toggleDark } = useTheme();
</script>

<style scoped>
.theme-toggle {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font-size: 18px;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.theme-toggle:hover {
  color: var(--brand);
  border-color: var(--brand);
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

.spin-enter-active,
.spin-leave-active {
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.spin-enter-from {
  transform: rotate(-90deg) scale(0.6);
  opacity: 0;
}

.spin-leave-to {
  transform: rotate(90deg) scale(0.6);
  opacity: 0;
}
</style>
