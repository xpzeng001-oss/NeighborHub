const { AdoptionApplication, Pet, User } = require('../models');

function mapApp(a) {
  return {
    id: a.id,
    petId: a.pet_id,
    applicantId: a.applicant_id,
    ownerId: a.owner_id,
    selfIntro: a.self_intro,
    livingCondition: a.living_condition,
    experience: a.experience,
    acceptVisit: a.accept_visit,
    message: a.message,
    status: a.status,
    rejectReason: a.reject_reason,
    createdAt: a.created_at,
    pet: a.Pet ? { id: a.Pet.id, title: a.Pet.title, images: a.Pet.images || [], status: a.Pet.status } : null,
    applicant: a.Applicant ? { id: a.Applicant.id, nickName: a.Applicant.nick_name, avatarUrl: a.Applicant.avatar_url } : null,
    owner: a.Owner ? { id: a.Owner.id, nickName: a.Owner.nick_name, avatarUrl: a.Owner.avatar_url } : null
  };
}

exports.create = async (req, res, next) => {
  try {
    const { petId, selfIntro, livingCondition, experience, acceptVisit, message } = req.body;
    if (!petId) return res.status(400).json({ code: 400, message: '缺少宠物ID', data: null });
    const pet = await Pet.findByPk(petId);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id === req.user.id) return res.status(400).json({ code: 400, message: '不能申请自己发布的宠物', data: null });
    if (pet.status === 'adopted' || pet.status === 'removed') return res.status(400).json({ code: 400, message: '该宠物已不可申请', data: null });
    const existing = await AdoptionApplication.findOne({ where: { pet_id: petId, applicant_id: req.user.id, status: 'pending' } });
    if (existing) return res.status(400).json({ code: 400, message: '你已提交申请，请耐心等待', data: null });
    const application = await AdoptionApplication.create({
      pet_id: petId,
      applicant_id: req.user.id,
      owner_id: pet.user_id,
      self_intro: selfIntro || '',
      living_condition: livingCondition || '',
      experience: experience || '',
      accept_visit: !!acceptVisit,
      message: message || ''
    });
    await pet.increment('application_count');
    if (pet.status === 'available') await pet.update({ status: 'adopting' });
    res.json({ code: 0, data: { id: application.id } });
  } catch (err) { next(err); }
};

exports.mine = async (req, res, next) => {
  try {
    const rows = await AdoptionApplication.findAll({
      where: { applicant_id: req.user.id },
      include: [
        { model: Pet },
        { model: User, as: 'Owner', attributes: ['id', 'nick_name', 'avatar_url'] }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ code: 0, data: { list: rows.map(mapApp) } });
  } catch (err) { next(err); }
};

exports.received = async (req, res, next) => {
  try {
    const rows = await AdoptionApplication.findAll({
      where: { owner_id: req.user.id },
      include: [
        { model: Pet },
        { model: User, as: 'Applicant', attributes: ['id', 'nick_name', 'avatar_url'] }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ code: 0, data: { list: rows.map(mapApp) } });
  } catch (err) { next(err); }
};

exports.approve = async (req, res, next) => {
  try {
    const a = await AdoptionApplication.findByPk(req.params.id);
    if (!a) return res.status(404).json({ code: 404, message: '申请不存在', data: null });
    if (a.owner_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    if (a.status !== 'pending') return res.status(400).json({ code: 400, message: '该申请已处理', data: null });
    await a.update({ status: 'approved' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.reject = async (req, res, next) => {
  try {
    const a = await AdoptionApplication.findByPk(req.params.id);
    if (!a) return res.status(404).json({ code: 404, message: '申请不存在', data: null });
    if (a.owner_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    if (a.status !== 'pending') return res.status(400).json({ code: 400, message: '该申请已处理', data: null });
    await a.update({ status: 'rejected', reject_reason: req.body.reason || '' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.withdraw = async (req, res, next) => {
  try {
    const a = await AdoptionApplication.findByPk(req.params.id);
    if (!a) return res.status(404).json({ code: 404, message: '申请不存在', data: null });
    if (a.applicant_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    if (a.status !== 'pending') return res.status(400).json({ code: 400, message: '只能撤回待处理的申请', data: null });
    await a.update({ status: 'withdrawn' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};
