require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const User = require('../models/User');

(async () => {
    const password = process.env.DEMO_PASSWORD;
    if (!password) throw new Error('DEMO_PASSWORD is missing from .env');

    await connectDB();
    for (const role of ['admin', 'moderator']) {
        const email = `${role}@bymap.test`;
        const user = (await User.findOne({ email })) || new User({ email });
        user.set({ username: role, role, status: 'active', password });
        await user.save(); // the save hook hashes the password
    }
    console.log('Demo users ready');
    await mongoose.disconnect();
})().catch((error) => {
    console.error(error.message);
    process.exit(1);
});