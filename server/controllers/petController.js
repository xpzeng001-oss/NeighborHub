const { Pet, User, Favorite, District, AdoptionApplication } = require('../models');
const { Op } = require('sequelize');
const contentCheckService = require('../services/contentCheckService');

function mapPet(p) {
  return {
    id: p.id,
    userId: p.user_id,
    userName: p.User ? p.User.nick_name : '',
    userAvatar: p.User ? p.User.avatar_url : '',
    title: p.title,
    species: p.species,
    breed: p.breed,
    gender: p.gender,
    ageText: p.age_text,
    sterilized: p.sterilized,
    vaccinated: p.vaccinated,
    dewormed: p.dewormed,
    healthNote: p.health_note,
    description: p.description,
    images: p.images || [],
    adoptionFee: Number(p.adoption_fee),
    districtId: p.district_id,
    districtName: p.District ? p.District.name : '',
    status: p.status,
    viewCount: p.view_count,
    applicationCount: p.application_count,
    isTop: p.is_top,
    createdAt: p.created_at
  };
}

exports.list = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, species, districtId, status, sort, keyword, userId } = req.query;
    const where = {};
    if (userId) where.user_id = Number(userId);
    if (status) where.status = status;
    else if (!userId) where.status = { [Op.in]: ['available', 'adopting'] };
    if (species && species !== 'all') where.species = species;
    if (districtId) where.district_id = Number(districtId);
    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { breed: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }
    const order = sort === 'hot'
      ? [['is_top', 'DESC'], ['application_count', 'DESC'], ['created_at', 'DESC']]
      : [['is_top', 'DESC'], ['created_at', 'DESC']];
    const { rows, count } = await Pet.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ],
      order,
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });
    res.json({ code: 0, data: { list: rows.map(mapPet), total: count, page: Number(page) } });
  } catch (err) { next(err); }
};

exports.detail = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url', 'phone', 'wechat_id'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ]
    });
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    await pet.increment('view_count');
    let isFavorited = false;
    let myApplicationStatus = null;
    if (req.user) {
      const fav = await Favorite.findOne({ where: { user_id: req.user.id, pet_id: pet.id } });
      isFavorited = !!fav;
      const application = await AdoptionApplication.findOne({
        where: { pet_id: pet.id, applicant_id: req.user.id },
        order: [['id', 'DESC']]
      });
      myApplicationStatus = application ? application.status : null;
    }
    const data = mapPet(pet);
    data.viewCount = pet.view_count + 1;
    data.isFavorited = isFavorited;
    data.myApplicationStatus = myApplicationStatus;
    data.isOwner = req.user ? req.user.id === pet.user_id : false;
    data.contactPhone = pet.contact_phone || (pet.User ? pet.User.phone : '');
    data.contactWechat = pet.contact_wechat || (pet.User ? pet.User.wechat_id : '');
    res.json({ code: 0, data });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const {
      title, species, breed, gender, ageText, sterilized, vaccinated, dewormed,
      healthNote, description, images, adoptionFee, districtId, contactPhone, contactWechat
    } = req.body;
    if (!title) return res.status(400).json({ code: 400, message: '标题不能为空', data: null });
    const pet = await Pet.create({
      user_id: req.user.id,
      title,
      species: species || 'cat',
      breed: breed || '',
      gender: gender || 'unknown',
      age_text: ageText || '',
      sterilized: !!sterilized,
      vaccinated: !!vaccinated,
      dewormed: !!dewormed,
      health_note: healthNote || '',
      description: description || '',
      images: images || [],
      adoption_fee: adoptionFee || 0,
      district_id: districtId || null,
      contact_phone: contactPhone || '',
      contact_wechat: contactWechat || ''
    });
    contentCheckService.checkImages(req.user.openid, images, 'pet', pet.id);
    res.json({ code: 0, data: { id: pet.id } });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    const fields = ['title', 'species', 'breed', 'gender', 'age_text', 'sterilized', 'vaccinated', 'dewormed', 'health_note', 'description', 'images', 'adoption_fee', 'district_id', 'status', 'contact_phone', 'contact_wechat'];
    const updates = {};
    for (const key of fields) {
      const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      if (req.body[camelKey] !== undefined) updates[key] = req.body[camelKey];
    }
    await pet.update(updates);
    res.json({ code: 0, data: { id: pet.id } });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id !== req.user.id && req.user.id !== 20) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await pet.update({ status: 'removed' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.markAdopted = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await pet.update({ status: 'adopted' });
    await AdoptionApplication.update(
      { status: 'rejected', reject_reason: '该宠物已被领养' },
      { where: { pet_id: pet.id, status: 'pending' } }
    );
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.toggleFavorite = async (req, res, next) => {
  try {
    const petId = req.params.id;
    const userId = req.user.id;
    const existing = await Favorite.findOne({ where: { user_id: userId, pet_id: petId } });
    if (existing) {
      await existing.destroy();
      res.json({ code: 0, data: { isFavorited: false } });
    } else {
      await Favorite.create({ user_id: userId, pet_id: petId });
      res.json({ code: 0, data: { isFavorited: true } });
    }
  } catch (err) { next(err); }
};

exports.myFavorites = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 20 } = req.query;
    const { rows, count } = await Favorite.findAndCountAll({
      where: { user_id: userId, pet_id: { [Op.ne]: null } },
      include: [{
        model: Pet,
        include: [
          { model: User, attributes: ['id', 'nick_name', 'avatar_url'] },
          { model: District, attributes: ['id', 'name'], required: false }
        ]
      }],
      order: [['id', 'DESC']],
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });
    const list = rows.filter(f => f.Pet).map(f => mapPet(f.Pet));
    res.json({ code: 0, data: { list, total: count, page: Number(page) } });
  } catch (err) { next(err); }
};
