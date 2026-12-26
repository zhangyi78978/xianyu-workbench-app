import { createRouter, createWebHashHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import AccountsView from '../views/AccountsView.vue';
import ProductsView from '../views/ProductsView.vue';
import TasksView from '../views/TasksView.vue';
import MessagesView from '../views/MessagesView.vue';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/home' },
    { path: '/home', name: 'home', component: HomeView },
    { path: '/accounts', name: 'accounts', component: AccountsView },
    { path: '/products', name: 'products', component: ProductsView },
    { path: '/tasks', name: 'tasks', component: TasksView },
    { path: '/messages', name: 'messages', component: MessagesView }
  ]
});

export default router;
