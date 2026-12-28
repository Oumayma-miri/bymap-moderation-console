
const router = require('express').Router();

const { getStatistics } = require('../controllers/statisticsController');
const { authenticate, requireRole } = require('../middleware/auth');

// Both administrators and moderators can access statistics
router.use(authenticate, requireRole('admin', 'moderator'));

router.get('/', getStatistics);

module.exports = router;
