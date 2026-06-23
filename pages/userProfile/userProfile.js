const app = getApp();
const api = require('../../utils/api');

const TABS = [
  { key: 'pet', name: '发布的领养' },
  { key: 'lost', name: '走失 / 寻获' }
];
const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const PET_STATUS = { available: '待领养', adopting: '申请中', adopted: '已领养', removed: '已下架' };
const LOST_STATUS = { searching: '寻找中', resolved: '已找到', closed: '已关闭' };

Page({
  data: {
    userId: null,
    userInfo: null,
    notFound: false,
    tabs: TABS,
    activeTab: 'pet',
    list: [],
    loading: true
  },

  onLoad(options) {
    const uid = Number(options.userId);
    if (!uid || Number.isNaN(uid)) {
      this.setData({ notFound: true, loading: false });
      return;
    }
    this.setData({ userId: uid });
    this.loadUserInfo();
    this.loadList();
  },

  async loadUserInfo() {
    try {
      const userInfo = await api.getUser(this.data.userId);
      if (userInfo.createdAt) userInfo.createdAt = userInfo.createdAt.substring(0, 10);
      this.setData({ userInfo });
      wx.setNavigationBarTitle({ title: userInfo.nickName + ' 的主页' });
    } catch (err) {
      this.setData({ notFound: true, loading: false });
    }
  },

  switchTab(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.activeTab) return;
    this.setData({ activeTab: key, list: [] });
    this.loadList();
  },

  async loadList() {
    this.setData({ loading: true });
    const { userId, activeTab } = this.data;
    try {
      let list;
      if (activeTab === 'pet') {
        const result = await api.getPets({ userId, pageSize: 50 });
        list = (result.list || []).map(p => ({
          ...p, _type: 'pet',
          subLabel: (SPECIES_LABEL[p.species] || '') + (p.breed ? ' · ' + p.breed : ''),
          statusLabel: PET_STATUS[p.status] || ''
        }));
      } else {
        const result = await api.getLostFound({ userId, pageSize: 50 });
        list = (result.list || []).map(p => ({
          ...p, _type: 'lost',
          subLabel: (p.type === 'lost' ? '走失' : '寻获') + ' · ' + (SPECIES_LABEL[p.species] || ''),
          statusLabel: LOST_STATUS[p.status] || ''
        }));
      }
      this.setData({ list, loading: false });
    } catch (err) {
      this.setData({ loading: false });
    }
  },

  goDetail(e) {
    const { id, type } = e.currentTarget.dataset;
    if (type === 'lost') wx.navigateTo({ url: '/pages/lostDetail/lostDetail?id=' + id });
    else wx.navigateTo({ url: '/pages/petDetail/petDetail?id=' + id });
  },

  onSendMessage() {
    const userInfo = app.globalData.userInfo;
    if (!userInfo) { app.login(); return; }
    const { userId } = this.data;
    const target = this.data.userInfo;
    wx.navigateTo({
      url: '/pages/chatDetail/chatDetail?targetUserId=' + userId +
        '&nickName=' + encodeURIComponent(target.nickName) +
        '&avatarUrl=' + encodeURIComponent(target.avatarUrl || '')
    });
  },

  goBack() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.switchTab({ url: '/pages/index/index' });
  }
});
