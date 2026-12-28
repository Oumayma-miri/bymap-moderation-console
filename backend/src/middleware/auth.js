const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.authenticate = async (req, res, next) => {
    const [type, token] = (req.headers.authorization || '').split(' ');
    if (type !== 'Bearer' || !token) return res.status(401).json({ message: 'Login required' });

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }

    try {
        // Read the current role and status, so a suspension applies immediately
        const user = await User.findById(payload.sub);
        if (!user || user.status !== 'active') return res.status(401).json({ message: 'Access denied' });
        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

exports.requireRole = (...roles) => (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Forbidden' });