// pages/adoptionApply/adoptionApply.js
const api = require('../../utils/api');

Page({
  data: {
    statusBarHeight: 44,
    petId: null,
    petTitle: '',
    acceptVisit: true,
    submitting: false,
    form: {
      selfIntro: '',
      livingCondition: '',
      experience: '',
      message: ''
    }
  },

  onLoad(options) {
    const r = wx.getMenuButtonBoundingClientRect();
    this.setData({
      statusBarHeight: r.top,
      petId: options.petId,
      petTitle: options.title ? decodeURIComponent(options.title) : ''
    });
  },

  goBack() { wx.navigateBack(); },

  onInput(e) {
    this.setData({ [`form.${e.currentTarget.dataset.field}`]: e.detail.value });
  },

  toggleVisit(e) {
    this.setData({ acceptVisit: e.detail.value });
  },

  async onSubmit() {
    if (this.data.submitting) return;
    const { form, petId, acceptVisit } = this.data;
    if (!form.selfIntro.trim()) { wx.showToast({ title: '请填写自我介绍', icon: 'none' }); return; }

    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中...' });
    try {
      await api.createAdoption({
        petId: Number(petId),
        selfIntro: form.selfIntro.trim(),
        livingCondition: form.livingCondition.trim(),
        experience: form.experience.trim(),
        acceptVisit,
        message: form.message.trim()
      });
      wx.hideLoading();
      wx.showToast({ title: '申请已提交', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1200);
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: (err && err.message) || '提交失败', icon: 'none' });
      this.setData({ submitting: false });
    }
  }
});
