const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const City = require('../src/models/City');
const Zone = require('../src/models/Zone');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const Report = require('../src/models/Report');
const AuditLog = require('../src/models/AuditLog');

process.env.JWT_SECRET = 'test-only-secret';
let admin, moderator, author, post, report;

const createUser = (username, role) =>
    User.create({ username, email: `${username}@test.local`, role, password: 'test-password-123' });

const decide = (actor, action, reason = 'Breaks the rules') =>
    request(app)
        .post(`/api/reports/${report.id}/decision`)
        .set('Authorization', `Bearer ${jwt.sign({ sub: actor.id }, process.env.JWT_SECRET)}`)
        .send({ action, reason });

const openCount = () => Report.countDocuments({ status: 'open' });

beforeAll(async () => {
    await mongoose.connect('mongodb://127.0.0.1:27017/bymap_test?replicaSet=rs0');
    await mongoose.connection.dropDatabase();
    for (const model of [City, Zone, User, Post, Report, AuditLog]) {
        await model.init();
        await model.createIndexes();
    }
    admin = await createUser('admin', 'admin');
    moderator = await createUser('moderator', 'moderator');
});

// Every test starts with a fresh post that has two open reports
beforeEach(async () => {
    await Promise.all([City, Zone, Post, Report].map((m) => m.deleteMany({})));
    await AuditLog.deleteMany({});
    await User.deleteMany({ role: 'user' });

    const city = await City.create({ name: 'Test city', slug: 'test-city' });
    const zone = await Zone.create({ name: 'Test zone', city: city._id });
    author = await createUser('author', 'user');
    post = await Post.create({ author: author._id, city: city._id, zone: zone._id, content: 'Post' });
    report = await Report.create({ post: post._id, reporter: moderator._id, reason: 'spam' });
    await Report.create({ post: post._id, reporter: admin._id, reason: 'scam' });
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test('requires a written reason', async () => {
    expect((await decide(moderator, 'dismiss', '   ')).status).toBe(400);
    expect(await openCount()).toBe(2);
});

test('moderator cannot suspend an account', async () => {
    expect((await decide(moderator, 'suspend_author')).status).toBe(403);
    expect((await User.findById(author.id)).status).toBe('active');
});

test('admin can suspend an account', async () => {
    expect((await decide(admin, 'suspend_author')).status).toBe(200);
    expect((await User.findById(author.id)).status).toBe('suspended');
});

test('removing a post closes all its reports and logs the action', async () => {
    const res = await decide(moderator, 'remove_post');
    expect(res.body.closedReports).toBe(2);
    expect(await openCount()).toBe(0);
    expect((await Post.findById(post.id)).status).toBe('removed');

    const logs = await AuditLog.find().lean();
    expect(logs).toHaveLength(1);
    expect(logs[0].before.postStatus).toBe('active');
    expect(logs[0].after.postStatus).toBe('removed');
});

test('refuses a second decision', async () => {
    await decide(moderator, 'dismiss');
    expect((await decide(moderator, 'warn_author')).status).toBe(409);
});

test('changes nothing if the audit log cannot be written', async () => {
    const logSpy = jest.spyOn(AuditLog, 'create').mockRejectedValueOnce(new Error('Log failure'));
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect((await decide(admin, 'suspend_author')).status).toBe(500);
    expect(await openCount()).toBe(2);
    expect((await User.findById(author.id)).status).toBe('active');

    logSpy.mockRestore();
    consoleSpy.mockRestore();
});