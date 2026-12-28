const router = require('express').Router();
const { list, getOne, decide } = require('../controllers/reportController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin', 'moderator'));
router.get('/', list);
router.get('/:id', getOne);
router.post('/:id/decision', decide);

module.exports = router;