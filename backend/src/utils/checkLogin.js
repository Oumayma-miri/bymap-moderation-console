require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const User = require('../models/User');

(async () => {
    const password = process.env.DEMO_PASSWORD;
    const email = 'admin@bymap.test';

    await connectDB();
    const user = await User.findOne({ email }).select('+password');
    console.log({
        userFound: !!user,
        role: user?.role,
        status: user?.status,
        passwordMatches: user && password ? await user.comparePassword(password) : false
    });
    await mongoose.disconnect();

    const base = `http://localhost:${process.env.PORT || 3000}/api/auth`;
    const login = await fetch(`${base}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const data = await login.json();
    console.log('login:', login.status, data.user || data.message);

    if (data.token) {
        const me = await fetch(`${base}/me`, { headers: { Authorization: `Bearer ${data.token}` } });
        console.log('me:', me.status, await me.json());
    }
})().catch(async (error) => {
    console.error(error.message);
    await mongoose.disconnect();
});