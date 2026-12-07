<template>
  <AppLayout v-if="!route.meta.noLayout">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </AppLayout>

  <RouterView v-else />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from './core_vue/Shared/AppLayout.vue';
import { useTheme } from './core_vue/Shared/useTheme';
import { useQuestionStore } from './stores/useQuestionStore';

const route = useRoute();
useTheme();

onMounted(() => {
  useQuestionStore().load();
});
</script>
