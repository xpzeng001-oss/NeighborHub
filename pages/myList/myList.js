// pages/myList/myList.js
const app = getApp();
const api = require('../../utils/api');

const TITLES = { pet: '我发布的领养', favorite: '我的收藏' };
const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const STATUS_LABEL = { available: '待领养', adopting: '申请中', adopted: '已领养', removed: '已下架' };

Page({
  data: {
    type: 'pet',
    title: '',
    list: [],
    loading: true
  },

  onLoad(options) {
    const type = options.type === 'favorite' ? 'favorite' : 'pet';
    this.setData({ type, title: TITLES[type] });
    wx.setNavigationBarTitle({ title: TITLES[type] });
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    const userInfo = app.globalData.userInfo;
    if (!userInfo) { this.setData({ loading: false, list: [] }); return; }
    this.setData({ loading: true });
    try {
      let result;
      if (this.data.type === 'favorite') {
        result = await api.getMyPetFavorites({ pageSize: 50 });
      } else {
        result = await api.getPets({ userId: userInfo.id, pageSize: 50 });
      }
      const list = (result.list || []).map(p => ({
        ...p,
        speciesLabel: SPECIES_LABEL[p.species] || '其他',
        statusLabel: STATUS_LABEL[p.status] || ''
      }));
      this.setData({ list, loading: false });
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/petDetail/petDetail?id=' + id });
  },

  editPet(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/publish/publish?editId=' + id });
  },

  deletePet(e) {
    const { id, index } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认下架',
      content: '下架后将不再展示，确认吗？',
      confirmColor: '#C67A52',
      confirmText: '下架',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await api.deletePet(id);
          wx.showToast({ title: '已下架', icon: 'success' });
          const list = this.data.list.filter((_, i) => i !== index);
          this.setData({ list });
        } catch (e) {
          wx.showToast({ title: '操作失败', icon: 'none' });
        }
      }
    });
  }
});
