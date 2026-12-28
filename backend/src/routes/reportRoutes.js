const router = require('express').Router();
const { list, getOne } = require('../controllers/reportController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin', 'moderator'));
router.get('/', list);
router.get('/:id', getOne);

module.exports = router;