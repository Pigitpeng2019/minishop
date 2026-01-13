// pages/order-detail/order-detail.js
const app = getApp()

Page({
  data: {
    orderId: null,
    order: null,
    statusText: '',
    statusClass: '',
    statusIcon: '',
    loading: false
  },

  onLoad(options) {
    const { id } = options
    if (!id) {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({ orderId: id })
    // 使用 nextTick 延迟加载，避免时序问题
    wx.nextTick(() => {
      this.loadOrderDetail();
    });
  },

  onShow() {
    if (this.data.orderId && this.data.order) {
      this.loadOrderDetail()
    }
  },

  // 加载订单详情
  async loadOrderDetail() {
    try {
      this.setData({ loading: true });
      
      const res = await new Promise((resolve, reject) => {
        wx.request({
          url: `${app.globalData.serverUrl}/orders/${this.data.orderId}`,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            if (res.data.code === 0) {
              resolve(res.data.data);
            } else {
              reject(new Error(res.data.message));
            }
          },
          fail: reject
        });
      });

      console.log('订单数据:', res);

      const statusText = this.getStatusText(res.status);
      const statusClass = this.getStatusClass(res.status);

      // 解析地址信息
      let address = {};
      try {
        address = JSON.parse(res.address);
      } catch (e) {
        console.error('解析地址失败:', e);
        address = {};
      }

      this.setData({
        order: {
          ...res,
          address
        },
        statusText,
        statusClass,
        statusIcon: this.getStatusIcon(res.status),
        loading: false
      });
    } catch (err) {
      console.error('加载订单详情失败', err);
      this.setData({ loading: false });
      wx.showToast({
        title: err.message || '加载失败',
        icon: 'none'
      });
    }
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      0: '待付款',
      1: '待发货',
      2: '待收货',
      3: '已完成',
      4: '已取消',
      5: '退款中',
      6: '已退款'
    }
    return statusMap[status] || '未知状态'
  },

  // 获取状态图标
  getStatusIcon(status) {
    const iconMap = {
      0: '💰',
      1: '📦',
      2: '🚚',
      3: '✅',
      4: '❌',
      5: '🔄',
      6: '💵'
    }
    return iconMap[status] || '📋'
  },

  // 获取状态样式类
  getStatusClass(status) {
    const classMap = {
      0: 'pending',
      1: 'paid',
      2: 'shipping',
      3: 'completed',
      4: 'cancelled',
      5: 'refunding',
      6: 'refunded'
    }
    return classMap[status] || ''
  },

  // 复制订单号
  copyOrderNo() {
    wx.setClipboardData({
      data: this.data.order.order_no,
      success: () => {
        wx.showToast({
          title: '已复制',
          icon: 'success'
        })
      }
    })
  },

  // 联系客服
  contactService() {
    wx.showModal({
      title: '联系客服',
      content: '客服电话：400-888-8888',
      showCancel: false
    })
  },

  // 立即支付
  payOrder() {
    this.payment(this.data.order.id, this.data.order.order_no, this.data.order.pay_amount)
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
        console.log('创建支付响应:', res.data)
        if (res.data.code === 0) {
          const payParams = res.data.data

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
                this.loadOrderDetail()
              }, 1500)
            },
            fail: (err) => {
              console.log('支付失败:', err)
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
  },

  // 取消订单
  cancelOrder() {
    wx.showModal({
      title: '确认取消订单',
      content: '取消后订单无法恢复，是否继续？',
      success: (res) => {
        if (res.confirm) {
          this.doCancelOrder()
        }
      }
    })
  },

  doCancelOrder() {
    wx.showLoading({ title: '取消中...' })

    wx.request({
      url: `${app.globalData.serverUrl}/orders/${this.data.orderId}/cancel`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.data.code === 0) {
          wx.showToast({
            title: '订单已取消',
            icon: 'success'
          })
          this.loadOrderDetail()
        } else {
          wx.showToast({
            title: res.data.message || '取消失败',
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

  // 确认收货
  confirmOrder() {
    wx.showModal({
      title: '确认收货',
      content: '确认收货后订单将完成，是否继续？',
      success: (res) => {
        if (res.confirm) {
          this.doConfirmOrder()
        }
      }
    })
  },

  doConfirmOrder() {
    wx.showLoading({ title: '提交中...' })

    wx.request({
      url: `${app.globalData.serverUrl}/orders/${this.data.orderId}/confirm`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${app.globalData.token}`
      },
      success: (res) => {
        if (res.data.code === 0) {
          wx.showToast({
            title: '已确认收货',
            icon: 'success'
          })
          this.loadOrderDetail()

          // 跳转到待评价页面
          setTimeout(() => {
            wx.navigateTo({
              url: '/pages/reviews/reviews?from=order'
            })
          }, 1500)
        } else {
          wx.showToast({
            title: res.data.message || '操作失败',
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

  // 查看物流
  viewLogistics() {
    wx.navigateTo({
      url: `/pages/logistics/logistics?orderId=${this.data.orderId}`
    })
  },

  // 申请退款
  applyRefund() {
    wx.showToast({
      title: '退款功能开发中',
      icon: 'none'
    })
  },

  // 再次购买
  buyAgain() {
    if (this.data.order.items && this.data.order.items.length > 0) {
      const item = this.data.order.items[0]
      wx.navigateTo({
        url: `/pages/product/product?id=${item.product_id}`
      })
    }
  },

  // 删除订单
  deleteOrder() {
    wx.showModal({
      title: '确认删除',
      content: '删除后订单将无法恢复，是否继续？',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '删除功能开发中',
            icon: 'none'
          })
        }
      }
    })
  }
})
