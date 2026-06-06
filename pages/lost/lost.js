// pages/lost/lost.js —— 寻宠 · 走失寻回
const app = getApp();
const api = require('../../utils/api');

const TYPE_TABS = [
  { id: 'all', name: '全部' },
  { id: 'lost', name: '寻找走失' },
  { id: 'found', name: '发现待认领' }
];
const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const TYPE_LABEL = { lost: '走失', found: '寻获' };

Page({
  data: {
    statusBarHeight: 44,
    tabs: TYPE_TABS,
    activeType: 'all',
    list: [],
    isRefreshing: false
  },

  onLoad() {
    const r = wx.getMenuButtonBoundingClientRect();
    this.setData({ statusBarHeight: r.top });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    this.loadList();
  },

  async loadList() {
    try {
      const params = {};
      const d = app.globalData.currentDistrict;
      if (d && d.id) params.districtId = d.id;
      if (this.data.activeType !== 'all') params.type = this.data.activeType;
      const data = await api.getLostFound(params);
      const list = (data.list || []).map(p => ({
        ...p,
        speciesLabel: SPECIES_LABEL[p.species] || '其他',
        typeLabel: TYPE_LABEL[p.type] || ''
      }));
      this.setData({ list });
    } catch (e) {
      console.log('加载走失列表失败', e);
    }
  },

  switchType(e) {
    this.setData({ activeType: e.currentTarget.dataset.id });
    this.loadList();
  },

  async onRefresh() {
    this.setData({ isRefreshing: true });
    await this.loadList();
    this.setData({ isRefreshing: false });
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url;
    const urls = e.currentTarget.dataset.urls || [url];
    if (url) wx.previewImage({ current: url, urls });
  },

  onContact(e) {
    const item = e.currentTarget.dataset.item;
    if (!item || !item.userId) return;
    if (!app.globalData.userInfo) { app.login(() => this.onContact(e)); return; }
    wx.navigateTo({
      url: '/pages/chatDetail/chatDetail?targetUserId=' + item.userId +
        '&nickName=' + encodeURIComponent(item.userName || '') +
        '&avatarUrl=' + encodeURIComponent(item.userAvatar || '')
    });
  },

  onShareAppMessage() {
    return { title: '帮走失的毛孩子回家', path: '/pages/lost/lost' };
  }
});
