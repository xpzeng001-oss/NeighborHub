// pages/publishLost/publishLost.js —— 发布走失/寻获
const app = getApp();
const api = require('../../utils/api');

const typeOptions = [
  { id: 'lost', name: '寻找走失（我家宠物丢了）' },
  { id: 'found', name: '发现待认领（我捡到 / 发现）' }
];
const speciesOptions = [{ id: 'cat', name: '猫' }, { id: 'dog', name: '狗' }, { id: 'other', name: '其他' }];

Page({
  data: {
    statusBarHeight: 44,
    imageList: [],
    typeOptions,
    speciesOptions,
    typeNames: typeOptions.map(t => t.name),
    speciesNames: speciesOptions.map(s => s.name),
    typeIndex: 0,
    speciesIndex: 0,
    publishing: false,
    form: {
      title: '',
      petName: '',
      breed: '',
      features: '',
      lostLocation: '',
      lostDate: '',
      reward: '',
      description: '',
      contactPhone: '',
      contactWechat: ''
    }
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 });
  },

  goBack() { wx.navigateBack(); },

  onInput(e) {
    this.setData({ [`form.${e.currentTarget.dataset.field}`]: e.detail.value });
  },
  onTypeChange(e) { this.setData({ typeIndex: Number(e.detail.value) }); },
  onSpeciesChange(e) { this.setData({ speciesIndex: Number(e.detail.value) }); },
  onDateChange(e) { this.setData({ 'form.lostDate': e.detail.value }); },

  chooseImage() {
    const remain = 9 - this.data.imageList.length;
    if (remain <= 0) return;
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ imageList: [...this.data.imageList, ...res.tempFiles.map(f => f.tempFilePath)] });
      }
    });
  },

  removeImage(e) {
    const index = e.currentTarget.dataset.index;
    const list = this.data.imageList;
    list.splice(index, 1);
    this.setData({ imageList: list });
  },

  async onPublish() {
    if (this.data.publishing) return;
    const token = wx.getStorageSync('token');
    if (!token) { wx.showToast({ title: '请先登录', icon: 'none' }); return; }

    const { form, imageList, typeIndex, speciesIndex } = this.data;
    if (!form.title.trim()) { wx.showToast({ title: '请输入标题', icon: 'none' }); return; }

    this.setData({ publishing: true });
    wx.showLoading({ title: '发布中...' });
    try {
      const locals = imageList.filter(p => !p.startsWith('http'));
      let images = imageList.filter(p => p.startsWith('http'));
      if (locals.length) images = images.concat(await api.uploadImages(locals));

      const district = app.globalData.currentDistrict;
      await api.createLostFound({
        type: typeOptions[typeIndex].id,
        title: form.title.trim(),
        species: speciesOptions[speciesIndex].id,
        petName: form.petName.trim(),
        breed: form.breed.trim(),
        features: form.features.trim(),
        lostLocation: form.lostLocation.trim(),
        lostDate: form.lostDate,
        reward: form.reward.trim(),
        description: form.description.trim(),
        images,
        districtId: (district && district.id) || null,
        contactPhone: form.contactPhone.trim(),
        contactWechat: form.contactWechat.trim()
      });

      wx.hideLoading();
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => wx.switchTab({ url: '/pages/lost/lost' }), 1200);
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: (err && err.message) || '发布失败，请重试', icon: 'none' });
    } finally {
      this.setData({ publishing: false });
    }
  }
});
