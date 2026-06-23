const app = getApp();
const api = require('../../utils/api');

Page({
  data: {
    avatarUrl: '',
    nickName: '',
    phone: '',
    wechatId: '',
    saving: false,
    tempAvatarPath: '',
    avatarBase: '',
    avatarCount: 0,
    currentAvatarIndex: 0
  },

  onLoad() {
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      this.setData({
        avatarUrl: userInfo.avatarUrl || userInfo.avatar_url || '',
        nickName: userInfo.nickName || userInfo.nick_name || '',
        phone: userInfo.phone || '',
        wechatId: userInfo.wechatId || ''
      });
    }

    const FALLBACK_BASE = 'https://xpzeng-1318589271.cos.ap-guangzhou.myqcloud.com/neighborhub/avatars';
    const avatarUrl = this.data.avatarUrl;
    const match = avatarUrl && avatarUrl.match(/^(.+\/neighborhub\/avatars)\/(\d+)\.png$/);
    this.setData({
      avatarBase: match ? match[1] : FALLBACK_BASE,
      avatarCount: 117,
      currentAvatarIndex: match ? parseInt(match[2], 10) : 0
    });
  },

  choosePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempPath = res.tempFiles[0].tempFilePath;
        this.setData({ avatarUrl: tempPath, tempAvatarPath: tempPath });
      }
    });
  },

  switchDefaultAvatar() {
    const { avatarBase, avatarCount, currentAvatarIndex } = this.data;
    if (!avatarBase || !avatarCount) return;
    const nextIndex = (currentAvatarIndex % avatarCount) + 1;
    this.setData({
      currentAvatarIndex: nextIndex,
      avatarUrl: `${avatarBase}/${nextIndex}.png`,
      tempAvatarPath: ''
    });
  },

  onNicknameInput(e) { this.setData({ nickName: e.detail.value }); },
  onPhoneInput(e) { this.setData({ phone: e.detail.value }); },
  onWechatInput(e) { this.setData({ wechatId: e.detail.value }); },

  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.globalData.userInfo = null;
          app.globalData.token = '';
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
          wx.switchTab({ url: '/pages/mine/mine' });
        }
      }
    });
  },

  async onSave() {
    const { nickName, tempAvatarPath, saving } = this.data;
    if (saving) return;
    if (!nickName.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }

    this.setData({ saving: true });
    try {
      let avatarUrl = this.data.avatarUrl;
      if (tempAvatarPath) {
        avatarUrl = await api.uploadImage(tempAvatarPath);
      }
      const userInfo = app.globalData.userInfo;
      const updated = await api.updateUser(userInfo.id, {
        nickName: nickName.trim(),
        avatarUrl,
        phone: this.data.phone,
        wechatId: this.data.wechatId
      });

      const newUserInfo = {
        ...userInfo,
        nickName: updated.nickName || nickName.trim(),
        nick_name: updated.nickName || nickName.trim(),
        avatarUrl: updated.avatarUrl || avatarUrl,
        avatar_url: updated.avatarUrl || avatarUrl,
        phone: this.data.phone,
        wechatId: this.data.wechatId
      };
      app.globalData.userInfo = newUserInfo;
      wx.setStorageSync('userInfo', newUserInfo);

      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => { wx.navigateBack(); }, 1000);
    } catch (err) {
      console.error('保存失败', err);
    } finally {
      this.setData({ saving: false });
    }
  }
});
