const request = require('../../utils/request');

Page({
  data: {
    categories: [],
    currentCategory: {},
    products: [],
    loading: false,
    productsLoading: false
  },

  onLoad(options) {
    const categoryId = options.id;
    // 使用 nextTick 延迟加载，避免时序问题
    wx.nextTick(() => {
      this.loadCategories(categoryId);
    });
  },

  onShow() {
    // 检查全局变量中是否有选中的分类ID
    const selectedCategoryId = getApp().globalData.selectedCategoryId;
    if (selectedCategoryId && this.data.categories.length > 0) {
      this.selectCategoryById(selectedCategoryId);
      // 清除全局变量，避免重复选择
      getApp().globalData.selectedCategoryId = null;
    }
  },

  // 加载分类
  async loadCategories(preSelectId) {
    try {
      this.setData({ loading: true });
      const res = await request.get('/home/categories');
      
      // 确定要选中的分类
      let selectedCategory = null;
      if (preSelectId) {
        selectedCategory = res.find(c => c.id === parseInt(preSelectId));
      }
      if (!selectedCategory && res.length > 0) {
        selectedCategory = res[0];
      }
      
      this.setData({
        categories: res,
        currentCategory: selectedCategory || {},
        loading: false
      });
      
      if (selectedCategory) {
        this.loadProducts(selectedCategory.id);
      }
    } catch (err) {
      console.error('加载分类失败', err);
      this.setData({ loading: false });
    }
  },

  // 根据ID选择分类
  selectCategoryById(id) {
    const category = this.data.categories.find(c => c.id === id);
    if (category) {
      this.setData({ currentCategory: category });
      this.loadProducts(id);
    }
  },

  // 选择分类
  selectCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({ currentCategory: category });
    this.loadProducts(category.id);
  },

  // 加载商品
  async loadProducts(categoryId) {
    try {
      this.setData({ productsLoading: true });
      const res = await request.get('/products', { categoryId, pageSize: 100 });
      this.setData({ 
        products: res.list || [],
        productsLoading: false 
      });
    } catch (err) {
      console.error('加载商品失败', err);
      this.setData({ 
        products: [],
        productsLoading: false 
      });
    }
  },

  // 跳转商品详情
  goProduct(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/product/product?id=${id}`
    });
  }
});
