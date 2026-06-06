// pages/mine/mine.js
const app = getApp();
const api = require('../../utils/api');

Page({
  data: {
    statusBarHeight: 44,
    userInfo: null,
    isAdmin: false,
    showContactEdit: false,
    editPhone: '',
    editWechat: ''
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3, show: true });
    }
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      const isAdmin = userInfo.role === 'admin' || userInfo.id == 20;
      this.setData({ userInfo, isAdmin });
    } else {
      this.setData({ userInfo: null, isAdmin: false });
    }
  },

  onGetPhoneNumber(e) {
    if (e.detail.errMsg !== 'getPhoneNumber:ok') return;
    const phoneCode = e.detail.code;
    wx.login({
      success: (loginRes) => {
        wx.request({
          url: app.globalData.baseUrl + '/api/auth/login',
          method: 'POST',
          data: { code: loginRes.code, phoneCode, inviterId: app.globalData.inviterId || '' },
          success: (res) => {
            if (res.data.code === 0) {
              const { token, userInfo, avatarConfig, district } = res.data.data;
              app.globalData.token = token;
              app.globalData.userInfo = userInfo;
              if (avatarConfig) {
                app.globalData.avatarConfig = avatarConfig;
                wx.setStorageSync('avatarConfig', avatarConfig);
              }
              if (district) {
                app.globalData.currentDistrict = district;
                wx.setStorageSync('currentDistrict', district);
              }
              wx.setStorageSync('token', token);
              wx.setStorageSync('userInfo', userInfo);
              this.setData({ userInfo });
              if (app._loginCallback) {
                app._loginCallback(userInfo);
                app._loginCallback = null;
              }
              this.onShow();
            } else {
              wx.showToast({ title: res.data.message || '登录失败', icon: 'none' });
            }
          },
          fail: () => { wx.showToast({ title: '网络错误', icon: 'none' }); }
        });
      }
    });
  },

  _needLogin() {
    if (!this.data.userInfo) { wx.showToast({ title: '请先登录', icon: 'none' }); return true; }
    return false;
  },

  goMyPublish() {
    if (this._needLogin()) return;
    wx.navigateTo({ url: '/pages/myList/myList?type=pet' });
  },
  goMyFav() {
    if (this._needLogin()) return;
    wx.navigateTo({ url: '/pages/myList/myList?type=favorite' });
  },
  goMyApplications() {
    if (this._needLogin()) return;
    wx.navigateTo({ url: '/pages/myAdoptions/myAdoptions?tab=mine' });
  },
  goReceivedApplications() {
    if (this._needLogin()) return;
    wx.navigateTo({ url: '/pages/myAdoptions/myAdoptions?tab=received' });
  },

  goSettings() {
    if (this._needLogin()) return;
    wx.navigateTo({ url: '/pages/settings/settings' });
  },

  showContactEdit() {
    if (this._needLogin()) return;
    const userInfo = app.globalData.userInfo || {};
    this.setData({
      showContactEdit: true,
      editPhone: userInfo.phone || '',
      editWechat: userInfo.wechatId || ''
    });
  },
  closeContactEdit() { this.setData({ showContactEdit: false }); },
  preventBubble() {},
  onEditPhone(e) { this.setData({ editPhone: e.detail.value }); },
  onEditWechat(e) { this.setData({ editWechat: e.detail.value }); },

  async onContactEditSave() {
    const { editPhone, editWechat } = this.data;
    if (!editPhone.trim() && !editWechat.trim()) {
      wx.showToast({ title: '请至少填写一项', icon: 'none' });
      return;
    }
    if (editPhone && !/^1\d{10}$/.test(editPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }
    try {
      const userInfo = app.globalData.userInfo;
      await api.updateUser(userInfo.id, { phone: editPhone, wechatId: editWechat });
      userInfo.phone = editPhone;
      userInfo.wechatId = editWechat;
      app.globalData.userInfo = userInfo;
      wx.setStorageSync('userInfo', userInfo);
      this.setData({ showContactEdit: false, userInfo });
      wx.showToast({ title: '保存成功', icon: 'success' });
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  goReport() {
    if (this._needLogin()) return;
    wx.navigateTo({ url: '/pages/report/report' });
  },
  goFeedback() { wx.navigateTo({ url: '/pages/feedback/feedback' }); },
  goAbout() { wx.navigateTo({ url: '/pages/about/about' }); },
  goDashboard() { wx.navigateTo({ url: '/pages/dashboard/dashboard' }); },
  goAdmin() { wx.navigateTo({ url: '/pages/admin/admin' }); },
  goUserManage() { wx.navigateTo({ url: '/pages/admin/admin?mode=user' }); },
  goFeedbackList() { wx.navigateTo({ url: '/pages/feedbackList/feedbackList' }); },

  onShareAppMessage() {
    const uid = this.data.userInfo ? this.data.userInfo.id : '';
    return {
      title: '邻里宠物领养救助 - 给毛孩子一个家',
      path: '/pages/index/index?inviter=' + uid
    };
  }
});
