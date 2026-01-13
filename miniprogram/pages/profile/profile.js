const request = require('../../utils/request');
const app = getApp();

Page({
  data: {
    formData: {
      avatar: '',
      nickname: '',
      phone: '',
      gender: 0,
      birthday: '',
      bio: ''
    },
    genderOptions: [
      { label: '男', value: 1 },
      { label: '女', value: 2 },
      { label: '保密', value: 0 }
    ],
    genderIndex: 2, // 默认选中"保密"
    today: '',
    loading: false,
    bioLength: 0  // 简介字符数
  },

  onLoad() {
    // 检查登录
    if (!app.checkLogin()) {
      this.setData({ loading: false });
      return;
    }

    // 设置今天的日期作为选择器最大值
    const today = new Date().toISOString().split('T')[0];
    this.setData({ today });

    // 使用 nextTick 避免渲染时序问题
    wx.nextTick(() => {
      this.loadUserInfo();
    });
  },

  // 加载用户信息
  async loadUserInfo() {
    try {
      this.setData({ loading: true });
      const res = await request.get('/user/info');
      if (res) {
        // 将 gender 转换为选项索引
        let genderIndex = 2; // 默认保密
        if (res.gender === 1) genderIndex = 0; // 男
        else if (res.gender === 2) genderIndex = 1; // 女

        const bio = res.bio || '';
        this.setData({
          formData: {
            avatar: res.avatar || '',
            nickname: res.nickname || '',
            phone: res.phone || '',
            gender: res.gender || 0,
            birthday: res.birthday || '',
            bio: bio
          },
          genderIndex,
          loading: false,
          bioLength: bio.length
        });
      } else {
        this.setData({ loading: false });
      }
    } catch (err) {
      console.error('加载用户信息失败:', err);
      this.setData({ loading: false });
    }
  },

  // 选择头像
  chooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.uploadAvatar(tempFilePath);
      },
      fail: (err) => {
        console.error('选择图片失败:', err);
      }
    });
  },

  // 上传头像
  async uploadAvatar(filePath) {
    wx.showLoading({ title: '上传中...' });

    try {
      // 这里需要实现图片上传逻辑
      // 如果有图片上传接口，可以在这里调用
      // 暂时直接使用本地路径
      this.setData({
        'formData.avatar': filePath
      });

      wx.hideLoading();
      wx.showToast({
        title: '头像已选择',
        icon: 'success'
      });
    } catch (err) {
      wx.hideLoading();
      console.error('上传头像失败:', err);
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      });
    }
  },

  // 输入昵称
  onNicknameInput(e) {
    this.setData({
      'formData.nickname': e.detail.value.trim()
    });
  },

  // 输入手机号
  onPhoneInput(e) {
    this.setData({
      'formData.phone': e.detail.value
    });
  },

  // 选择性别
  onGenderChange(e) {
    const index = parseInt(e.detail.value);
    this.setData({
      genderIndex: index,
      'formData.gender': this.data.genderOptions[index].value
    });
  },

  // 选择生日
  onBirthdayChange(e) {
    this.setData({
      'formData.birthday': e.detail.value
    });
  },

  // 输入个人简介
  onBioInput(e) {
    const bio = e.detail.value;
    this.setData({
      'formData.bio': bio,
      bioLength: bio.length
    });
  },

  // 保存个人信息
  async saveProfile() {
    const { nickname, phone } = this.data.formData;

    // 验证必填字段
    if (!nickname) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      });
      return;
    }

    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '保存中...' });

    try {
      const res = await request.put('/user/info', this.data.formData);
      
      wx.hideLoading();
      
      // 更新全局用户信息
      app.globalData.userInfo = res || this.data.formData;

      wx.showToast({
        title: '保存成功',
        icon: 'success',
        success: () => {
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        }
      });
    } catch (err) {
      wx.hideLoading();
      console.error('保存失败:', err);
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  }
});
