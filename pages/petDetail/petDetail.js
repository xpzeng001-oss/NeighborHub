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

const formatTime = d => {
  const df = Date.now() - d;
  if (df < 60000) return '刚刚';
  if (df < 3600000) return Math.floor(df / 60000) + '分钟前';
  if (df < 86400000) return Math.floor(df / 3600000) + '小时前';
  if (df < 604800000) return Math.floor(df / 86400000) + '天前';
  const m = d.getMonth() + 1, day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
};

const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const GENDER_LABEL = { male: '弟弟', female: '妹妹', unknown: '未知' };
const STATUS_LABEL = { available: '待领养', adopting: '申请中', adopted: '已领养', removed: '已下架' };
const APP_STATUS_LABEL = { pending: '申请待审核', approved: '申请已通过', rejected: '申请被拒绝', withdrawn: '申请已撤回' };

Page({
  data: {
    statusBarHeight: 44,
    detail: null,
    healthTags: []
  },

  onLoad(options) {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight });
    if (options.id) {
      this.petId = options.id;
      this.loadDetail(options.id);
    }
  },

  onShow() {
    if (this.petId) this.loadDetail(this.petId);
  },

  async loadDetail(id) {
    try {
      const d = await api.getPetDetail(id);
      d.speciesLabel = SPECIES_LABEL[d.species] || '其他';
      d.genderLabel = GENDER_LABEL[d.gender] || '未知';
      d.statusLabel = STATUS_LABEL[d.status] || '';
      d.appStatusLabel = APP_STATUS_LABEL[d.myApplicationStatus] || '';
      d.createdAtText = d.createdAt ? formatTime(new Date(d.createdAt)) : '';
      const healthTags = [];
      if (d.sterilized) healthTags.push('已绝育');
      if (d.vaccinated) healthTags.push('已打疫苗');
      if (d.dewormed) healthTags.push('已驱虫');
      this.setData({ detail: d, healthTags });
    } catch (err) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  goBack() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.switchTab({ url: '/pages/index/index' });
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

  onFavorite() {
    const d = this.data.detail;
    if (!app.globalData.userInfo) { app.login(() => this.onFavorite()); return; }
    api.togglePetFavorite(d.id).then(res => {
      this.setData({ 'detail.isFavorited': res.isFavorited });
      wx.showToast({ title: res.isFavorited ? '已收藏' : '已取消收藏', icon: 'none' });
    }).catch(() => {});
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

  // 申请领养（阶段二：内联轻量申请；阶段四升级为完整申请表页）
  onApply() {
    const d = this.data.detail;
    if (!app.globalData.userInfo) { app.login(() => this.onApply()); return; }
    if (d.isOwner) { wx.showToast({ title: '不能申请自己发布的宠物', icon: 'none' }); return; }
    if (d.myApplicationStatus === 'pending') { wx.showToast({ title: '你已提交申请，请耐心等待', icon: 'none' }); return; }
    if (d.status === 'adopted' || d.status === 'removed') { wx.showToast({ title: '该宠物已不可申请', icon: 'none' }); return; }
    wx.navigateTo({ url: '/pages/adoptionApply/adoptionApply?petId=' + d.id + '&title=' + encodeURIComponent(d.title) });
  },

  onMarkAdopted() {
    const d = this.data.detail;
    wx.showModal({
      title: '标记已领养',
      content: '确定该宠物已被领养吗？标记后其余待审核申请将被自动关闭。',
      confirmColor: '#C67A52',
      success: (res) => {
        if (!res.confirm) return;
        api.markPetAdopted(d.id).then(() => {
          wx.showToast({ title: '已标记领养', icon: 'success' });
          this.loadDetail(d.id);
        }).catch(() => {});
      }
    });
  },

  onReport() {
    const d = this.data.detail;
    if (!d) return;
    if (!app.globalData.userInfo) { app.login(() => this.onReport()); return; }
    const reasons = ['虚假信息', '涉嫌买卖 / 营利', '不当内容', '其他'];
    wx.showActionSheet({
      itemList: reasons,
      success: (res) => {
        api.createReport({ targetType: 'pet', targetId: d.id, reason: reasons[res.tapIndex] })
          .then(() => wx.showToast({ title: '举报已提交，感谢反馈', icon: 'none' }))
          .catch(() => {});
      }
    });
  },

  onShareAppMessage() {
    const d = this.data.detail;
    return {
      title: d ? d.title : '宠物领养',
      path: '/pages/petDetail/petDetail?id=' + (d ? d.id : '')
    };
  }
});
