const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    orders: [],
    loading: false
  },

  onLoad(options) {
    // 使用 nextTick 避免渲染时序问题
    wx.nextTick(() => {
      this.loadOrders(options.status);
    });
  },

  // 加载订单
  async loadOrders(status) {
    if (!app.checkLogin()) {
      this.setData({ loading: false });
      return;
    }

    try {
      this.setData({ loading: true });
      const params = {};
      if (status !== undefined) {
        params.status = status;
      }
      const res = await request.get('/orders', params);
      const statusMap = {
        0: '待付款',
        1: '待发货',
        2: '待收货',
        3: '已完成',
        4: '已取消',
        5: '售后中'
      };
      const orders = res.list.map(order => ({
        ...order,
        statusText: statusMap[order.status] || '未知'
      }));
      this.setData({ 
        orders,
        loading: false
      });
    } catch (err) {
      console.error('加载订单失败', err);
      this.setData({ loading: false });
    }
  },

  // 跳转订单详情
  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${id}`
    });
  }
});
