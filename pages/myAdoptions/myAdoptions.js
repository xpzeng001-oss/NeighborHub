// pages/myAdoptions/myAdoptions.js
const api = require('../../utils/api');

const STATUS = { pending: '待处理', approved: '已通过', rejected: '已拒绝', withdrawn: '已撤回' };

Page({
  data: {
    statusBarHeight: 44,
    activeTab: 'mine',
    mineList: [],
    receivedList: []
  },

  onLoad(options) {
    const r = wx.getMenuButtonBoundingClientRect();
    this.setData({
      statusBarHeight: r.top,
      activeTab: options.tab === 'received' ? 'received' : 'mine'
    });
  },

  onShow() { this.load(); },

  async load() {
    try {
      if (this.data.activeTab === 'mine') {
        const data = await api.getMyAdoptions();
        this.setData({ mineList: (data.list || []).map(a => ({ ...a, statusLabel: STATUS[a.status] || '' })) });
      } else {
        const data = await api.getReceivedAdoptions();
        this.setData({ receivedList: (data.list || []).map(a => ({ ...a, statusLabel: STATUS[a.status] || '' })) });
      }
    } catch (e) {
      console.log('加载申请失败', e);
    }
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.tab });
    this.load();
  },

  goBack() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.switchTab({ url: '/pages/mine/mine' });
  },

  goPet(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/petDetail/petDetail?id=' + id });
  },

  contact(e) {
    const u = e.currentTarget.dataset.user;
    if (!u || !u.id) return;
    wx.navigateTo({
      url: '/pages/chatDetail/chatDetail?targetUserId=' + u.id +
        '&nickName=' + encodeURIComponent(u.nickName || '') +
        '&avatarUrl=' + encodeURIComponent(u.avatarUrl || '')
    });
  },

  onApprove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '通过申请',
      content: '确认通过该领养申请吗？通过后可与申请人私信约定交接。',
      confirmColor: '#C67A52',
      success: (res) => {
        if (res.confirm) api.approveAdoption(id).then(() => { wx.showToast({ title: '已通过', icon: 'success' }); this.load(); }).catch(() => {});
      }
    });
  },

  onReject(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '拒绝申请',
      editable: true,
      placeholderText: '拒绝理由（选填）',
      confirmColor: '#C67A52',
      success: (res) => {
        if (res.confirm) api.rejectAdoption(id, { reason: res.content || '' }).then(() => { wx.showToast({ title: '已拒绝', icon: 'none' }); this.load(); }).catch(() => {});
      }
    });
  },

  onWithdraw(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '撤回申请',
      content: '确定撤回该领养申请吗？',
      success: (res) => {
        if (res.confirm) api.withdrawAdoption(id).then(() => { wx.showToast({ title: '已撤回', icon: 'none' }); this.load(); }).catch(() => {});
      }
    });
  }
});
