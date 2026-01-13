// pages/coupons/coupons.js
const app = getApp()

Page({
  data: {
    activeTab: 0,
    tabs: ['我的优惠券', '领券中心'],
    myCoupons: [],
    availableCoupons: [],
    loading: false
  },

  onLoad() {
    // 使用 nextTick 延迟加载，避免时序问题
    wx.nextTick(() => {
      // 检查登录
      if (!app.checkLogin()) {
        this.setData({ loading: false });
        return;
      }

      this.loadData();
    });
  },

  // 加载所有数据
  async loadData() {
    try {
      this.setData({ loading: true });
      await Promise.all([
        this.loadMyCoupons(),
        this.loadAvailableCoupons()
      ]);
      this.setData({ loading: false });
    } catch (err) {
      console.error('加载数据失败', err);
      this.setData({ loading: false });
    }
  },

  // 切换标签
  switchTab(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ activeTab: index })
  },

  // 加载我的优惠券
  async loadMyCoupons() {
    try {
      const res = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.serverUrl}/coupons`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            if (res.data.code === 0 || res.data.code === 200) {
              resolve(res.data.data || []);
            } else {
              reject(new Error(res.data.message || '加载失败'));
            }
          },
          fail: (err) => reject(err)
        });
      });
      
      this.setData({ myCoupons: res });
    } catch (err) {
      console.error('加载我的优惠券失败', err);
      this.setData({ myCoupons: [] });
    }
  },

  // 加载可领取优惠券
  async loadAvailableCoupons() {
    try {
      const res = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.serverUrl}/coupons/available`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            if (res.data.code === 0 || res.data.code === 200) {
              resolve(res.data.data || []);
            } else {
              reject(new Error(res.data.message || '加载失败'));
            }
          },
          fail: (err) => reject(err)
        });
      });
      
      this.setData({ availableCoupons: res });
    } catch (err) {
      console.error('加载可领取优惠券失败', err);
      this.setData({ availableCoupons: [] });
    }
  },

  // 领取优惠券
  claimCoupon(e) {
    const { id } = e.currentTarget.dataset

    wx.showLoading({ title: '领取中...' })

    wx.request({
      url: `${app.globalData.serverUrl}/coupons/claim`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: { couponId: id },
      success: (res) => {
        if (res.data.code === 200) {
          wx.showToast({
            title: '领取成功',
            icon: 'success'
          })
          this.loadMyCoupons()
          this.loadAvailableCoupons()
        } else {
          wx.showToast({
            title: res.data.message || '领取失败',
            icon: 'none'
          })
        }
      },
      fail: () => {
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        })
      },
      complete: () => {
        wx.hideLoading()
      }
    })
  },

  // 使用优惠券（跳转到商品列表）
  useCoupon(e) {
    const { coupon } = e.currentTarget.dataset
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 获取优惠券状态文本
  getCouponStatusText(status, startTime, endTime) {
    if (status === 1) return '已使用'
    if (status === 2) return '已过期'

    const now = new Date().getTime()
    const start = new Date(startTime).getTime()
    const end = new Date(endTime).getTime()

    if (now < start) return '未开始'
    if (now > end) return '已过期'

    return '可使用'
  },

  // 获取优惠券状态类
  getCouponStatusClass(status, startTime, endTime) {
    if (status === 1) return 'used'
    if (status === 2) return 'expired'

    const now = new Date().getTime()
    const start = new Date(startTime).getTime()
    const end = new Date(endTime).getTime()

    if (now < start) return 'not-started'
    if (now > end) return 'expired'

    return 'available'
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadMyCoupons()
    this.loadAvailableCoupons()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  }
})
