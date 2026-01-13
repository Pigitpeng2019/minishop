const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    userInfo: {}
  },

  onShow() {
    this.loadUserInfo();
  },

  // 加载用户信息
  async loadUserInfo() {
    if (!app.globalData.token) {
      console.log('没有token，跳过加载用户信息');
      return;
    }

    try {
      console.log('开始获取用户信息，当前token:', app.globalData.token);
      const res = await request.get('/user/info');
      console.log('获取到用户信息:', res);

      // 确保数据格式正确
      if (res && res.id) {
        this.setData({ userInfo: res });
        app.globalData.userInfo = res;
        console.log('用户信息已更新到页面数据:', res);
        console.log('页面 data.userInfo:', this.data.userInfo);
      } else {
        console.error('用户信息格式不正确:', res);
        throw new Error('用户信息格式不正确');
      }
    } catch (err) {
      console.error('获取用户信息失败，错误详情:', err);
      throw err; // 抛出错误，让上层处理
    }
  },

  // 登录
  handleLogin() {
    if (app.globalData.token && this.data.userInfo.id) {
      // 已登录，显示提示
      wx.showToast({
        title: '已登录',
        icon: 'none'
      });
    } else {
      // 未登录，跳转到登录页面
      wx.navigateTo({
        url: '/pages/login/login?show=true'
      });
    }
  },

  // 点击用户信息区域
  handleUserInfo() {
    if (app.globalData.token && this.data.userInfo.id) {
      // 已登录，跳转到个人信息编辑页面
      wx.navigateTo({
        url: '/pages/profile/profile'
      });
    } else {
      // 未登录，跳转到登录页面
      wx.navigateTo({
        url: '/pages/login/login?show=true'
      });
    }
  },

  // 跳转个人信息
  goProfile() {
    if (!app.checkLogin()) return;
    wx.navigateTo({
      url: '/pages/profile/profile'
    });
  },

  // 跳转订单
  goOrders(e) {
    if (!app.checkLogin()) return;
    const status = e.currentTarget.dataset.status;
    console.log('跳转订单:====', status);
    if (status !== undefined) {
      wx.navigateTo({
        url: `/pages/orders/orders?status=${status}`
      });
    } else {
      wx.navigateTo({
        url: '/pages/orders/orders'
      });
    }
  },

  // 跳转地址
  goAddress() {
    if (!app.checkLogin()) return;
    wx.navigateTo({
      url: '/pages/address/address'
    });
  },

  // 跳转优惠券
  goCoupons() {
    if (!app.checkLogin()) return;
    wx.navigateTo({
      url: '/pages/coupons/coupons'
    });
  },

  // 跳转修改密码
  goChangePassword() {
    if (!app.checkLogin()) return;
    wx.navigateTo({
      url: '/pages/change-password/change-password'
    });
  },

  // 退出登录
  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除 token 和用户信息
          app.globalData.token = '';
          app.globalData.userInfo = null;
          wx.removeStorageSync('token');

          // 清除页面用户信息
          this.setData({ userInfo: {} });

          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });
        }
      }
    });
  }
});
