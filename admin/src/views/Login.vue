<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h2>MiniShop</h2>
        <p>管理后台登录</p>
      </div>
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            size="large"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login-button"
            :loading="loading"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
      <div class="login-tip">
        <p>默认账号：admin / admin123</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import request from '../utils/request'

const router = useRouter()

const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  console.log('点击登录按钮')
  
  if (!loginFormRef.value) {
    console.error('loginFormRef 未初始化')
    return
  }

  console.log('开始验证表单', { username: loginForm.username, password: loginForm.password ? '***' : '' })

  try {
    const valid = await loginFormRef.value.validate()
    console.log('表单验证结果:', valid)
    
    if (!valid) {
      console.log('表单验证失败')
      return
    }

    console.log('开始发送登录请求')
    loading.value = true
    
    try {
      const res = await request.post('/auth/password-login', {
        username: loginForm.username,
        password: loginForm.password
      })

      console.log('登录响应:', res)
      console.log('success字段:', res.success)
      console.log('data字段:', res.data)
      console.log('code字段:', res.code)

      // 兼容两种判断方式
      if ((res.success === true || res.code === 0) && res.data) {
        // 保存token和用户信息
        const token = res.data.token
        const user = res.data.user
        
        console.log('登录成功，保存token:', token ? `${token.substring(0, 20)}...` : '无token')
        console.log('用户信息:', user)
        
        localStorage.setItem('admin_token', token)
        localStorage.setItem('admin_user', JSON.stringify(user))
        
        // 验证保存是否成功
        const savedToken = localStorage.getItem('admin_token')
        console.log('验证保存的token:', savedToken ? '✅ 保存成功' : '❌ 保存失败')

        ElMessage.success('登录成功')
        
        // 跳转到首页
        router.push('/dashboard')
      } else {
        console.error('登录失败:', res)
        ElMessage.error(res.message || '登录失败')
      }
    } catch (error) {
      console.error('登录请求错误:', error)
      console.error('错误详情:', error.response?.data || error.message)
      ElMessage.error(error.response?.data?.message || error.message || '登录失败，请检查用户名和密码')
    } finally {
      loading.value = false
    }
  } catch (error) {
    console.error('表单验证错误:', error)
  }
}
</script>

<style scoped>
.login-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-box {
  width: 400px;
  padding: 40px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.login-header h2 {
  font-size: 28px;
  color: #333;
  margin-bottom: 10px;
}

.login-header p {
  font-size: 14px;
  color: #999;
}

.login-form {
  margin-top: 30px;
}

.login-button {
  width: 100%;
  margin-top: 10px;
}

.login-tip {
  margin-top: 20px;
  text-align: center;
  font-size: 12px;
  color: #999;
}

.login-tip p {
  margin: 0;
}
</style>
