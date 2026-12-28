
const Report = require('../models/Report');

const TIMEZONE = 'Africa/Tunis';

exports.getStatistics = async () => {
    // Reports received, grouped by Tunisia's local calendar day
    const receivedByDay = await Report.aggregate([
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: '%Y-%m-%d',
                        date: '$createdAt',
                        timezone: TIMEZONE
                    }
                },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                date: '$_id',
                count: 1
            }
        }
    ]);

    // Reports received, grouped by city
    const receivedByCity = await Report.aggregate([
        {
            $group: {
                _id: '$city',
                count: { $sum: 1 }
            }
        },
        {
            $lookup: {
                from: 'cities',
                localField: '_id',
                foreignField: '_id',
                as: 'city'
            }
        },
        { $unwind: '$city' },
        {
            $project: {
                _id: 0,
                cityId: '$_id',
                city: '$city.name',
                count: 1
            }
        },
        { $sort: { count: -1, city: 1 } }
    ]);

    // Only handled reports have a handledAt timestamp
    const handledMatch = {
        handledAt: { $ne: null }
    };

    // Reports handled, grouped by Tunisia's local calendar day
    const handledByDay = await Report.aggregate([
        { $match: handledMatch },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: '%Y-%m-%d',
                        date: '$handledAt',
                        timezone: TIMEZONE
                    }
                },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                date: '$_id',
                count: 1
            }
        }
    ]);

    // Reports handled, grouped by city
    const handledByCity = await Report.aggregate([
        { $match: handledMatch },
        {
            $group: {
                _id: '$city',
                count: { $sum: 1 }
            }
        },
        {
            $lookup: {
                from: 'cities',
                localField: '_id',
                foreignField: '_id',
                as: 'city'
            }
        },
        { $unwind: '$city' },
        {
            $project: {
                _id: 0,
                cityId: '$_id',
                city: '$city.name',
                count: 1
            }
        },
        { $sort: { count: -1, city: 1 } }
    ]);

    // Average time between report creation and handling
    const [handlingTime] = await Report.aggregate([
        { $match: handledMatch },
        {
            $group: {
                _id: null,
                averageMilliseconds: {
                    $avg: {
                        $subtract: ['$handledAt', '$createdAt']
                    }
                },
                totalHandled: { $sum: 1 }
            }
        }
    ]);

    return {
        timezone: TIMEZONE,
        received: {
            byDay: receivedByDay,
            byCity: receivedByCity
        },
        handled: {
            byDay: handledByDay,
            byCity: handledByCity
        },
        averageHandlingTimeMinutes: handlingTime
            ? Math.round(handlingTime.averageMilliseconds / 60000 * 100) / 100
            : 0,
        totalHandled: handlingTime?.totalHandled || 0
    };
};
