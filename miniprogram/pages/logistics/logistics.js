// pages/logistics/logistics.js
const app = getApp()

Page({
  data: {
    orderId: null,
    shipping: null,
    timeline: [],
    statusText: '',
    statusDesc: '',
    loading: false
  },

  onLoad(options) {
    if (options.orderId) {
      this.setData({ orderId: options.orderId });
      // 使用 nextTick 延迟加载，避免时序问题
      wx.nextTick(() => {
        this.loadShippingInfo();
      });
    }
  },

  async loadShippingInfo() {
    try {
      this.setData({ loading: true });
      
      const res = await app.request({
        url: `/shipping/${this.data.orderId}`,
        method: 'GET'
      });

      if (res.success) {
        if (res.data) {
          this.setData({
            shipping: res.data,
            statusText: this.getStatusText(res.data.status),
            statusDesc: this.getStatusDesc(res.data.status),
            timeline: this.generateTimeline(res.data),
            loading: false
          });
        } else {
          this.setData({
            statusText: '暂无物流信息',
            statusDesc: '商家还未发货',
            timeline: [],
            loading: false
          });
        }
      } else {
        this.setData({ loading: false });
        wx.showToast({
          title: res.message || '加载失败',
          icon: 'none'
        });
      }
    } catch (error) {
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  getStatusText(status) {
    const map = {
      0: '待发货',
      1: '运输中',
      2: '运输中',
      3: '已签收'
    }
    return map[status] || '未知'
  },

  getStatusDesc(status) {
    const map = {
      0: '商家正在准备发货',
      1: '包裹已发出，正在运输中',
      2: '包裹已发出，正在运输中',
      3: '包裹已送达，感谢您的购买'
    }
    return map[status] || ''
  },

  generateTimeline(shipping) {
    const timeline = []

    if (shipping.signed_time) {
      timeline.unshift({
        status: '已签收',
        time: shipping.signed_time
      })
    }

    if (shipping.shipping_time) {
      timeline.unshift({
        status: '已发货',
        time: shipping.shipping_time
      })
    }

    if (shipping.created_at) {
      timeline.unshift({
        status: '订单已生成',
        time: shipping.created_at
      })
    }

    return timeline
  },

  copyTrackingNumber() {
    if (this.data.shipping && this.data.shipping.tracking_number) {
      wx.setClipboardData({
        data: this.data.shipping.tracking_number,
        success: () => {
          wx.showToast({
            title: '复制成功',
            icon: 'success'
          })
        }
      })
    }
  },

  onPullDownRefresh() {
    this.loadShippingInfo().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
