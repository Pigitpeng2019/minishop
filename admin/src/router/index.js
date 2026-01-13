import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import Products from '../views/Products.vue'
import Orders from '../views/Orders.vue'
import Users from '../views/Users.vue'
import Coupons from '../views/Coupons.vue'
import Banners from '../views/Banners.vue'
import Refunds from '../views/Refunds.vue'
import Categories from '../views/Categories.vue'
import ShippingTemplates from '../views/ShippingTemplates.vue'
import Login from '../views/Login.vue'

const routes = [
  {
    path: '/login',
    component: Login,
    meta: { title: '登录', requiresAuth: false }
  },
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    component: Dashboard,
    meta: { title: '数据概览', requiresAuth: true }
  },
  {
    path: '/products',
    component: Products,
    meta: { title: '商品管理', requiresAuth: true }
  },
  {
    path: '/orders',
    component: Orders,
    meta: { title: '订单管理', requiresAuth: true }
  },
  {
    path: '/users',
    component: Users,
    meta: { title: '用户管理', requiresAuth: true }
  },
  {
    path: '/coupons',
    component: Coupons,
    meta: { title: '优惠券管理', requiresAuth: true }
  },
  {
    path: '/banners',
    component: Banners,
    meta: { title: '轮播图管理', requiresAuth: true }
  },
  {
    path: '/refunds',
    component: Refunds,
    meta: { title: '退款/售后管理', requiresAuth: true }
  },
  {
    path: '/categories',
    component: Categories,
    meta: { title: '商品分类管理', requiresAuth: true }
  },
  {
    path: '/shipping-templates',
    component: ShippingTemplates,
    meta: { title: '运费模板管理', requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('admin_token')
  
  // 如果访问登录页且已登录，跳转到首页
  if (to.path === '/login' && token) {
    next('/dashboard')
    return
  }
  
  // 如果需要认证但未登录，跳转到登录页
  if (to.meta.requiresAuth && !token) {
    next('/login')
    return
  }
  
  next()
})

export default router
