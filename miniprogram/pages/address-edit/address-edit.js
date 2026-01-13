// pages/address-edit/address-edit.js
const app = getApp()

Page({
  data: {
    id: null,
    receiver: '',
    phone: '',
    province: '',
    city: '',
    district: '',
    address: '',
    isDefault: false,
    region: ['省', '市', '区'],
    from: ''
  },

  onLoad(options) {
    const { id, from } = options
    this.setData({
      id: id || null,
      from: from || ''
    })
    if (id) {
      this.loadAddress(id)
    }
  },

  // 加载地址详情
  loadAddress(id) {
    wx.showLoading({ title: '加载中...' })

    wx.request({
      url: `${app.globalData.serverUrl}/addresses`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.data.code === 0) {
          const addresses = res.data.data || []
          const address = addresses.find(addr => addr.id === id)

          if (address) {
            this.setData({
              receiver: address.receiver,
              phone: address.phone,
              province: address.province,
              city: address.city,
              district: address.district,
              address: address.address,
              isDefault: address.is_default,
              region: [address.province, address.city, address.district]
            })
          }
        }
      },
      complete: () => {
        wx.hideLoading()
      }
    })
  },

  // 输入收货人
  onReceiverInput(e) {
    this.setData({ receiver: e.detail.value })
  },

  // 输入手机号
  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  // 选择地区
  onRegionChange(e) {
    this.setData({
      region: e.detail.value,
      province: e.detail.value[0],
      city: e.detail.value[1],
      district: e.detail.value[2]
    })
  },

  // 输入详细地址
  onAddressInput(e) {
    this.setData({ address: e.detail.value })
  },

  // 切换默认地址
  onDefaultChange(e) {
    this.setData({ isDefault: e.detail.value })
  },

  // 保存地址
  saveAddress() {
    // 验证
    if (!this.data.receiver.trim()) {
      wx.showToast({
        title: '请输入收货人',
        icon: 'none'
      })
      return
    }

    if (!this.data.phone.trim()) {
      wx.showToast({
        title: '请输入手机号',
        icon: 'none'
      })
      return
    }

    if (!/^1[3-9]\d{9}$/.test(this.data.phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      })
      return
    }

    if (this.data.province === '省') {
      wx.showToast({
        title: '请选择地区',
        icon: 'none'
      })
      return
    }

    if (!this.data.address.trim()) {
      wx.showToast({
        title: '请输入详细地址',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '保存中...' })

    const data = {
      receiver: this.data.receiver,
      phone: this.data.phone,
      province: this.data.province,
      city: this.data.city,
      district: this.data.district,
      address: this.data.address,
      isDefault: this.data.isDefault ? 1 : 0
    }

    if (this.data.id) {
      // 更新地址
      this.updateAddress(data)
    } else {
      // 新增地址
      this.addAddress(data)
    }
  },

  // 新增地址
  addAddress(data) {
    wx.request({
      url: `${app.globalData.serverUrl}/addresses`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: data,
      success: (res) => {
        console.log('新增地址响应:', res.data)
        if (res.data.code === 0) {
          wx.showToast({
            title: '添加成功',
            icon: 'success'
          })

          // 如果是从结算页面来的,保存地址ID到全局,然后返回
          if (this.data.from === 'checkout') {
            const newAddress = res.data.data
            console.log('新增地址成功,准备返回结算页:', newAddress)

            // 将地址存到全局变量
            app.globalData.selectedAddress = newAddress
            console.log('已设置 app.globalData.selectedAddress:', app.globalData.selectedAddress)

            // 使用 getCurrentPages 获取页面栈,直接设置结算页面地址
            const pages = getCurrentPages()
            console.log('当前页面栈长度:', pages.length)

            // 找到结算页面
            const checkoutPage = pages.find(page => page.route === 'pages/checkout/checkout')
            console.log('找到结算页面:', checkoutPage)

            if (checkoutPage) {
              // 直接设置结算页面的地址
              checkoutPage.setData({
                address: newAddress
              })
              console.log('已直接设置结算页面地址')
            }

            // 返回两页到结算页
            wx.navigateBack({ delta: 2 })
          } else {
            setTimeout(() => {
              wx.navigateBack()
            }, 1500)
          }
        } else {
          wx.showToast({
            title: res.data.message || '添加失败',
            icon: 'none'
          })
        }
      },
      fail: (err) => {
        console.error('新增地址失败:', err)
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

  // 更新地址
  updateAddress(data) {
    wx.request({
      url: `${app.globalData.serverUrl}/addresses/${this.data.id}`,
      method: 'PUT',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: data,
      success: (res) => {
        console.log('更新地址响应:', res.data)
        if (res.data.code === 0) {
          wx.showToast({
            title: '保存成功',
            icon: 'success'
          })

          // 如果是从结算页面来的,保存地址ID到全局,然后返回
          if (this.data.from === 'checkout') {
            const updatedAddress = res.data.data
            console.log('更新地址成功,准备返回结算页:', updatedAddress)

            // 将地址存到全局变量
            app.globalData.selectedAddress = updatedAddress
            console.log('已设置 app.globalData.selectedAddress:', app.globalData.selectedAddress)

            // 使用 getCurrentPages 获取页面栈,直接设置结算页面地址
            const pages = getCurrentPages()
            console.log('当前页面栈长度:', pages.length)

            // 找到结算页面
            const checkoutPage = pages.find(page => page.route === 'pages/checkout/checkout')
            console.log('找到结算页面:', checkoutPage)

            if (checkoutPage) {
              // 直接设置结算页面的地址
              checkoutPage.setData({
                address: updatedAddress
              })
              console.log('已直接设置结算页面地址')
            }

            // 返回两页到结算页
            wx.navigateBack({ delta: 2 })
          } else {
            setTimeout(() => {
              wx.navigateBack()
            }, 1500)
          }
        } else {
          wx.showToast({
            title: res.data.message || '保存失败',
            icon: 'none'
          })
        }
      },
      fail: (err) => {
        console.error('更新地址失败:', err)
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        })
      },
      complete: () => {
        wx.hideLoading()
      }
    })
  }
})
