
const statisticsService = require('../services/statisticsService');

exports.getStatistics = async (req, res, next) => {
    try {
        const statistics = await statisticsService.getStatistics();
        res.json(statistics);
    } catch (error) {
        next(error);
    }
};
