
const auditLogService = require('../services/auditLogService');

const toPositiveInt = (value) =>
    typeof value === 'string' && /^[1-9]\d{0,5}$/.test(value)
        ? Number(value)
        : null;

exports.list = async (req, res, next) => {
    try {
        const page = toPositiveInt(req.query.page ?? '1');
        const limit = toPositiveInt(req.query.limit ?? '20');

        if (!page || !limit || limit > 100) {
            return res.status(400).json({
                message: 'Invalid page or limit (max 100)'
            });
        }

        const result = await auditLogService.list(page, limit);

        res.json(result);
    } catch (error) {
        next(error);
    }
};
