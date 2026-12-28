
const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        city: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'City',
            required: true
        },

        zone: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Zone',
            required: true
        },

        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000
        },

        status: {
            type: String,
            enum: ['active', 'removed'],
            default: 'active'
        },

        removedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

postSchema.index({ city: 1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
