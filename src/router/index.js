import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Chat from '../views/Chat.vue'
import Register from '../views/Register.vue'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: Login },
  { path: '/chat', component: Chat },
  { path: '/register', component: Register }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫：未登录不能访问聊天页
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if(to.path === '/chat' && !token) {
    next('/login')
  } else {
    next()
  }
})

export default router