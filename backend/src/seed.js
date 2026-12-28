require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/database');
const City = require('./models/City');
const Zone = require('./models/Zone');
const User = require('./models/User');
const Post = require('./models/Post');
const Report = require('./models/Report');
const AuditLog = require('./models/AuditLog');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Seeded random generator: same "random" data on every run
let state = 2027;
const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
const pick = (list) => list[Math.floor(random() * list.length)];

const places = {
    'Sidi Bouzid': ['Centre', 'Ennour', 'Ouled Belhedi', 'El Khadra'],
    Sousse: ['Medina', 'Sahloul', 'Khezama'],
    Sfax: ['Medina', 'Sakiet Ezzit', 'El Ain']
};
const reasons = ['spam', 'scam', 'hateful_content', 'other'];
const decisions = ['dismiss', 'remove_post', 'warn_author', 'suspend_author'];

async function seed() {
    if (process.env.NODE_ENV === 'production') throw new Error('Never seed production');
    await connectDB();

    const admin = await User.findOne({ role: 'admin', email: 'admin@bymap.test' });
    const moderator = await User.findOne({ role: 'moderator', email: 'moderator@bymap.test' });
    if (!admin || !moderator) throw new Error('Run createDemoUsers.js first');

    // Reset demo data (staff accounts are kept)
    await Promise.all([City, Zone, Post, Report, AuditLog].map((m) => m.deleteMany({})));
    await User.deleteMany({ email: /@seed\.test$/ });
    await Promise.all([City, Zone, User, Post, Report, AuditLog].map((m) => m.init()));

    const zones = [];
    for (const [name, zoneNames] of Object.entries(places)) {
        const city = await City.create({ name, slug: name.toLowerCase().replace(/ /g, '-') });
        zones.push(...await Zone.insertMany(zoneNames.map((z) => ({ name: z, city: city._id }))));
    }

    // Seed users never log in, so one random hashed password is enough
    const password = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 12);
    const users = await User.insertMany(Array.from({ length: 50 }, (_, i) => ({
        username: `user${i + 1}`,
        email: `user${i + 1}@seed.test`,
        password,
        city: zones[i % zones.length].city
    })));

    const now = Date.now();
    const posts = await Post.insertMany(Array.from({ length: 200 }, (_, i) => {
        const zone = zones[i % zones.length];
        const date = new Date(now - 31 * DAY - random() * 14 * DAY);
        return {
            author: users[i % users.length]._id,
            city: zone.city,
            zone: zone._id,
            content: `Demo post ${i + 1} from ${zone.name}`,
            createdAt: date,
            updatedAt: date
        };
    }), { timestamps: false });

    const reports = [];
    const logs = [];
    let handled = 0;

    // 50 reported posts, each with 1 to 3 reports
    for (let i = 0; i < 50; i++) {
        const post = posts[i];
        const count = i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1;
        const base = now - (i % 30) * DAY - (4 + random() * 18) * HOUR;
        const times = Array.from({ length: count }, (_, k) => new Date(base + (k + random()) * HOUR));

        // 60% of reported posts are already handled; all their reports close together
        let closed = {};
        if (i % 5 < 3) {
            const decision = decisions[handled++ % decisions.length];
            const actor = decision === 'suspend_author' ? admin : moderator;
            const handledAt = new Date(Math.min(
                times[count - 1].getTime() + (0.5 + random() * 47) * HOUR,
                now - 60000
            ));
            const reason = `Demo decision: ${decision}`;
            closed = {
                status: decision === 'dismiss' ? 'dismissed' : 'resolved',
                decision, decisionReason: reason, moderator: actor._id, handledAt
            };

            let entityType = 'Post';
            let entityId = post._id;
            let before = { openReports: count };
            let after = { openReports: 0 };

            if (decision === 'remove_post') {
                await Post.updateOne({ _id: post._id }, { status: 'removed', removedAt: handledAt });
                before = { ...before, postStatus: 'active' };
                after = { ...after, postStatus: 'removed' };
            } else if (decision !== 'dismiss') {
                const change = decision === 'warn_author'
                    ? { $inc: { warningCount: 1 } }
                    : { status: 'suspended' };
                const old = await User.findById(post.author);
                const updated = await User.findByIdAndUpdate(post.author, change, { returnDocument: 'after' });
                entityType = 'User';
                entityId = post.author;
                before = { ...before, status: old.status, warningCount: old.warningCount };
                after = { ...after, status: updated.status, warningCount: updated.warningCount };
            }

            logs.push({
                actor: actor._id, action: decision, entityType, entityId,
                before, after, reason, createdAt: handledAt
            });
        }

        times.forEach((createdAt, k) => reports.push({
            post: post._id,
            reporter: users[(i + k + 1) % users.length]._id,
            reason: pick(reasons),
            createdAt,
            updatedAt: closed.handledAt || createdAt,
            ...closed
        }));
    }

    await Report.insertMany(reports, { timestamps: false });
    await AuditLog.insertMany(logs, { timestamps: false });

    console.log({
        cities: await City.countDocuments(),
        zones: await Zone.countDocuments(),
        users: await User.countDocuments(),
        posts: await Post.countDocuments(),
        reports: await Report.countDocuments(),
        openReports: await Report.countDocuments({ status: 'open' }),
        auditLogs: await AuditLog.countDocuments()
    });
}

seed()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());