
const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const app = require('../src/app');

const User = require('../src/models/User');
const AuditLog = require('../src/models/AuditLog');

process.env.JWT_SECRET = 'test-only-secret';

let adminToken;
let moderatorToken;
let logs;

const get = (url, token = adminToken) =>
    request(app)
        .get(url)
        .set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
    await mongoose.connect(
        'mongodb://127.0.0.1:27017/bymap_test?replicaSet=rs0'
    );

    await mongoose.connection.dropDatabase();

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

    logs = await AuditLog.insertMany(
        [
            {
                actor: admin._id,
                action: 'dismiss',
                entityType: 'Report',
                entityId: new mongoose.Types.ObjectId(),
                reason: 'First test action',
                createdAt: new Date('2026-12-01')
            },
            {
                actor: moderator._id,
                action: 'remove_post',
                entityType: 'Post',
                entityId: new mongoose.Types.ObjectId(),
                reason: 'Second test action',
                createdAt: new Date('2026-12-02')
            },
            {
                actor: admin._id,
                action: 'warn_author',
                entityType: 'User',
                entityId: new mongoose.Types.ObjectId(),
                reason: 'Third test action',
                createdAt: new Date('2026-12-03')
            }
        ],
        { timestamps: false }
    );
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test('admin can list audit logs', async () => {
    const { status, body } = await get('/api/audit-logs');

    expect(status).toBe(200);
    expect(body.total).toBe(3);
    expect(body.items).toHaveLength(3);
});

test('audit logs are ordered newest first', async () => {
    const { body } = await get('/api/audit-logs');

    expect(body.items.map(log => log._id)).toEqual([
        logs[2].id,
        logs[1].id,
        logs[0].id
    ]);
});

test('audit logs support pagination', async () => {
    const { body } = await get('/api/audit-logs?page=1&limit=2');

    expect(body.items).toHaveLength(2);
    expect(body.total).toBe(3);
    expect(body.page).toBe(1);
    expect(body.pages).toBe(2);
});

test('populates the actor information', async () => {
    const { body } = await get('/api/audit-logs');

    expect(body.items[0].actor.username).toBe('admin');
    expect(body.items[0].actor.role).toBe('admin');
});

test('moderators cannot access audit logs', async () => {
    const { status } = await get('/api/audit-logs', moderatorToken);

    expect(status).toBe(403);
});

test('rejects requests without authentication', async () => {
    const { status } = await request(app).get('/api/audit-logs');

    expect(status).toBe(401);
});

test('rejects invalid pagination parameters', async () => {
    expect((await get('/api/audit-logs?page=-1')).status).toBe(400);
    expect((await get('/api/audit-logs?limit=101')).status).toBe(400);
});

test('does not expose an endpoint to modify audit logs', async () => {
    const { status } = await request(app)
        .delete(`/api/audit-logs/${logs[0].id}`)
        .set('Authorization', `Bearer ${adminToken}`);

    expect(status).toBe(404);
});
