
const router = require('express').Router();

const { list } = require('../controllers/auditLogController');
const { authenticate, requireRole } = require('../middleware/auth');

// Only authenticated administrators can access audit logs
router.use(authenticate, requireRole('admin'));

router.get('/', list);

module.exports = router;
