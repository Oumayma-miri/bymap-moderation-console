const mongoose = require('mongoose');
const Report = require('../models/Report');
const Post = require('../models/Post');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const fail = (status, message) => Object.assign(new Error(message), { status, expose: true });

exports.decide = async ({ reportId, action, reason, actor }) => {
    let result;

    await mongoose.connection.transaction(async (session) => {
        const report = await Report.findById(reportId).session(session);
        if (!report) throw fail(404, 'Report not found');
        if (report.status !== 'open') throw fail(409, 'Report already handled');

        const post = await Post.findById(report.post).session(session);
        if (!post) throw fail(409, 'Post no longer exists');

        const openReports = await Report.countDocuments({ post: post._id, status: 'open' }).session(session);
        let entityType = 'Post';
        let entityId = post._id;
        const before = { openReports };
        const after = { openReports: 0 };

        if (action === 'remove_post') {
            before.postStatus = post.status;
            after.postStatus = 'removed';
            await Post.updateOne(
                { _id: post._id },
                { status: 'removed', removedAt: post.removedAt || new Date() },
                { session }
            );
        } else if (action !== 'dismiss') {
            const author = await User.findById(post.author).session(session);
            if (!author) throw fail(409, 'Author no longer exists');
            if (author.role !== 'user') throw fail(409, 'Staff accounts cannot be sanctioned here');

            entityType = 'User';
            entityId = author._id;
            Object.assign(before, { status: author.status, warningCount: author.warningCount });
            if (action === 'warn_author') author.warningCount += 1;
            else author.status = 'suspended';
            await author.save({ session });
            Object.assign(after, { status: author.status, warningCount: author.warningCount });
        }

        const status = action === 'dismiss' ? 'dismissed' : 'resolved';
        await Report.updateMany(
            { post: post._id, status: 'open' },
            { status, decision: action, decisionReason: reason, moderator: actor._id, handledAt: new Date() },
            { session }
        );

        await AuditLog.create(
            [{ actor: actor._id, action, entityType, entityId, before, after, reason }],
            { session }
        );

        result = { action, status, closedReports: openReports };
    });

    return result;
};