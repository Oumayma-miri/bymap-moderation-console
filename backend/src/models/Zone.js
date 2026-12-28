const mongoose = require('mongoose');

const zoneSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        city: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'City',
            required: true
        }
    },
    {
        timestamps: true
    }
);

zoneSchema.index({ city: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Zone', zoneSchema);