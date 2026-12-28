const authService = require('../services/authService');

exports.login = async (req, res) => {
    try {
        const result = await authService.login(req.body?.email, req.body?.password);
        if (!result) return res.status(401).json({ message: 'Invalid credentials' });
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};