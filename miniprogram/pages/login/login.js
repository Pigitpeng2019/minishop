const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    showModal: false,
    username: 'admin',
    password: 'admin123',
    showPassword: false,
    rememberMe: true,
    loading: false
  },

  onLoad(options) {
    // 检查是否需要显示登录弹窗
    if (options.show === 'true') {
      this.setData({ showModal: true });
    }

    // 加载记住的账号密码
    this.loadRememberedAccount();
  },

  // 加载记住的账号
  loadRememberedAccount() {
    const remembered = wx.getStorageSync('remembered_account');
    if (remembered) {
      this.setData({
        username: remembered.username,
        password: remembered.password,
        rememberMe: true
      });
    }
  },

  // 输入用户名
  onUsernameInput(e) {
    this.setData({ username: e.detail.value.trim() });
  },

  // 输入密码
  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  // 切换密码显示/隐藏
  togglePassword() {
    this.setData({
      showPassword: !this.data.showPassword
    });
  },

  // 记住密码选项变化
  onRememberChange(e) {
    this.setData({
      rememberMe: e.detail.value.includes('remember')
    });
  },

  // 登录
  async onLogin() {
    const { username, password, rememberMe } = this.data;

    // 验证输入
    if (!username) {
      wx.showToast({
        title: '请输入用户名',
        icon: 'none'
      });
      return;
    }

    if (!password) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      });
      return;
    }

    if (password.length < 6) {
      wx.showToast({
        title: '密码至少6位',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });

    try {
      // 调用登录接口
      const res = await request.post('/auth/password-login', {
        username,
        password
      });

      if (res.token) {
        // 保存 token
        wx.setStorageSync('token', res.token);
        app.globalData.token = res.token;

        // 保存用户信息
        app.globalData.userInfo = res.user;

        // 记住密码
        if (rememberMe) {
          wx.setStorageSync('remembered_account', { username, password });
        } else {
          wx.removeStorageSync('remembered_account');
        }

        wx.hideLoading();
        wx.showToast({
          title: '登录成功',
          icon: 'success',
          success: () => {
            setTimeout(() => {
              // 关闭弹窗并刷新页面
              this.setData({ showModal: false });
              wx.navigateBack();
            }, 1500);
          }
        });
      }
    } catch (err) {
      console.error('登录失败:', err);
      wx.hideLoading();
      wx.showToast({
        title: err.message || '登录失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 关闭弹窗
  onClose() {
    this.setData({ showModal: false });
    wx.navigateBack();
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 阻止点击事件冒泡
  },

  // 忘记密码
  onForgotPassword() {
    wx.navigateTo({
      url: '/pages/reset-password/reset-password'
    });
  },

  // 注册
  onRegister() {
    wx.navigateTo({
      url: '/pages/register/register'
    });
  }
});
