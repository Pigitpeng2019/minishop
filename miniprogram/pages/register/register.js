const request = require('../../utils/request');

Page({
  data: {
    username: '',
    password: '',
    confirmPassword: '',
    nickname: '',
    phone: '',
    showPassword: false,
    showConfirmPassword: false,
    loading: false
  },

  // 输入用户名
  onUsernameInput(e) {
    this.setData({ username: e.detail.value.trim() });
  },

  // 输入密码
  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  // 输入确认密码
  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  // 输入昵称
  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value.trim() });
  },

  // 输入手机号
  onPhoneInput(e) {
    this.setData({ phone: e.detail.value.trim() });
  },

  // 切换密码显示/隐藏
  togglePassword() {
    this.setData({
      showPassword: !this.data.showPassword
    });
  },

  // 切换确认密码显示/隐藏
  toggleConfirmPassword() {
    this.setData({
      showConfirmPassword: !this.data.showConfirmPassword
    });
  },

  // 跳转登录
  goToLogin() {
    wx.navigateBack();
  },

  // 提交注册
  async onSubmit() {
    const { username, password, confirmPassword, nickname, phone } = this.data;

    // 验证用户名
    if (!username) {
      wx.showToast({
        title: '请输入用户名',
        icon: 'none'
      });
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      wx.showToast({
        title: '用户名必须是3-20位字母、数字或下划线',
        icon: 'none'
      });
      return;
    }

    // 验证密码
    if (!password) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      });
      return;
    }

    if (password.length < 6) {
      wx.showToast({
        title: '密码长度至少6位',
        icon: 'none'
      });
      return;
    }

    // 验证确认密码
    if (!confirmPassword) {
      wx.showToast({
        title: '请再次输入密码',
        icon: 'none'
      });
      return;
    }

    if (password !== confirmPassword) {
      wx.showToast({
        title: '两次密码不一致',
        icon: 'none'
      });
      return;
    }

    // 验证手机号（如果填写）
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });

    try {
      wx.showLoading({ title: '注册中...' });

      // 调用注册接口
      const res = await request.post('/auth/register', {
        username,
        password,
        nickname: nickname || username,
        phone: phone || ''
      });

      if (res.token) {
        // 保存 token
        wx.setStorageSync('token', res.token);
        const app = getApp();
        app.globalData.token = res.token;

        // 保存用户信息
        app.globalData.userInfo = res.user;

        wx.hideLoading();
        wx.showToast({
          title: '注册成功',
          icon: 'success',
          success: () => {
            setTimeout(() => {
              // 返回登录页或跳转到首页
              wx.navigateBack();
            }, 1500);
          }
        });
      }
    } catch (err) {
      console.error('注册失败:', err);
      wx.hideLoading();
      wx.showToast({
        title: err.message || '注册失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  }
});
