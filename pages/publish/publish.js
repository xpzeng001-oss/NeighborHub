// pages/publish/publish.js —— 发布领养
const app = getApp();
const api = require('../../utils/api');

const speciesOptions = [{ id: 'cat', name: '猫' }, { id: 'dog', name: '狗' }, { id: 'other', name: '其他' }];
const genderOptions = [{ id: 'female', name: '妹妹（母）' }, { id: 'male', name: '弟弟（公）' }, { id: 'unknown', name: '未知' }];

Page({
  data: {
    statusBarHeight: 44,
    editId: null,
    imageList: [],
    speciesOptions,
    genderOptions,
    speciesNames: speciesOptions.map(s => s.name),
    genderNames: genderOptions.map(g => g.name),
    speciesIndex: 0,
    genderIndex: 0,
    sterilized: false,
    vaccinated: false,
    dewormed: false,
    publishing: false,
    form: {
      title: '',
      breed: '',
      ageText: '',
      adoptionFee: '',
      description: '',
      healthNote: '',
      contactPhone: '',
      contactWechat: ''
    }
  },

  onLoad(options) {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 });
    if (options.editId) {
      this.setData({ editId: Number(options.editId) });
      wx.setNavigationBarTitle({ title: '编辑领养信息' });
      this.loadForEdit(Number(options.editId));
    }
  },

  async loadForEdit(id) {
    try {
      wx.showLoading({ title: '加载中...' });
      const p = await api.getPetDetail(id);
      this.setData({
        imageList: p.images || [],
        speciesIndex: Math.max(0, speciesOptions.findIndex(s => s.id === p.species)),
        genderIndex: Math.max(0, genderOptions.findIndex(g => g.id === p.gender)),
        sterilized: !!p.sterilized,
        vaccinated: !!p.vaccinated,
        dewormed: !!p.dewormed,
        'form.title': p.title || '',
        'form.breed': p.breed || '',
        'form.ageText': p.ageText || '',
        'form.adoptionFee': p.adoptionFee ? String(p.adoptionFee) : '',
        'form.description': p.description || '',
        'form.healthNote': p.healthNote || '',
        'form.contactPhone': p.contactPhone || '',
        'form.contactWechat': p.contactWechat || ''
      });
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  goBack() { wx.navigateBack(); },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onSpeciesChange(e) { this.setData({ speciesIndex: Number(e.detail.value) }); },
  onGenderChange(e) { this.setData({ genderIndex: Number(e.detail.value) }); },
  toggleSterilized() { this.setData({ sterilized: !this.data.sterilized }); },
  toggleVaccinated() { this.setData({ vaccinated: !this.data.vaccinated }); },
  toggleDewormed() { this.setData({ dewormed: !this.data.dewormed }); },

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

    const { form, imageList, speciesIndex, genderIndex, editId } = this.data;
    if (!form.title.trim()) { wx.showToast({ title: '请输入标题', icon: 'none' }); return; }
    if (imageList.length === 0) { wx.showToast({ title: '请上传至少一张照片', icon: 'none' }); return; }

    this.setData({ publishing: true });
    wx.showLoading({ title: editId ? '保存中...' : '发布中...' });
    try {
      const existing = imageList.filter(p => p.startsWith('http'));
      const locals = imageList.filter(p => !p.startsWith('http'));
      let uploaded = [];
      if (locals.length > 0) uploaded = await api.uploadImages(locals);
      const images = existing.concat(uploaded);

      const district = app.globalData.currentDistrict;
      const data = {
        title: form.title.trim(),
        species: speciesOptions[speciesIndex].id,
        gender: genderOptions[genderIndex].id,
        breed: form.breed.trim(),
        ageText: form.ageText.trim(),
        sterilized: this.data.sterilized,
        vaccinated: this.data.vaccinated,
        dewormed: this.data.dewormed,
        healthNote: form.healthNote.trim(),
        description: form.description.trim(),
        images,
        adoptionFee: Number(form.adoptionFee) || 0,
        districtId: (district && district.id) || null,
        contactPhone: form.contactPhone.trim(),
        contactWechat: form.contactWechat.trim()
      };

      if (editId) await api.updatePet(editId, data);
      else await api.createPet(data);

      wx.hideLoading();
      wx.showToast({ title: editId ? '保存成功' : '发布成功', icon: 'success' });
      setTimeout(() => {
        if (editId) wx.navigateBack();
        else wx.switchTab({ url: '/pages/index/index' });
      }, 1200);
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: (err && err.message) || '发布失败，请重试', icon: 'none' });
    } finally {
      this.setData({ publishing: false });
    }
  }
});
