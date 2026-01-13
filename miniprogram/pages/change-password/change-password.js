const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
    showOldPassword: false,
    showNewPassword: false,
    showConfirmPassword: false,
    loading: false,
    pageReady: false
  },

  onLoad() {
    // 检查登录
    if (!app.checkLogin()) {
      this.setData({ pageReady: false });
      return;
    }
    
    // 使用 nextTick 延迟初始化，避免时序问题
    wx.nextTick(() => {
      this.setData({ pageReady: true });
    });
  },

  // 输入旧密码
  onOldPasswordInput(e) {
    this.setData({ oldPassword: e.detail.value });
  },

  // 输入新密码
  onNewPasswordInput(e) {
    this.setData({ newPassword: e.detail.value });
  },

  // 输入确认密码
  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  // 切换旧密码显示/隐藏
  toggleOldPassword() {
    this.setData({
      showOldPassword: !this.data.showOldPassword
    });
  },

  // 切换新密码显示/隐藏
  toggleNewPassword() {
    this.setData({
      showNewPassword: !this.data.showNewPassword
    });
  },

  // 切换确认密码显示/隐藏
  toggleConfirmPassword() {
    this.setData({
      showConfirmPassword: !this.data.showConfirmPassword
    });
  },

  // 提交修改
  async onSubmit() {
    const { oldPassword, newPassword, confirmPassword } = this.data;

    // 验证旧密码
    if (!oldPassword) {
      wx.showToast({
        title: '请输入旧密码',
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
        title: '新密码至少6位',
        icon: 'none'
      });
      return;
    }

    if (oldPassword === newPassword) {
      wx.showToast({
        title: '新密码不能与旧密码相同',
        icon: 'none'
      });
      return;
    }

    // 验证确认密码
    if (!confirmPassword) {
      wx.showToast({
        title: '请再次输入新密码',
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
      wx.showLoading({ title: '修改中...' });

      // 调用修改密码接口
      await request.post('/auth/change-password', {
        oldPassword,
        newPassword
      });

      wx.hideLoading();
      wx.showToast({
        title: '密码修改成功',
        icon: 'success',
        success: () => {
          setTimeout(() => {
            // 清空密码
            this.setData({
              oldPassword: '',
              newPassword: '',
              confirmPassword: ''
            });
            // 返回上一页
            wx.navigateBack();
          }, 1500);
        }
      });
    } catch (err) {
      console.error('修改密码失败:', err);
      wx.hideLoading();
      wx.showToast({
        title: err.message || '修改失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  }
});
