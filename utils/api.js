const request = (options) => {
  return new Promise((resolve, reject) => {
    const app = getApp();
    const token = wx.getStorageSync('token');
    const fullUrl = app.globalData.baseUrl + options.url;
    console.log('[API] 请求:', options.method || 'GET', fullUrl);
    wx.request({
      url: fullUrl,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(options.header || {})
      },
      success(res) {
        console.log('[API] 响应:', fullUrl, 'statusCode:', res.statusCode, 'code:', res.data && res.data.code);
        try {
          if (res.data && res.data.code === 0) {
            resolve(res.data.data);
          } else if (res.data && res.data.code === 401) {
            wx.removeStorageSync('token'); wx.removeStorageSync('userInfo');
            app.globalData.userInfo = null; app.globalData.token = '';
            app.login(); reject(res.data);
          } else {
            wx.showToast({ title: (res.data && res.data.message) || '请求失败', icon: 'none' });
            reject(res.data || { message: '请求失败' });
          }
        } catch (e) {
          console.log('[API] 解析异常:', e.message);
          reject({ message: '响应解析失败' });
        }
      },
      fail(err) {
        console.log('[API] 请求失败:', fullUrl, JSON.stringify(err));
        wx.showToast({ title: '网络错误', icon: 'none' }); reject(err);
      }
    });
  });
};

const uploadImage = (filePath) => {
  return new Promise((resolve, reject) => {
    const app = getApp();
    const token = wx.getStorageSync('token');
    wx.uploadFile({
      url: app.globalData.baseUrl + '/api/upload',
      filePath, name: 'file',
      header: token ? { Authorization: 'Bearer ' + token } : {},
      success(res) {
        try {
          const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          if (data.code === 0) { resolve(data.data.url); }
          else { wx.showToast({ title: data.message || '上传失败', icon: 'none' }); reject(new Error(data.message)); }
        } catch (e) {
          reject({ message: '上传响应解析失败' });
        }
      },
      fail(err) { wx.showToast({ title: '图片上传失败', icon: 'none' }); reject(err); }
    });
  });
};

const uploadImages = async (filePaths, onProgress) => {
  const urls = [];
  for (let i = 0; i < filePaths.length; i++) {
    if (onProgress) onProgress(i + 1, filePaths.length);
    urls.push(await uploadImage(filePaths[i]));
  }
  return urls;
};

// 宠物领养
const getPets            = (params)   => request({ url: '/api/pets', data: params });
const getPetDetail       = (id)       => request({ url: '/api/pets/' + id });
const createPet          = (data)     => request({ url: '/api/pets', method: 'POST', data });
const updatePet          = (id, data) => request({ url: '/api/pets/' + id, method: 'PUT', data });
const deletePet          = (id)       => request({ url: '/api/pets/' + id, method: 'DELETE' });
const togglePetFavorite  = (id)       => request({ url: '/api/pets/' + id + '/favorite', method: 'POST' });
const markPetAdopted     = (id)       => request({ url: '/api/pets/' + id + '/adopted', method: 'PUT' });
const getMyPetFavorites  = (params)   => request({ url: '/api/pets/favorites', data: params });

// 走失寻回
const getLostFound       = (params)   => request({ url: '/api/lost-found', data: params });
const getLostFoundDetail = (id)       => request({ url: '/api/lost-found/' + id });
const createLostFound    = (data)     => request({ url: '/api/lost-found', method: 'POST', data });
const updateLostFound    = (id, data) => request({ url: '/api/lost-found/' + id, method: 'PUT', data });
const deleteLostFound    = (id)       => request({ url: '/api/lost-found/' + id, method: 'DELETE' });
const resolveLostFound   = (id)       => request({ url: '/api/lost-found/' + id + '/resolve', method: 'PUT' });

// 领养申请
const createAdoption       = (data)     => request({ url: '/api/adoptions', method: 'POST', data });
const getMyAdoptions       = ()         => request({ url: '/api/adoptions/mine' });
const getReceivedAdoptions = ()         => request({ url: '/api/adoptions/received' });
const approveAdoption      = (id)       => request({ url: '/api/adoptions/' + id + '/approve', method: 'PUT' });
const rejectAdoption       = (id, data) => request({ url: '/api/adoptions/' + id + '/reject', method: 'PUT', data });
const withdrawAdoption     = (id)       => request({ url: '/api/adoptions/' + id + '/withdraw', method: 'PUT' });

// 用户 / 地区
const getUser       = (id)       => request({ url: '/api/users/' + id });
const updateUser    = (id, data) => request({ url: '/api/users/' + id, method: 'PUT', data });
const getDistricts  = ()         => request({ url: '/api/communities/districts' });
const getBanners    = ()         => request({ url: '/api/banners' });

// 举报 / 反馈
const getReports    = (params)  => request({ url: '/api/reports', data: params });
const createReport  = (data)    => request({ url: '/api/reports', method: 'POST', data });
const getFeedbacks  = (params)  => request({ url: '/api/feedbacks', data: params });
const createFeedback = (data)   => request({ url: '/api/feedbacks', method: 'POST', data });

// 聊天
const getConversations    = ()           => request({ url: '/api/chat/conversations' });
const createConversation  = (data)       => request({ url: '/api/chat/conversations', method: 'POST', data });
const getMessages         = (id, params) => request({ url: '/api/chat/conversations/' + id + '/messages', data: params });
const sendMessage         = (id, data)   => request({ url: '/api/chat/conversations/' + id + '/messages', method: 'POST', data });
const markConversationRead = (id)        => request({ url: '/api/chat/conversations/' + id + '/read', method: 'PUT' });

// 微信群（管理后台使用；端点待 admin 适配时处理）
const getWechatGroups    = (params)     => request({ url: '/api/wechat-groups', data: params });
const createWechatGroup  = (data)       => request({ url: '/api/wechat-groups', method: 'POST', data });
const updateWechatGroup  = (id, data)   => request({ url: '/api/wechat-groups/' + id, method: 'PUT', data });
const deleteWechatGroup  = (id)         => request({ url: '/api/wechat-groups/' + id, method: 'DELETE' });

// 管理后台
const getAdminCommunityApplications = (params) => request({ url: '/api/admin/community-applications', data: params });
const handleCommunityApplication = (id, data) => request({ url: '/api/admin/community-applications/' + id, method: 'PUT', data });
const getAdminStats = () => request({ url: '/api/admin/stats' });
const getAdminDashboard = (params) => request({ url: '/api/admin/dashboard', data: params });
const getAdminReports = (params) => request({ url: '/api/admin/reports', data: params });
const handleAdminReport = (id, data) => request({ url: '/api/admin/reports/' + id, method: 'PUT', data });
const getAdminContent = (params) => request({ url: '/api/admin/content', data: params });
const takedownContent = (type, id, data) => request({ url: '/api/admin/content/' + type + '/' + id + '/takedown', method: 'PUT', data });
const restoreContent = (type, id) => request({ url: '/api/admin/content/' + type + '/' + id + '/restore', method: 'PUT' });
const toggleContentTop = (type, id) => request({ url: '/api/admin/content/' + type + '/' + id + '/top', method: 'PUT' });
const getAdminUsers = (params) => request({ url: '/api/admin/users', data: params });
const banUser = (id, data) => request({ url: '/api/admin/users/' + id + '/ban', method: 'PUT', data });
const unbanUser = (id) => request({ url: '/api/admin/users/' + id + '/unban', method: 'PUT' });
const getAdminCommunities = (params) => request({ url: '/api/admin/communities', data: params });
const createAdminCommunity = (data) => request({ url: '/api/admin/communities', method: 'POST', data });
const deleteAdminCommunity = (id) => request({ url: '/api/admin/communities/' + id, method: 'DELETE' });
const assignCommunityDistrict = (id, data) => request({ url: '/api/admin/communities/' + id + '/district', method: 'PUT', data });
const getAdminDistricts = () => request({ url: '/api/admin/districts' });
const createAdminDistrict = (data) => request({ url: '/api/admin/districts', method: 'POST', data });
const deleteAdminDistrict = (id) => request({ url: '/api/admin/districts/' + id, method: 'DELETE' });

module.exports = {
  uploadImage, uploadImages,
  getPets, getPetDetail, createPet, updatePet, deletePet, togglePetFavorite, markPetAdopted, getMyPetFavorites,
  getLostFound, getLostFoundDetail, createLostFound, updateLostFound, deleteLostFound, resolveLostFound,
  createAdoption, getMyAdoptions, getReceivedAdoptions, approveAdoption, rejectAdoption, withdrawAdoption,
  getUser, updateUser, getDistricts, getBanners,
  getReports, createReport, getFeedbacks, createFeedback,
  getConversations, createConversation, getMessages, sendMessage, markConversationRead,
  getWechatGroups, createWechatGroup, updateWechatGroup, deleteWechatGroup,
  getAdminCommunityApplications, handleCommunityApplication,
  getAdminStats, getAdminDashboard, getAdminReports, handleAdminReport, getAdminContent,
  takedownContent, restoreContent, toggleContentTop,
  getAdminUsers, banUser, unbanUser,
  getAdminCommunities, createAdminCommunity, deleteAdminCommunity, assignCommunityDistrict,
  getAdminDistricts, createAdminDistrict, deleteAdminDistrict
};
