
const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
    {
        post: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Post',
            required: true
        },

        reporter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        reason: {
            type: String,
            enum: ['spam', 'scam', 'hateful_content', 'other'],
            required: true
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ''
        },

        status: {
            type: String,
            enum: ['open', 'dismissed', 'resolved'],
            default: 'open'
        },

        moderator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        decision: {
            type: String,
            enum: [
                'dismiss',
                'remove_post',
                'warn_author',
                'suspend_author'
            ],
            default: null
        },

        decisionReason: {
            type: String,
            trim: true,
            default: null
        },

        handledAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Retrieve oldest open reports first
reportSchema.index({ status: 1, createdAt: 1 });

// Useful for finding reports belonging to a post
reportSchema.index({ post: 1, status: 1 });

// Useful for filtering reports by reason
reportSchema.index({ reason: 1 });

module.exports = mongoose.model('Report', reportSchema);
