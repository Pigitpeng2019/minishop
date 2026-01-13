const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    cartItems: [],
    isAllSelected: false,
    totalPrice: '0.00',
    selectedCount: 0,
    loading: false, // 默认不加载
    // 使用本地静态资源
    emptyCartSrc: '/images/empty-cart.png'
  },

  onLoad() {
    // 页面首次加载时初始化
    console.log('cart onLoad');
  },

  onShow() {
    console.log('cart onShow, token:', !!app.globalData.token);
    
    // 使用 nextTick 确保在下一个渲染周期执行，避免时序问题
    wx.nextTick(() => {
      if (!app.checkLogin()) {
        // 未登录，显示空购物车
        this.setData({ 
          cartItems: [], 
          loading: false,
          isAllSelected: false,
          totalPrice: '0.00',
          selectedCount: 0
        });
        return;
      }
      // 已登录，加载购物车数据
      this.loadCart();
    });
  },

  // 加载购物车
  async loadCart() {
    if (!app.globalData.token) {
      this.setData({ 
        cartItems: [],
        loading: false
      });
      return;
    }

    try {
      this.setData({ loading: true });
      const res = await request.get('/cart');
      this.setData({
        cartItems: res || [],
        loading: false,
        ...this.calculateTotal(res || [])
      });
    } catch (err) {
      console.error('加载购物车失败', err);
      this.setData({ 
        cartItems: [],
        loading: false
      });
    }
  },

  // 计算总价
  calculateTotal(items) {
    let totalPrice = 0;
    let selectedCount = 0;
    let isAllSelected = items.length > 0;

    items.forEach(item => {
      if (item.selected) {
        totalPrice += item.price * item.quantity;
        selectedCount += item.quantity;
      } else {
        isAllSelected = false;
      }
    });

    return {
      totalPrice: totalPrice.toFixed(2),
      selectedCount,
      isAllSelected
    };
  },

  // 切换单选
  async toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.cartItems.find(i => i.cart_id === id);
    if (item) {
      try {
        await request.put(`/cart/toggle/${id}`, { selected: item.selected ? 0 : 1 });
        this.loadCart();
      } catch (err) {
        console.error('操作失败', err);
      }
    }
  },

  // 全选/取消全选
  async toggleAllSelect() {
    const selected = this.data.isAllSelected ? 0 : 1;
    try {
      await request.put('/cart/toggle-all', { selected });
      this.loadCart();
    } catch (err) {
      console.error('操作失败', err);
    }
  },

  // 更新数量
  async updateQuantity(e) {
    const id = e.currentTarget.dataset.id;
    const delta = e.currentTarget.dataset.delta;
    const item = this.data.cartItems.find(i => i.cart_id === id);
    if (item) {
      const newQuantity = item.quantity + delta;
      if (newQuantity > 0) {
        try {
          await request.put(`/cart/${id}`, { quantity: newQuantity });
          this.loadCart();
        } catch (err) {
          console.error('更新数量失败', err);
        }
      }
    }
  },

  // 删除商品
  async deleteItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定删除该商品吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await request.delete(`/cart/${id}`);
            this.loadCart();
          } catch (err) {
            console.error('删除失败', err);
          }
        }
      }
    });
  },

  // 结算
  checkout() {
    if (this.data.selectedCount === 0) {
      wx.showToast({
        title: '请选择要结算的商品',
        icon: 'none'
      });
      return;
    }

    // 获取选中商品的SKU ID列表
    const selectedIds = this.data.cartItems
      .filter(item => item.selected)
      .map(item => item.sku_id)
      .join(',');

    wx.navigateTo({
      url: `/pages/checkout/checkout?skuIds=${selectedIds}`
    });
  },

  // 去首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});
