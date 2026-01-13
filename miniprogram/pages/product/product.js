const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    product: {},
    skus: [],
    selectedSku: null,
    quantity: 1,
    isFavorite: false,
    loading: false
  },

  onLoad(options) {
    const id = options.id;
    console.log('商品详情页加载, 商品ID:', id);
    // 使用 nextTick 延迟加载，避免时序问题
    wx.nextTick(() => {
      this.loadProductDetail(id);
    });
  },

  // 加载商品详情
  async loadProductDetail(id) {
    try {
      this.setData({ loading: true });
      // setTimeout(() => {
      const res = await request.get(`/products/${id}`,800);
      console.log('商品详情数据:', res);

      this.setData({
        product: res,
        skus: res.skus || [],
        selectedSku: (res.skus && res.skus.length > 0) ? res.skus[0] : null,
        loading: false
      });

      wx.setNavigationBarTitle({
        title: res.title || '商品详情'
      });
    } catch (err) {
      console.error('加载商品详情失败', err);
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  // 选择规格
  selectSku(e) {
    const sku = e.currentTarget.dataset.sku;
    this.setData({ selectedSku: sku });
  },

  // 增加数量
  increaseQuantity() {
    const quantity = this.data.quantity + 1;
    this.setData({ quantity });
  },

  // 减少数量
  decreaseQuantity() {
    const quantity = Math.max(1, this.data.quantity - 1);
    this.setData({ quantity });
  },

  // 加入购物车
  async addToCart() {
    if (!app.checkLogin()) return;

    if (!this.data.selectedSku) {
      wx.showToast({
        title: '请选择商品规格',
        icon: 'none'
      });
      return;
    }

    try {
      await request.post('/cart', {
        skuId: this.data.selectedSku.id,
        quantity: this.data.quantity
      });
      wx.showToast({
        title: '已加入购物车',
        icon: 'success'
      });
    } catch (err) {
      console.error('加入购物车失败', err);
    }
  },

  // 立即购买
  async buyNow() {
    if (!app.checkLogin()) return;

    if (!this.data.selectedSku) {
      wx.showToast({
        title: '请选择商品规格',
        icon: 'none'
      });
      return;
    }

    // 先加入购物车
    try {
      await request.post('/cart', {
        skuId: this.data.selectedSku.id,
        quantity: this.data.quantity
      });

      wx.showToast({
        title: '已加入购物车',
        icon: 'success'
      });

      // 跳转到结算页,传递SKU ID
      setTimeout(() => {
        wx.navigateTo({
          url: `/pages/checkout/checkout?skuIds=${this.data.selectedSku.id}`
        });
      }, 500);
    } catch (err) {
      console.error('加入购物车失败', err);
      wx.showToast({
        title: '加入购物车失败',
        icon: 'none'
      });
    }
  },

  // 收藏/取消收藏
  toggleFavorite() {
    this.setData({
      isFavorite: !this.data.isFavorite
    });
    wx.showToast({
      title: this.data.isFavorite ? '已收藏' : '已取消收藏',
      icon: 'success'
    });
  },

  // 跳转购物车
  goCart() {
    wx.switchTab({
      url: '/pages/cart/cart'
    });
  }
});
