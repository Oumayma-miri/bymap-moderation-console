
const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const app = require('../src/app');

const City = require('../src/models/City');
const Zone = require('../src/models/Zone');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const Report = require('../src/models/Report');

process.env.JWT_SECRET = 'test-only-secret';

let adminToken;
let moderatorToken;

beforeAll(async () => {
    await mongoose.connect(
        'mongodb://127.0.0.1:27017/bymap_test?replicaSet=rs0'
    );

    await mongoose.connection.dropDatabase();

    const city = await City.create({
        name: 'Test city',
        slug: 'test-city'
    });

    const zone = await Zone.create({
        name: 'Test zone',
        city: city._id
    });

    const admin = await User.create({
        username: 'admin',
        email: 'admin@test.local',
        role: 'admin',
        password: 'test-password-123'
    });

    const moderator = await User.create({
        username: 'moderator',
        email: 'moderator@test.local',
        role: 'moderator',
        password: 'test-password-123'
    });

    adminToken = jwt.sign(
        { sub: admin.id },
        process.env.JWT_SECRET
    );

    moderatorToken = jwt.sign(
        { sub: moderator.id },
        process.env.JWT_SECRET
    );

    const post = await Post.create({
        author: moderator._id,
        city: city._id,
        zone: zone._id,
        content: 'Statistics test post'
    });

    await Report.insertMany([
        {
            post: post._id,
            city: city._id,
            reporter: moderator._id,
            reason: 'spam',
            createdAt: new Date('2026-12-01T22:30:00Z'),
            handledAt: new Date('2026-12-01T23:30:00Z')
        },
        {
            post: post._id,
            city: city._id,
            reporter: moderator._id,
            reason: 'scam',
            createdAt: new Date('2026-12-01T23:30:00Z'),
            handledAt: new Date('2026-12-02T01:30:00Z')
        },
        {
            post: post._id,
            city: city._id,
            reporter: moderator._id,
            reason: 'other',
            createdAt: new Date('2026-12-02T10:00:00Z'),
            handledAt: null
        }
    ], { timestamps: false });
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

const get = (token) =>
    request(app)
        .get('/api/statistics')
        .set('Authorization', `Bearer ${token}`);

test('admin can access statistics', async () => {
    const { status, body } = await get(adminToken);

    expect(status).toBe(200);
    expect(body.timezone).toBe('Africa/Tunis');
});

test('moderator can access statistics', async () => {
    expect((await get(moderatorToken)).status).toBe(200);
});

test('rejects unauthenticated requests', async () => {
    expect((await request(app).get('/api/statistics')).status).toBe(401);
});

test('counts all received reports', async () => {
    const { body } = await get(adminToken);

    const total = body.received.byDay.reduce(
        (sum, item) => sum + item.count,
        0
    );

    expect(total).toBe(3);
});

test('groups received reports using Africa/Tunis timezone', async () => {
    const { body } = await get(adminToken);

    expect(body.received.byDay).toEqual([
        { date: '2026-12-01', count: 1 },
        { date: '2026-12-02', count: 2 }
    ]);
});

test('counts only handled reports', async () => {
    const { body } = await get(adminToken);

    const total = body.handled.byDay.reduce(
        (sum, item) => sum + item.count,
        0
    );

    expect(total).toBe(2);
    expect(body.totalHandled).toBe(2);
});

test('calculates average handling time in minutes', async () => {
    const { body } = await get(adminToken);

    // First report: 60 minutes
    // Second report: 120 minutes
    expect(body.averageHandlingTimeMinutes).toBe(90);
});

test('groups received and handled reports by city', async () => {
    const { body } = await get(adminToken);

    expect(body.received.byCity).toHaveLength(1);
    expect(body.received.byCity[0].city).toBe('Test city');
    expect(body.received.byCity[0].count).toBe(3);

    expect(body.handled.byCity[0].count).toBe(2);
});
