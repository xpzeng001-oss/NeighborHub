const router = require('express').Router();
const petController = require('../controllers/petController');
const { auth, optionalAuth } = require('../middleware/auth');
const contentCheck = require('../middleware/contentCheck');

router.get('/', optionalAuth, petController.list);
router.get('/favorites', auth, petController.myFavorites);
router.get('/:id', optionalAuth, petController.detail);
router.post('/', auth, contentCheck, petController.create);
router.put('/:id', auth, contentCheck, petController.update);
router.delete('/:id', auth, petController.remove);
router.post('/:id/favorite', auth, petController.toggleFavorite);
router.put('/:id/adopted', auth, petController.markAdopted);

module.exports = router;
