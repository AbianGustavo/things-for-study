import { createRouter, createWebHashHistory } from 'vue-router';

const HomeView = () => import('../core_vue/Home/HomeView.vue');
const QuizView = () => import('../core_vue/Quiz/QuizView.vue');
const ResultView = () => import('../core_vue/Result/ResultView.vue');
const BankView = () => import('../core_vue/Bank/BankView.vue');

declare module 'vue-router' {
  interface RouteMeta {
    noLayout?: boolean
    title?: string
  }
}

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', redirect: '/inicio' },
    { path: '/inicio', name: 'home', component: HomeView, meta: { title: 'Inicio' } },
    { path: '/banco', name: 'bank', component: BankView, meta: { title: 'Banco de preguntas' } },
    { path: '/test', name: 'quiz', component: QuizView, meta: { noLayout: true, title: 'Test' } },
    { path: '/resultado', name: 'result', component: ResultView, meta: { title: 'Resultado' } },
    { path: '/:pathMatch(.*)*', redirect: '/inicio' },
  ],
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Things for Study` : 'Things for Study';
});

export default router;
