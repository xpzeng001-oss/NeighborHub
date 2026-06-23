// pages/about/about.js
Page({
  data: {
    features: [
      { icon: 'paw-print', color: '#C67A52', title: '宠物领养', desc: '发布与申请领养，给毛孩子一个家' },
      { icon: 'heart', color: '#E0506A', title: '走失寻回', desc: '丢失 / 寻获信息墙，帮毛孩子回家' },
      { icon: 'handshake', color: '#4A90D9', title: '送养审核', desc: '送养人审核领养申请，对毛孩子负责' },
      { icon: 'message-circle', color: '#5B9E6F', title: '私信沟通', desc: '领养人与送养人直接沟通约定交接' }
    ]
  },

  goFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  }
});
