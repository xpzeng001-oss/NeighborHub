// pages/search/search.js
const api = require('../../utils/api');

const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const STATUS_LABEL = { available: '待领养', adopting: '申请中', adopted: '已领养' };

Page({
  data: {
    keyword: '',
    searched: false,
    results: [],
    searchHistory: [],
    hotKeywords: ['猫', '狗', '金毛', '中华田园猫', '布偶', '奶猫', '柯基', '泰迪']
  },

  onLoad() {
    const history = wx.getStorageSync('searchHistory') || [];
    this.setData({ searchHistory: history });
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value });
    if (!e.detail.value) {
      this.setData({ searched: false, results: [] });
    }
  },

  async onSearch() {
    const keyword = this.data.keyword.trim();
    if (!keyword) return;

    let history = this.data.searchHistory;
    history = history.filter(h => h !== keyword);
    history.unshift(keyword);
    history = history.slice(0, 10);
    this.setData({ searchHistory: history });
    wx.setStorageSync('searchHistory', history);

    try {
      const data = await api.getPets({ keyword, pageSize: 30 });
      const results = (data.list || []).map(p => ({
        ...p,
        speciesLabel: SPECIES_LABEL[p.species] || '其他',
        statusLabel: STATUS_LABEL[p.status] || ''
      }));
      this.setData({ results, searched: true });
    } catch (err) {
      this.setData({ results: [], searched: true });
    }
  },

  onHistoryTap(e) {
    const keyword = e.currentTarget.dataset.keyword;
    this.setData({ keyword });
    this.onSearch();
  },

  clearKeyword() {
    this.setData({ keyword: '', searched: false, results: [] });
  },

  clearHistory() {
    this.setData({ searchHistory: [] });
    wx.removeStorageSync('searchHistory');
  },

  goBack() {
    wx.navigateBack();
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/petDetail/petDetail?id=' + id });
  }
});
