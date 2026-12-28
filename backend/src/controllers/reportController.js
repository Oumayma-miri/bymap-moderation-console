const reportService = require('../services/reportService');
const Report = require('../models/Report');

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