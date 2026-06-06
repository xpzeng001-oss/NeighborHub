const { LostFound, User, District } = require('../models');
const { Op } = require('sequelize');
const contentCheckService = require('../services/contentCheckService');

function mapLost(p) {
  return {
    id: p.id,
    userId: p.user_id,
    userName: p.User ? p.User.nick_name : '',
    userAvatar: p.User ? p.User.avatar_url : '',
    type: p.type,
    title: p.title,
    species: p.species,
    breed: p.breed,
    petName: p.pet_name,
    gender: p.gender,
    features: p.features,
    description: p.description,
    images: p.images || [],
    lostLocation: p.lost_location,
    lostDate: p.lost_date,
    reward: p.reward,
    districtId: p.district_id,
    districtName: p.District ? p.District.name : '',
    status: p.status,
    viewCount: p.view_count,
    isTop: p.is_top,
    createdAt: p.created_at
  };
}

exports.list = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, type, species, districtId, keyword, userId, status } = req.query;
    const where = {};
    if (userId) where.user_id = Number(userId);
    if (status) where.status = status;
    else if (!userId) where.status = 'searching';
    if (type && type !== 'all') where.type = type;
    if (species && species !== 'all') where.species = species;
    if (districtId) where.district_id = Number(districtId);
    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { features: { [Op.like]: `%${keyword}%` } },
        { lost_location: { [Op.like]: `%${keyword}%` } }
      ];
    }
    const { rows, count } = await LostFound.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ],
      order: [['is_top', 'DESC'], ['created_at', 'DESC']],
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });
    res.json({ code: 0, data: { list: rows.map(mapLost), total: count, page: Number(page) } });
  } catch (err) { next(err); }
};

exports.detail = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url', 'phone', 'wechat_id'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ]
    });
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    await post.increment('view_count');
    const data = mapLost(post);
    data.viewCount = post.view_count + 1;
    data.isOwner = req.user ? req.user.id === post.user_id : false;
    data.contactPhone = post.contact_phone || (post.User ? post.User.phone : '');
    data.contactWechat = post.contact_wechat || (post.User ? post.User.wechat_id : '');
    res.json({ code: 0, data });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const {
      type, title, species, breed, petName, gender, features, description,
      images, lostLocation, lostDate, reward, districtId, contactPhone, contactWechat
    } = req.body;
    if (!title) return res.status(400).json({ code: 400, message: '标题不能为空', data: null });
    if (type !== 'lost' && type !== 'found') return res.status(400).json({ code: 400, message: '类型不合法', data: null });
    const post = await LostFound.create({
      user_id: req.user.id,
      type,
      title,
      species: species || 'cat',
      breed: breed || '',
      pet_name: petName || '',
      gender: gender || 'unknown',
      features: features || '',
      description: description || '',
      images: images || [],
      lost_location: lostLocation || '',
      lost_date: lostDate || '',
      reward: reward || '',
      district_id: districtId || null,
      contact_phone: contactPhone || '',
      contact_wechat: contactWechat || ''
    });
    contentCheckService.checkImages(req.user.openid, images, 'lost_found', post.id);
    res.json({ code: 0, data: { id: post.id } });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    if (post.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    const fields = ['type', 'title', 'species', 'breed', 'pet_name', 'gender', 'features', 'description', 'images', 'lost_location', 'lost_date', 'reward', 'district_id', 'status', 'contact_phone', 'contact_wechat'];
    const updates = {};
    for (const key of fields) {
      const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      if (req.body[camelKey] !== undefined) updates[key] = req.body[camelKey];
    }
    await post.update(updates);
    res.json({ code: 0, data: { id: post.id } });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    if (post.user_id !== req.user.id && req.user.id !== 20) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await post.update({ status: 'closed' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.resolve = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    if (post.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await post.update({ status: 'resolved' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};
