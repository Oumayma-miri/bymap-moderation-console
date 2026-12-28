const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();

// Security and middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/audit-logs', require('./routes/auditLogRoutes'));
app.use('/api/statistics', require('./routes/statisticsRoutes'));


// Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'ByMap Moderation API is running!'
    });
});
// Last: unexpected errors return JSON without internal details
app.use((error, req, res, next) => {
    console.error(error);
    res.status(error.status || 500).json({ message: error.status ? 'Invalid request' : 'Server error' });
});
module.exports = app;