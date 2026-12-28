const Report = require('../models/Report');
const Post = require('../models/Post');
// Registered so that populate() can resolve them
require('../models/City');
require('../models/Zone');
require('../models/User');

exports.list = async (filter, page, limit) => {
    const [items, total] = await Promise.all([
        Report.find(filter)
            .sort({ createdAt: 1, _id: 1 }) // oldest first, stable across pages
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('city', 'name')
            .populate('post', 'content status')
            .lean(),
        Report.countDocuments(filter)
    ]);
    return { items, total, page, pages: Math.ceil(total / limit) };
};

exports.findById = async (id) => {
    const report = await Report.findById(id)
        .populate({
            path: 'post',
            populate: [
                { path: 'author', select: 'username status warningCount' },
                { path: 'zone', select: 'name' }
            ]
        })
        .populate('city', 'name')
        .populate('reporter moderator', 'username')
        .lean();
    if (!report) return null;

    const openReportsOnPost = report.post
        ? await Report.countDocuments({ post: report.post._id, status: 'open' })
        : 0;
    return { ...report, openReportsOnPost };
};