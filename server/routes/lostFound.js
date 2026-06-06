const router = require('express').Router();
const lostFoundController = require('../controllers/lostFoundController');
const { auth, optionalAuth } = require('../middleware/auth');
const contentCheck = require('../middleware/contentCheck');

router.get('/', optionalAuth, lostFoundController.list);
router.get('/:id', optionalAuth, lostFoundController.detail);
router.post('/', auth, contentCheck, lostFoundController.create);
router.put('/:id', auth, contentCheck, lostFoundController.update);
router.delete('/:id', auth, lostFoundController.remove);
router.put('/:id/resolve', auth, lostFoundController.resolve);

module.exports = router;
