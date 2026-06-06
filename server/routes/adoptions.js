const router = require('express').Router();
const adoptionController = require('../controllers/adoptionController');
const { auth } = require('../middleware/auth');

router.post('/', auth, adoptionController.create);
router.get('/mine', auth, adoptionController.mine);
router.get('/received', auth, adoptionController.received);
router.put('/:id/approve', auth, adoptionController.approve);
router.put('/:id/reject', auth, adoptionController.reject);
router.put('/:id/withdraw', auth, adoptionController.withdraw);

module.exports = router;
