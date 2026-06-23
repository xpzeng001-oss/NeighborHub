// pages/index/index.js
const app = getApp();
const api = require('../../utils/api');

const speciesTabs = [
  { id: 'all', name: '全部' },
  { id: 'cat', name: '猫' },
  { id: 'dog', name: '狗' },
  { id: 'other', name: '其他' }
];

const SPECIES_LABEL = { cat: '猫', dog: '狗', other: '其他' };
const STATUS_LABEL = { available: '待领养', adopting: '申请中', adopted: '已领养' };

Page({
  data: {
    statusBarHeight: 44,
    navHeight: 32,
    currentDistrict: '选择地区',
    districts: [],
    showDistrictPicker: false,
    banners: [{ id: 0, image: '/images/banner-card.jpg', link: '' }],
    speciesTabs,
    activeSpecies: 'all',
    pets: [],
    leftPets: [],
    rightPets: [],
    isRefreshing: false,
    hasMore: true,
    loadingMore: false,
    page: 1,
    pageSize: 20
  },

  onLoad() {
    this.loadBanners();
    const menuRect = wx.getMenuButtonBoundingClientRect();
    const district = app.globalData.currentDistrict;
    this.setData({
      statusBarHeight: menuRect.top,
      navHeight: menuRect.height,
      districts: app.globalData.districts || [],
      currentDistrict: (district && district.name) || '选择地区'
    });
    this.loadDistricts().then(() => {
      if (!app.globalData.currentDistrict && (app.globalData.districts || []).length > 0) {
        const first = app.globalData.districts[0];
        app.globalData.currentDistrict = first;
        wx.setStorageSync('currentDistrict', first);
        this.setData({ currentDistrict: first.name });
      }
      this.loadPets();
    });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.loadPets();
  },

  async loadDistricts() {
    try {
      const data = await api.getDistricts();
      const list = data.list || data || [];
      if (list.length > 0) {
        app.globalData.districts = list;
        this.setData({ districts: list });
      }
    } catch (e) {}
  },

  async loadBanners() {
    try {
      const data = await api.getBanners();
      const list = data.list || [];
      if (list.length > 0) this.setData({ banners: list });
    } catch (e) {}
  },

  onBannerTap(e) {
    const link = e.currentTarget.dataset.link;
    if (link) wx.navigateTo({ url: link });
  },

  async loadPets(loadMore = false) {
    if (loadMore && (!this.data.hasMore || this.data.loadingMore)) return;
    if (loadMore) this.setData({ loadingMore: true });
    try {
      const pageSize = this.data.pageSize;
      const page = loadMore ? this.data.page + 1 : 1;
      const params = { page, pageSize };
      const district = app.globalData.currentDistrict;
      if (district && district.id) params.districtId = district.id;
      if (this.data.activeSpecies !== 'all') params.species = this.data.activeSpecies;

      const data = await api.getPets(params);
      const newList = (data.list || []).map(p => ({
        ...p,
        speciesLabel: SPECIES_LABEL[p.species] || '其他',
        statusLabel: STATUS_LABEL[p.status] || ''
      }));
      const pets = loadMore ? this.data.pets.concat(newList) : newList;

      const left = [], right = [];
      pets.forEach((item, index) => { (index % 2 === 0 ? left : right).push(item); });

      this.setData({
        pets,
        leftPets: left,
        rightPets: right,
        page,
        hasMore: newList.length >= pageSize,
        loadingMore: false
      });
    } catch (err) {
      console.log('加载领养列表失败', err);
      this.setData({ loadingMore: false });
    }
  },

  onLoadMore() { this.loadPets(true); },

  // 图片加载：按真实宽高算高度，封顶 3:4
  onImgLoad(e) {
    const { col, idx } = e.currentTarget.dataset;
    const { width, height } = e.detail;
    if (!width || !height) return;
    const COL_W = 335;
    const ratio = Math.min(height / width, 4 / 3);
    const imgHeight = Math.round(COL_W * ratio);
    const key = col === 'left' ? 'leftPets' : 'rightPets';
    const list = this.data[key];
    if (!list[idx] || list[idx].imgHeight === imgHeight) return;
    this.setData({ [`${key}[${idx}].imgHeight`]: imgHeight });
  },

  onSpeciesChange(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ activeSpecies: id });
    this.loadPets();
  },

  async onRefresh() {
    this.setData({ isRefreshing: true });
    await this.loadPets();
    this.setData({ isRefreshing: false });
  },

  onDistrictTap() { this.setData({ showDistrictPicker: true }); },
  closePicker() { this.setData({ showDistrictPicker: false }); },
  selectDistrict(e) {
    const item = e.currentTarget.dataset.item;
    app.globalData.currentDistrict = item;
    wx.setStorageSync('currentDistrict', item);
    this.setData({ currentDistrict: item.name, showDistrictPicker: false });
    this.loadPets();
    wx.showToast({ title: '已切换至' + item.name, icon: 'none' });
  },

  goSearch() { wx.navigateTo({ url: '/pages/search/search' }); },
  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/petDetail/petDetail?id=' + id });
  },

  onShareAppMessage() {
    return { title: '邻里宠物领养救助 - 给毛孩子一个家', path: '/pages/index/index' };
  }
});
