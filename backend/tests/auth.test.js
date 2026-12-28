const express = require('express');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { authenticate, requireRole } = require('../src/middleware/auth');

process.env.JWT_SECRET = 'test-only-secret';
const password = 'test-password-123';

// Small admin-only route to test the permission middleware
const adminApp = express();
adminApp.get('/admin', authenticate, requireRole('admin'), (req, res) => res.json({ ok: true }));

const login = (email, pass = password) =>
    request(app).post('/api/auth/login').send({ email, password: pass });

beforeAll(async () => {
    // Separate database, so tests never touch your real data
    await mongoose.connect('mongodb://127.0.0.1:27017/bymap_test');
    await User.deleteMany({});
    for (const role of ['admin', 'moderator', 'user']) {
        await User.create({ username: role, email: `${role}@test.local`, role, password });
    }
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test('admin can log in', async () => {
    const res = await login('admin@test.local');
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
});

test('wrong password is rejected', async () => {
    expect((await login('admin@test.local', 'wrong-password')).status).toBe(401);
});

test('ordinary user cannot log in', async () => {
    expect((await login('user@test.local')).status).toBe(401);
});

test('protected route requires a token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
});

test('moderator is forbidden from an admin route', async () => {
    const { body } = await login('moderator@test.local');
    const res = await request(adminApp).get('/admin').set('Authorization', `Bearer ${body.token}`);
    expect(res.status).toBe(403);
});