// pages/search/search.js
const app = getApp()

Page({
  data: {
    keyword: '',
    history: [],
    hotKeywords: ['连衣裙', '牛仔裤', '运动鞋', 'T恤', '外套', '卫衣'],
    products: [],
    hasResult: false,
    loading: false,
    page: 1,
    hasMore: true
  },

  onLoad() {
    this.loadSearchHistory()
  },

  // 加载搜索历史
  loadSearchHistory() {
    try {
      const history = wx.getStorageSync('searchHistory') || []
      this.setData({ history })
    } catch (e) {
      console.error('加载搜索历史失败:', e)
    }
  },

  // 保存搜索历史
  saveSearchHistory(keyword) {
    try {
      let history = wx.getStorageSync('searchHistory') || []
      // 移除已存在的相同关键词
      history = history.filter(item => item !== keyword)
      // 添加到开头
      history.unshift(keyword)
      // 最多保留10条
      if (history.length > 10) {
        history = history.slice(0, 10)
      }
      wx.setStorageSync('searchHistory', history)
      this.setData({ history })
    } catch (e) {
      console.error('保存搜索历史失败:', e)
    }
  },

  // 清空搜索历史
  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定清空搜索历史吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.removeStorageSync('searchHistory')
            this.setData({ history: [] })
          } catch (e) {
            console.error('清空搜索历史失败:', e)
          }
        }
      }
    })
  },

  // 输入关键词
  onInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  // 确认搜索
  onConfirm() {
    if (!this.data.keyword.trim()) {
      wx.showToast({
        title: '请输入关键词',
        icon: 'none'
      })
      return
    }

    this.saveSearchHistory(this.data.keyword.trim())
    this.doSearch()
  },

  // 执行搜索
  doSearch(isLoadMore = false) {
    if (this.data.loading) return

    const keyword = this.data.keyword.trim()
    if (!keyword) return

    this.setData({ loading: true })

    const page = isLoadMore ? this.data.page : 1

    wx.request({
      url: `${app.globalData.serverUrl}/products`,
      method: 'GET',
      data: {
        keyword: keyword,
        page: page,
        pageSize: 10
      },
      success: (res) => {
        console.log('搜索结果:', res.data);
        if (res.data.code === 0) {
          const products = res.data.data.list || []

          if (isLoadMore) {
            this.setData({
              products: this.data.products.concat(products),
              page: page + 1,
              hasMore: products.length >= 10,
              hasResult: true
            })
          } else {
            this.setData({
              products: products,
              page: 2,
              hasMore: products.length >= 10,
              hasResult: true
            })
          }
        } else {
          wx.showToast({
            title: res.data.message || '搜索失败',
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
        this.setData({ loading: false })
        wx.stopPullDownRefresh()
      }
    })
  },

  // 点击热门关键词
  onHotKeywordTap(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ keyword })
    this.saveSearchHistory(keyword)
    this.doSearch()
  },

  // 点击历史记录
  onHistoryTap(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ keyword })
    this.doSearch()
  },

  // 跳转到商品详情
  toProduct(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/product/product?id=${id}`
    })
  },

  // 加载更多
  loadMore() {
    if (!this.data.hasMore || this.data.loading) return
    this.doSearch(true)
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true })
    if (this.data.hasResult) {
      this.doSearch()
    } else {
      wx.stopPullDownRefresh()
    }
  },

  // 触底加载
  onReachBottom() {
    this.loadMore()
  }
})
