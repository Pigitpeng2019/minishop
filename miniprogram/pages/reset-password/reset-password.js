const request = require('../../utils/request');

Page({
  data: {
    username: '',
    phone: '',
    newPassword: '',
    confirmPassword: '',
    showPassword: false,
    showConfirmPassword: false,
    loading: false,
    pageReady: false
  },

  onLoad() {
    // 使用 nextTick 延迟初始化，避免时序问题
    wx.nextTick(() => {
      this.setData({ pageReady: true });
    });
  },

  // 输入用户名
  onUsernameInput(e) {
    this.setData({ username: e.detail.value.trim() });
  },

  // 输入手机号
  onPhoneInput(e) {
    this.setData({ phone: e.detail.value.trim() });
  },

  // 输入新密码
  onNewPasswordInput(e) {
    this.setData({ newPassword: e.detail.value });
  },

  // 输入确认密码
  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  // 切换新密码显示/隐藏
  toggleNewPassword() {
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

  // 提交重置
  async onSubmit() {
    const { username, phone, newPassword, confirmPassword } = this.data;

    // 验证用户名
    if (!username) {
      wx.showToast({
        title: '请输入用户名',
        icon: 'none'
      });
      return;
    }

    // 验证手机号
    if (!phone) {
      wx.showToast({
        title: '请输入手机号',
        icon: 'none'
      });
      return;
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }

    // 验证新密码
    if (!newPassword) {
      wx.showToast({
        title: '请输入新密码',
        icon: 'none'
      });
      return;
    }

    if (newPassword.length < 6) {
      wx.showToast({
        title: '密码至少6位',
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

    if (newPassword !== confirmPassword) {
      wx.showToast({
        title: '两次密码不一致',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });

    try {
      wx.showLoading({ title: '重置中...' });

      // 调用重置密码接口
      await request.post('/auth/reset-password', {
        username,
        phone,
        newPassword
      });

      wx.hideLoading();
      wx.showToast({
        title: '密码重置成功',
        icon: 'success',
        success: () => {
          setTimeout(() => {
            // 返回登录页
            wx.navigateBack();
          }, 1500);
        }
      });
    } catch (err) {
      console.error('重置密码失败:', err);
      wx.hideLoading();
      wx.showToast({
        title: err.message || '重置失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  }
});
