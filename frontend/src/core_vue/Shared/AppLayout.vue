<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-inner">
        <RouterLink to="/inicio" class="brand">
          <img src="../../assets/logo.svg" alt="" class="brand-mark" width="38" height="38" />
          <span class="brand-text">
            <strong>Things for Study</strong>
          </span>
        </RouterLink>

        <nav class="nav">
          <RouterLink to="/inicio" class="nav-link">
            <IEpHouse />
            <span>Inicio</span>
          </RouterLink>
          <RouterLink to="/banco" class="nav-link">
            <IEpCollection />
            <span>Banco</span>
          </RouterLink>
          <RouterLink v-if="quizStore.isRunning" to="/test" class="nav-link nav-link--live">
            <span class="live-dot" />
            <span>Test en curso</span>
          </RouterLink>
        </nav>

        <ThemeToggle />
      </div>
    </header>

    <main class="app-main">
      <slot />
    </main>

    <footer class="app-footer">
      Tu progreso se guarda en este navegador.
    </footer>
  </div>
</template>

<script setup lang="ts">
import ThemeToggle from './ThemeToggle.vue';
import { useQuizStore } from '../../stores/useQuizStore';

const quizStore = useQuizStore();
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: color-mix(in srgb, var(--surface) 82%, transparent);
  backdrop-filter: saturate(160%) blur(12px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  max-width: 1240px;
  margin: 0 auto;
  height: 68px;
  padding: 0 max(clamp(16px, 3vw, 32px), env(safe-area-inset-right)) 0 max(clamp(16px, 3vw, 32px), env(safe-area-inset-left));
  display: flex;
  align-items: center;
  gap: 24px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: var(--text);
}

.brand-mark {
  border-radius: 11px;
  box-shadow: var(--shadow-brand);
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-text strong {
  white-space: nowrap;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.brand-text small {
  font-size: 11.5px;
  color: var(--text-2);
  font-weight: 500;
}

.nav {
  flex: 1;
  display: flex;
  gap: 4px;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 10px;
  color: var(--text-2);
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
  transition: background 0.2s, color 0.2s;
}

.nav-link:hover {
  background: var(--surface-2);
  color: var(--text);
}

.nav-link.router-link-active {
  background: var(--brand-soft);
  color: var(--brand);
}

.nav-link--live {
  color: var(--brand);
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand);
  box-shadow: 0 0 0 0 rgba(202, 22, 25, 0.6);
  animation: pulse 1.6s infinite;
}

@keyframes pulse {
  70% {
    box-shadow: 0 0 0 8px rgba(202, 22, 25, 0);
  }

  100% {
    box-shadow: 0 0 0 0 rgba(202, 22, 25, 0);
  }
}

.app-main {
  flex: 1;
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 28px clamp(16px, 3vw, 32px) 40px;
}

.app-footer {
  text-align: center;
  font-size: 12px;
  color: var(--muted);
  padding: 0 16px calc(24px + env(safe-area-inset-bottom));
}

@media (max-width: 720px) {
  .brand-text small {
    display: none;
  }

  .header-inner {
    gap: 12px;
  }

  .nav-link {
    padding: 9px 10px;
  }

  .nav-link span:not(.live-dot) {
    display: none;
  }

  .app-main {
    padding-top: 18px;
  }
}

@media (max-width: 400px) {
  .brand-text {
    display: none;
  }

  .nav {
    justify-content: center;
  }
}
</style>
