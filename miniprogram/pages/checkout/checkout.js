// pages/checkout/checkout.js
const app = getApp()

Page({
  data: {
    address: null,
    items: [],
    selectedIds: [],
    totalAmount: 0,
    discountAmount: 0,
    payAmount: 0,
    availableCoupons: [],
    selectedCoupon: null,
    remark: '',
    loading: false
  },

  onLoad(options) {
    // 检查登录
    if (!app.checkLogin()) {
      this.setData({ loading: false });
      return;
    }

    const { skuIds } = options
    if (!skuIds) {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({
      selectedIds: skuIds.split(',').map(id => parseInt(id))
    })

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
        this.loadOrderData(),
        this.loadAddress()
      ]);
      this.setData({ loading: false });
    } catch (err) {
      console.error('加载数据失败', err);
      this.setData({ loading: false });
    }
  },

  onShow() {
    console.log('=== 结算页面 onShow ===')
    console.log('当前地址:', this.data.address)
    console.log('全局变量 selectedAddress:', app.globalData.selectedAddress)

    // 检查全局变量是否有新选择的地址
    if (app.globalData.selectedAddress) {
      console.log('发现全局变量有地址,准备更新...')
      this.setData({
        address: app.globalData.selectedAddress
      }, () => {
        console.log('地址更新成功:', this.data.address)
      })

      // 清空全局变量
      app.globalData.selectedAddress = null
      console.log('已清空全局变量')
    } else {
      console.log('全局变量没有地址')
    }
  },

  // 加载订单数据
  async loadOrderData() {
    try {
      const res = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.serverUrl}/cart`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            if (res.data.code === 0) {
              resolve(res.data.data || []);
            } else {
              reject(new Error(res.data.message));
            }
          },
          fail: reject
        });
      });

      console.log('购物车商品:', res);
      console.log('选中的SKU IDs:', this.data.selectedIds);

      // 根据 sku_id 过滤选中的商品
      const selectedItems = res.filter(item =>
        this.data.selectedIds.includes(item.sku_id) && item.selected
      );

      console.log('过滤后的商品:', selectedItems);

      this.setData({ items: selectedItems });
      this.calculateAmount();
    } catch (err) {
      console.error('加载订单数据失败', err);
      this.setData({ items: [] });
    }
  },

  // 加载收货地址
  async loadAddress() {
    try {
      console.log('开始加载地址...');
      const res = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.serverUrl}/addresses`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            if (res.data.code === 0) {
              resolve(res.data.data || []);
            } else {
              reject(new Error(res.data.message));
            }
          },
          fail: reject
        });
      });

      console.log('地址列表:', res);
      const defaultAddress = res.find(addr => addr.is_default === 1) || res[0];
      console.log('找到的默认地址:', defaultAddress);
      this.setData({ address: defaultAddress });
    } catch (err) {
      console.error('加载地址失败', err);
      this.setData({ address: null });
    }
  },

  // 加载可用优惠券
  loadCoupons() {
    wx.request({
      url: `${app.globalData.serverUrl}/coupons/available`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: {
        amount: this.data.totalAmount
      },
      success: (res) => {
        if (res.data.code === 0) {
          this.setData({ availableCoupons: res.data.data || [] })
        }
      }
    })
  },

  // 计算金额
  calculateAmount() {
    const total = this.data.items.reduce((sum, item) => {
      return sum + (parseFloat(item.price) || 0) * item.quantity
    }, 0)

    let discount = 0
    if (this.data.selectedCoupon) {
      if (this.data.selectedCoupon.type === 0) { // 满减券
        if (total >= this.data.selectedCoupon.min_amount) {
          discount = this.data.selectedCoupon.discount_amount
        }
      } else { // 无门槛券
        discount = this.data.selectedCoupon.discount_amount
      }
    }

    this.setData({
      totalAmount: total,
      discountAmount: discount,
      payAmount: total - discount
    }, () => {
      // 金额计算完成后,重新加载可用优惠券
      this.loadCoupons()
    })
  },

  // 选择地址
  selectAddress() {
    if (!this.data.address) {
      wx.navigateTo({
        url: '/pages/address/address?from=checkout'
      })
    } else {
      wx.navigateTo({
        url: `/pages/address/address?from=checkout&currentId=${this.data.address.id}`
      })
    }
  },

  // 选择优惠券
  selectCoupon() {
    if (this.data.availableCoupons.length === 0) {
      wx.showToast({
        title: '暂无可用优惠券',
        icon: 'none'
      })
      return
    }

    const items = this.data.availableCoupons.map(c => ({
      text: `${c.name} ${c.type === 0 ? `满${c.min_amount}减${c.discount_amount}` : `减${c.discount_amount}`}`,
      value: c.id
    }))

    wx.showActionSheet({
      itemList: items.map(i => i.text),
      success: (res) => {
        const couponId = items[res.tapIndex].value
        const coupon = this.data.availableCoupons.find(c => c.id === couponId)
        this.setData({ selectedCoupon: coupon })
        this.calculateAmount()
      }
    })
  },

  // 取消优惠券
  cancelCoupon() {
    this.setData({ selectedCoupon: null })
    this.calculateAmount()
  },

  // 输入备注
  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  // 提交订单
  submitOrder() {
    console.log('=== 提交订单 ===')
    console.log('当前地址:', this.data.address)
    console.log('当前商品:', this.data.items)
    console.log('selectedIds:', this.data.selectedIds)

    if (!this.data.address) {
      console.error('地址为空,无法提交订单')
      wx.showToast({
        title: '请选择收货地址',
        icon: 'none'
      })
      return
    }

    if (this.data.items.length === 0) {
      wx.showToast({
        title: '订单为空',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '提交中...' })

    const data = {
      skuIds: this.data.selectedIds,
      addressId: this.data.address.id,
      remark: this.data.remark
    }

    console.log('提交订单数据:', data)

    if (this.data.selectedCoupon) {
      data.couponId = this.data.selectedCoupon.id
    }

    wx.request({
      url: `${app.globalData.serverUrl}/orders`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: data,
      success: (res) => {
        console.log('提交订单响应:', res.data)
        if (res.data.code === 0) {
          const { orderId, orderNo, payAmount } = res.data.data
          this.payment(orderId, orderNo, payAmount)
        } else {
          wx.showToast({
            title: res.data.message || '下单失败',
            icon: 'none'
          })
        }
      },
      fail: (err) => {
        console.error('提交订单失败:', err)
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

  // 发起支付
  payment(orderId, orderNo, payAmount) {
    wx.showLoading({ title: '创建支付...' })

    wx.request({
      url: `${app.globalData.serverUrl}/payment/create`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      data: { orderId },
      success: (res) => {
        if (res.data.code === 0) {
          const payParams = res.data.data

          // 调用微信支付
          wx.requestPayment({
            timeStamp: payParams.timeStamp,
            nonceStr: payParams.nonceStr,
            package: payParams.package,
            signType: payParams.signType,
            paySign: payParams.paySign,
            success: () => {
              wx.showToast({
                title: '支付成功',
                icon: 'success'
              })
              setTimeout(() => {
                wx.redirectTo({
                  url: `/pages/order-detail/order-detail?id=${orderId}`
                })
              }, 1500)
            },
            fail: (err) => {
              if (err.errMsg.indexOf('requestPayment:fail cancel') > -1) {
                wx.showToast({
                  title: '取消支付',
                  icon: 'none'
                })
              } else {
                wx.showToast({
                  title: '支付失败',
                  icon: 'none'
                })
              }
              setTimeout(() => {
                wx.redirectTo({
                  url: `/pages/order-detail/order-detail?id=${orderId}`
                })
              }, 1500)
            }
          })
        } else {
          wx.showToast({
            title: res.data.message || '创建支付失败',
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
  }
})
