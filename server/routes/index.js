const router = require('express').Router();

// 认证
router.use('/auth', require('./auth'));

// 核心业务：领养 / 走失 / 领养申请
router.use('/pets', require('./pets'));
router.use('/lost-found', require('./lostFound'));
router.use('/adoptions', require('./adoptions'));

// 通用能力
router.use('/upload', require('./upload'));
router.use('/users', require('./users'));
router.use('/banners', require('./banners'));
router.use('/cos', require('./cos'));
router.use('/chat', require('./chat'));
router.use('/reports', require('./reports'));
router.use('/feedbacks', require('./feedbacks'));
router.use('/communities', require('./communities')); // 仅用于城市/地区(districts)
router.use('/wechat', require('./wechat'));
router.use('/admin', require('./admin'));

module.exports = router;
