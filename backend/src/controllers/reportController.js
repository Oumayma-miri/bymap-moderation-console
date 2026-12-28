const reportService = require('../services/reportService');
const Report = require('../models/Report');
const decisionService = require('../services/decisionService');


const isId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
const toPositiveInt = (value) => (/^[1-9]\d{0,5}$/.test(value) ? Number(value) : null);


exports.list = async (req, res, next) => {
    try {
        const { status, reason, city } = req.query;
        const page = toPositiveInt(req.query.page ?? '1');
        const limit = toPositiveInt(req.query.limit ?? '20');
        if (!page || !limit || limit > 100) {
            return res.status(400).json({ message: 'Invalid page or limit (max 100)' });
        }

        const filter = {};
        for (const [field, value] of Object.entries({ status, reason })) {
            if (value === undefined) continue;
            if (!Report.schema.path(field).enumValues.includes(value)) {
                return res.status(400).json({ message: `Invalid ${field}` });
            }
            filter[field] = value;
        }
        if (city !== undefined) {
            if (!isId(city)) return res.status(400).json({ message: 'Invalid city' });
            filter.city = city;
        }

        res.json(await reportService.list(filter, page, limit));
    } catch (error) {
        next(error);
    }
};

exports.getOne = async (req, res, next) => {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid report id' });
        const report = await reportService.findById(req.params.id);
        if (!report) return res.status(404).json({ message: 'Report not found' });
        res.json(report);
    } catch (error) {
        next(error);
    }
};

exports.decide = async (req, res, next) => {
    try {
        const { action } = req.body || {};
        const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

        if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid report id' });
        if (!Report.schema.path('decision').enumValues.includes(action)) {
            return res.status(400).json({ message: 'Invalid action' });
        }
        if (!reason || reason.length > 500) {
            return res.status(400).json({ message: 'A reason is required (max 500 characters)' });
        }
        if (action === 'suspend_author' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only an admin can suspend an account' });
        }

        res.json(await decisionService.decide({ reportId: req.params.id, action, reason, actor: req.user }));
    } catch (error) {
        if (error.expose) return res.status(error.status).json({ message: error.message });
        next(error);
    }
};