const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.login = async (email, password) => {
    // Reject objects, which could be used to inject a database query
    if (typeof email !== 'string' || typeof password !== 'string') return null;

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || user.status !== 'active' || user.role === 'user') return null;
    if (!(await user.comparePassword(password))) return null;

    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '8h'
    });

    return { token, user: { id: user.id, username: user.username, role: user.role } };
};