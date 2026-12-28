const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();

// Security and middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use('/api/auth', require('./routes/authRoutes'));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'ByMap Moderation API is running!'
    });
});

module.exports = app;