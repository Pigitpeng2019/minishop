// pages/address/address.js
const app = getApp()

Page({
  data: {
    addresses: [],
    from: '',
    currentId: null,
    autoSelecting: false,  // 防止自动选择重复触发
    loading: false  // 添加加载状态
  },

  onLoad(options) {
    // 使用 nextTick 避免渲染时序问题
    // wx.nextTick(() 
      // 检查登录
      if (!app.checkLogin()) {
        this.setData({ loading: false });
        return;
      }

      const { from, currentId } = options;
      this.setData({
        from: from || '',
        currentId: currentId ? parseInt(currentId) : null
      });
    // 使用 nextTick 避免渲染时序问题
    wx.nextTick(() => {
      // 检查登录
      this.loadAddresses();
    });
  },

  onShow() {
    // 如果正在进行自动选择,不重新加载地址列表
    if (this.data.autoSelecting) {
      console.log('正在自动选择中,跳过地址列表重新加载');
      return;
    }

    // 如果全局变量已有地址,说明是从编辑页返回,不重新加载
    if (app.globalData.selectedAddress) {
      console.log('已有选中的地址,跳过地址列表重新加载');
      return;
    }

    this.loadAddresses();
  },

  // 加载地址列表完成后检查是否需要自动选择
  loadAddresses() {
    this.setData({ loading: true });
    wx.showLoading({ title: '加载中...' });

    wx.request({
      url: `${app.globalData.serverUrl}/addresses`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.data.code === 0) {
          const addresses = res.data.data || [];
          this.setData({ 
            addresses,
            loading: false
          });

          // console.log('加载地址列表成功, from:', this.data.from, 'currentId:', this.data.currentId, '地址数量:', addresses.length);

          // 检查是否需要自动选择第一个地址
          if (this.data.from === 'checkout' && !this.data.currentId && addresses.length > 0 && !this.data.autoSelecting) {
            // 如果从结算页面来且没有指定地址,自动选择第一个地址
            const defaultAddress = addresses.find(addr => addr.is_default === 1);
            const firstAddress = defaultAddress || addresses[0];

            if (firstAddress) {
              console.log('自动选择地址:', firstAddress);
              this.setData({ autoSelecting: true });  // 标记正在自动选择
              this.selectAndReturn(firstAddress.id);
            }
          }
        } else {
          this.setData({ loading: false });
        }
      },
      fail: (err) => {
        console.error('加载地址列表失败:', err);
        this.setData({ loading: false });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  // 加载地址列表成功回调(已在上面合并)

  // 选择地址
  selectAddress(e) {
    const { id } = e.currentTarget.dataset
    console.log('选择地址, ID:', id)

    if (this.data.from === 'checkout') {
      this.selectAndReturn(id)
    }
  },

  // 选择地址并返回
  selectAndReturn(id) {
    console.log('selectAndReturn 被调用, ID:', id)
    const address = this.data.addresses.find(addr => addr.id === id)
    console.log('找到的地址:', address)
    console.log('this.data.from:', this.data.from)

    if (address) {
      // 将地址存到全局变量
      app.globalData.selectedAddress = address
      console.log('已设置 app.globalData.selectedAddress:', app.globalData.selectedAddress)

      // 返回上一页
      wx.navigateBack({
        success: () => {
          console.log('返回成功')
          // 延迟重置自动选择标记,防止重复触发
          setTimeout(() => {
            this.setData({ autoSelecting: false })
          }, 500)
        },
        fail: (err) => {
          console.error('返回失败:', err)
          this.setData({ autoSelecting: false })
        }
      })
    } else {
      wx.showToast({
        title: '地址不存在',
        icon: 'none'
      })
      this.setData({ autoSelecting: false })
    }
  },

  // 设置默认地址
  setDefault(e) {
    e.stopPropagation()
    const { id } = e.currentTarget.dataset

    wx.showLoading({ title: '设置中...' })

    wx.request({
      url: `${app.globalData.serverUrl}/addresses/${id}/default`,
      method: 'PUT',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.data.code === 0) {
          wx.showToast({
            title: '设置成功',
            icon: 'success'
          })
          this.loadAddresses()
        } else {
          wx.showToast({
            title: res.data.message || '设置失败',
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

  // 编辑地址
  editAddress(e) {
    e.stopPropagation()
    const { id } = e.currentTarget.dataset
    const url = this.data.from === 'checkout'
      ? `/pages/address-edit/address-edit?id=${id}&from=checkout`
      : `/pages/address-edit/address-edit?id=${id}`
    wx.navigateTo({ url })
  },

  // 删除地址
  deleteAddress(e) {
    e.stopPropagation()
    const { id } = e.currentTarget.dataset

    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，是否继续？',
      success: (res) => {
        if (res.confirm) {
          this.doDeleteAddress(id)
        }
      }
    })
  },

  doDeleteAddress(id) {
    wx.showLoading({ title: '删除中...' })

    wx.request({
      url: `${app.globalData.serverUrl}/addresses/${id}`,
      method: 'DELETE',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.data.code === 0) {
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          })
          this.loadAddresses()
        } else {
          wx.showToast({
            title: res.data.message || '删除失败',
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

  // 新增地址
  addAddress() {
    const url = this.data.from === 'checkout'
      ? '/pages/address-edit/address-edit?from=checkout'
      : '/pages/address-edit/address-edit'
    wx.navigateTo({ url })
  }
})
