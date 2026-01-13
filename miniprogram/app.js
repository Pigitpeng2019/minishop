// 配置信息
// 每次IP变化后，修改这里的IP地址即可
// 或者运行 npm run update-ip 自动更新
const CONFIG = {
  // 开发环境 - 使用局域网IP（查看后端启动日志获取）
  serverUrl: 'http://192.168.0.6:3000/api',
  
  // 如果小程序和后端在同一台电脑，也可以用 localhost
  // serverUrl: 'http://localhost:3000/api',
};

App({
  globalData: {
    userInfo: null,
    token: null,
    serverUrl: CONFIG.serverUrl
  },

  onLaunch() {
    console.log('=== App onLaunch ===');
    // 检查登录状态
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      this.getUserInfo();
    }
  },

  // 获取用户信息
  getUserInfo() {
    const that = this;
    wx.request({
      url: `${this.globalData.serverUrl}/user/info`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${this.globalData.token}`
      },
      success(res) {
        console.log('getUserInfo 响应:', res.data);
        if (res.data.code === 0) {  // 改为 0，与后端 response.js 一致
          that.globalData.userInfo = res.data.data;
        }
      }
    });
  },

  // 微信登录
  login() {
    const app = this;
    return new Promise((resolve, reject) => {
      wx.login({
        timeout: 10000,
        success(res) {
          console.log('wx.login 成功，code:', res.code);

          wx.request({
            url: `${app.globalData.serverUrl}/auth/login`,
            method: 'POST',
            data: { code: res.code },
            timeout: 10000,
            success(loginRes) {
              console.log('登录接口响应:', loginRes.data);

              if (loginRes.data.code === 0) {  // 改为 0，与后端 response.js 一致
                const { token } = loginRes.data.data;
                wx.setStorageSync('token', token);
                app.globalData.token = token;
                resolve(token);
              } else {
                reject(loginRes.data.message || '登录失败');
              }
            },
            fail(err) {
              console.error('登录接口请求失败:', err);
              reject('网络连接失败，请检查网络设置');
            }
          });
        },
        fail(err) {
          console.error('wx.login 失败:', err);
          reject('微信登录失败，请重试');
        }
      });
    });
  },

  // 检查登录
  checkLogin() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({
        url: '/pages/login/login?show=true'
      });
      return false;
    }
    return true;
  }
});
