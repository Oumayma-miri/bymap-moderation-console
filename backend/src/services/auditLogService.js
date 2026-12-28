
const AuditLog = require('../models/AuditLog');

// Register User model for populate()
require('../models/User');

exports.list = async (page, limit) => {
    const [items, total] = await Promise.all([
        AuditLog.find()
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('actor', 'username role')
            .lean(),

        AuditLog.countDocuments()
    ]);

    return {
        items,
        total,
        page,
        pages: Math.ceil(total / limit)
    };
};
