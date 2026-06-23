Component({
  data: {
    selected: 0,
    show: true,
    unreadCount: 0
  },

  lifetimes: {
    attached() {
      this.fetchUnread();
      this._timer = setInterval(() => {
        this.fetchUnread();
      }, 10000);
    },
    detached() {
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
    }
  },

  methods: {
    _needProfileGuide() {
      const app = getApp();
      const u = app.globalData.userInfo;
      return u && (!u.community || !u.building);
    },
    switchTab(e) {
      wx.switchTab({ url: e.currentTarget.dataset.path });
    },
    goPage(e) {
      const url = e.currentTarget.dataset.path;
      const app = getApp();
      if (!app.globalData.userInfo) {
        app.login(() => {
          wx.navigateTo({ url: url });
        });
        return;
      }
      wx.navigateTo({ url: url });
    },
    onPublishTap() {
      const app = getApp();
      if (!app.globalData.userInfo) { app.login(); return; }
      wx.showActionSheet({
        itemList: ['发布领养', '发布寻宠'],
        success: (res) => {
          if (res.tapIndex === 0) wx.navigateTo({ url: '/pages/publish/publish' });
          else if (res.tapIndex === 1) wx.navigateTo({ url: '/pages/publishLost/publishLost' });
        }
      });
    },
    fetchUnread() {
      const token = wx.getStorageSync('token');
      if (!token) return;
      const app = getApp();
      if (!app || !app.globalData || !app.globalData.baseUrl) return;
      wx.request({
        url: app.globalData.baseUrl + '/api/chat/unread',
        header: { Authorization: 'Bearer ' + token },
        success: (res) => {
          if (res.data && res.data.code === 0 && res.data.data) {
            this.setData({ unreadCount: res.data.data.count || 0 });
          }
        },
        fail: () => {}
      });
    }
  }
});
