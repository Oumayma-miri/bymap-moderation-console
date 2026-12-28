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
let token, city, reports;

const get = (url) => request(app).get(url).set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
    await mongoose.connect('mongodb://127.0.0.1:27017/bymap_test?replicaSet=rs0');
    await mongoose.connection.dropDatabase();

    city = await City.create({ name: 'Test city', slug: 'test-city' });
    const zone = await Zone.create({ name: 'Test zone', city: city._id });
    const user = await User.create({
        username: 'moderator', email: 'mod@test.local', role: 'moderator', password: 'test-password-123'
    });
    const post = await Post.create({ author: user._id, city: city._id, zone: zone._id, content: 'Post' });
    token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);

    // Inserted newest first, to prove the API does the sorting
    reports = await Report.insertMany(
        ['2026-12-03', '2026-12-02', '2026-12-01'].map((day, i) => ({
            post: post._id, reporter: user._id, reason: i === 0 ? 'scam' : 'spam', createdAt: new Date(day)
        })),
        { timestamps: false }
    );
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test('lists reports oldest first, with pagination', async () => {
    const { body } = await get('/api/reports?limit=2');
    expect(body.total).toBe(3);
    expect(body.pages).toBe(2);
    expect(body.items.map((r) => r._id)).toEqual([reports[2].id, reports[1].id]);
});

test('filters by status, reason and city', async () => {
    const { body } = await get(`/api/reports?status=open&reason=scam&city=${city.id}`);
    expect(body.items.map((r) => r._id)).toEqual([reports[0].id]);
});

test('rejects an operator injected as a filter', async () => {
    expect((await get('/api/reports?status[$ne]=open')).status).toBe(400);
});

test('returns a report with its post', async () => {
    const { status, body } = await get(`/api/reports/${reports[0].id}`);
    expect(status).toBe(200);
    expect(body.post.content).toBe('Post');
    expect(body.openReportsOnPost).toBe(3);
});

test('requires a token', async () => {
    expect((await request(app).get('/api/reports')).status).toBe(401);
});