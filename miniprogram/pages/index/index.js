const request = require('../../utils/request');

Page({
  data: {
    banners: [],
    categories: [],
    products: [],
    loading: false
  },

  onLoad() {
    // 使用 nextTick 延迟加载，避免时序问题
    wx.nextTick(() => {
      this.loadData();
    });
  },

  // 加载所有数据
  async loadData() {
    try {
      this.setData({ loading: true });
      await Promise.all([
        this.loadBanners(),
        this.loadCategories(),
        this.loadProducts()
      ]);
      this.setData({ loading: false });
    } catch (err) {
      console.error('加载数据失败', err);
      this.setData({ loading: false });
    }
  },

  // 加载轮播图
  async loadBanners() {
    try {
      const res = await request.get('/home/banner');
      this.setData({ banners: res });
    } catch (err) {
      console.error('加载轮播图失败', err);
    }
  },

  // 加载分类
  async loadCategories() {
    try {
      const res = await request.get('/home/categories');
      console.log('分类数据:', res);
      
      // 为分类添加图标和渐变色配置
      const categoryConfig = {
        '新品上市': { icon: '🎁', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
        '限时折扣': { icon: '🔥', gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
        '生活用品': { icon: '🏠', gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
        '数码家电': { icon: '📱', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
        '美妆个护': { icon: '💄', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
        '食品生鲜': { icon: '🍎', gradient: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' },
        '服装': { icon: '👔', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
        '数码': { icon: '💻', gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' }
      };
      
      const categoriesWithIcons = res.map(cat => ({
        ...cat,
        icon: categoryConfig[cat.name]?.icon || '📦',
        gradient: categoryConfig[cat.name]?.gradient || 'linear-gradient(135deg, #FF6B6B, #FF8E53)'
      }));
      
      this.setData({ categories: categoriesWithIcons });
    } catch (err) {
      console.error('加载分类失败', err);
    }
  },

  // 加载商品列表
  async loadProducts() {
    try {
      const res = await request.get('/products', { pageSize: 8 });
      this.setData({ products: res.list });
    } catch (err) {
      console.error('加载商品失败', err);
    }
  },

  // 轮播图点击
  handleBannerClick(e) {
    const link = e.currentTarget.dataset.link;
    if (link.linkType === 1) {
      // 商品
      wx.navigateTo({
        url: `/pages/product/product?id=${link.linkValue}`
      });
    } else if (link.linkType === 2) {
      // 活动
      console.log('活动页面:', link.linkValue);
    }
  },

  // 跳转搜索
  goSearch() {
    wx.navigateTo({
      url: '/pages/search/search'
    });
  },

  // 跳转分类
  goCategory(e) {
    const id = e.currentTarget.dataset.id;
    console.log('点击分类, ID:', id);
    // 将选中的分类ID存储到全局变量
    getApp().globalData.selectedCategoryId = id;
    // 分类页面是 tabBar 页面，必须使用 switchTab 跳转
    wx.switchTab({
      url: '/pages/category/category'
    });
  },

  // 跳转商品详情
  goProduct(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/product/product?id=${id}`
    });
  },

  onPullDownRefresh() {
    Promise.all([
      this.loadBanners(),
      this.loadCategories(),
      this.loadProducts()
    ]).finally(() => {
      wx.stopPullDownRefresh();
    });
  }
});
