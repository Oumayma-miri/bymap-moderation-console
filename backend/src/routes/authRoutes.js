const router = require('express').Router();
const { login } = require('../controllers/authController');
const { authenticate, requireRole } = require('../middleware/auth');

router.post('/login', login);
router.get('/me', authenticate, requireRole('admin', 'moderator'), (req, res) => {
    res.json({ id: req.user.id, username: req.user.username, role: req.user.role });
});

module.exports = router;