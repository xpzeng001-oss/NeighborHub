const app = getApp();
const api = require('../../utils/api');

function callWithMask(phone) {
  if (!phone) return;
  const masked = phone.length >= 7 ? phone.substring(0, 3) + '****' + phone.substring(phone.length - 4) : phone;
  wx.showModal({
    title: '电话联系', content: '确认拨打 ' + masked + ' ？', confirmText: '拨打', confirmColor: '#C67A52',
    success(res) { if (res.confirm) wx.makePhoneCall({ phoneNumber: phone }); }
  });
}

const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const TYPE_LABEL = { lost: '走失', found: '寻获' };
const STATUS_LABEL = { searching: '寻找中', resolved: '已找到', closed: '已关闭' };

Page({
  data: {
    statusBarHeight: 44,
    detail: null
  },

  onLoad(options) {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight });
    if (options.id) {
      this.postId = options.id;
      this.loadDetail(options.id);
    }
  },

  onShow() {
    if (this.postId) this.loadDetail(this.postId);
  },

  async loadDetail(id) {
    try {
      const d = await api.getLostFoundDetail(id);
      d.speciesLabel = SPECIES_LABEL[d.species] || '其他';
      d.typeLabel = TYPE_LABEL[d.type] || '';
      d.statusLabel = STATUS_LABEL[d.status] || '';
      this.setData({ detail: d });
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  goBack() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.switchTab({ url: '/pages/lost/lost' });
  },

  goUserProfile() {
    const userId = this.data.detail.userId;
    if (app.globalData.userInfo && userId === app.globalData.userInfo.id) {
      wx.switchTab({ url: '/pages/mine/mine' });
    } else {
      wx.navigateTo({ url: '/pages/userProfile/userProfile?userId=' + userId });
    }
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url;
    const urls = this.data.detail.images || [];
    if (url) wx.previewImage({ current: url, urls });
  },

  onContact() {
    const item = this.data.detail;
    if (!item || !item.userId) return;
    if (!app.globalData.userInfo) { app.login(() => this.onContact()); return; }
    wx.navigateTo({
      url: '/pages/chatDetail/chatDetail?targetUserId=' + item.userId +
        '&nickName=' + encodeURIComponent(item.userName || '') +
        '&avatarUrl=' + encodeURIComponent(item.userAvatar || '')
    });
  },

  onCopyWechat() {
    wx.setClipboardData({
      data: this.data.detail.contactWechat,
      success: () => wx.showToast({ title: '微信号已复制', icon: 'none' })
    });
  },

  onCallPhone() {
    callWithMask(this.data.detail.contactPhone);
  },

  onResolve() {
    const d = this.data.detail;
    wx.showModal({
      title: '标记已找到',
      content: '确认这只毛孩子已经找到/认领了吗？',
      confirmColor: '#C67A52',
      success: (res) => {
        if (!res.confirm) return;
        api.resolveLostFound(d.id).then(() => {
          wx.showToast({ title: '已标记找到', icon: 'success' });
          this.loadDetail(d.id);
        }).catch(() => {});
      }
    });
  },

  onReport() {
    const d = this.data.detail;
    if (!d) return;
    if (!app.globalData.userInfo) { app.login(() => this.onReport()); return; }
    const reasons = ['虚假信息', '不当内容', '其他'];
    wx.showActionSheet({
      itemList: reasons,
      success: (res) => {
        api.createReport({ targetType: 'lost', targetId: d.id, reason: reasons[res.tapIndex] })
          .then(() => wx.showToast({ title: '举报已提交，感谢反馈', icon: 'none' }))
          .catch(() => {});
      }
    });
  },

  onShareAppMessage() {
    const d = this.data.detail;
    return {
      title: d ? d.title : '寻宠信息',
      path: '/pages/lostDetail/lostDetail?id=' + (d ? d.id : '')
    };
  }
});
