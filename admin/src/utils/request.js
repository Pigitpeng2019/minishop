import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: 'http://localhost:3000/api',
  timeout: 30000
})

// 请求拦截器
request.interceptors.request.use(
  config => {
    console.log('发送请求:', config.method?.toUpperCase(), config.url)
    // 从localStorage获取token
    const token = localStorage.getItem('admin_token')
    console.log('Token状态:', token ? `已存在(${token.substring(0, 20)}...)` : '不存在')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
      console.log('已添加Authorization头')
    } else {
      console.warn('⚠️ 未找到token，请求可能失败')
    }
    return config
  },
  error => {
    console.error('请求拦截器错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  response => {
    const res = response.data
    console.log('API响应:', res)

    // 检查后端返回的 success 字段
    if (res.success === false) {
      // 登录接口的错误不在这里显示，由登录页面自己处理
      const isLoginRequest = response.config.url?.includes('/auth/password-login')
      if (!isLoginRequest) {
        ElMessage.error(res.message || '请求失败')
      }
      // 如果返回了401错误码，清除token并跳转到登录页
      if (res.code === 401) {
        console.error('401未授权，清除token')
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_user')
        // 使用router跳转而不是window.location，避免与路由守卫冲突
        const currentPath = window.location.pathname
        if (currentPath !== '/login') {
          // 延迟跳转，让当前请求完成
          setTimeout(() => {
            if (window.location.pathname !== '/login') {
              window.location.href = '/login'
            }
          }, 100)
        }
      }
      return Promise.reject(new Error(res.message || '请求失败'))
    }

    return res
  },
  error => {
    console.error('请求错误:', error)
    console.error('错误响应:', error.response?.data)

    // 处理401未授权错误
    if (error.response && error.response.status === 401) {
      console.error('401未授权错误，清除token')
      console.error('错误详情:', error.response.data)
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_user')
      // 延迟跳转，避免在路由守卫中重复跳转
      setTimeout(() => {
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }, 100)
    }

    // 登录接口的错误不在这里显示，由登录页面自己处理
    const isLoginRequest = error.config?.url?.includes('/auth/password-login')
    if (!isLoginRequest) {
      ElMessage.error(error.response?.data?.message || error.message || '网络错误')
    }
    return Promise.reject(error)
  }
)

export default request
