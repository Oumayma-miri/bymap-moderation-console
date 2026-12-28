const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
    {
        post: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Post',
            required: true
        },

        city: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'City',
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
            enum: ['dismiss', 'remove_post', 'warn_author', 'suspend_author'],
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

// Copy the city from the reported post
reportSchema.pre('validate', async function () {
    if (!this.isNew && !this.isModified('post')) return;

    const Post = require('./Post');
    const post = await Post.findById(this.post).select('city');
    if (!post) return this.invalidate('post', 'Post not found');
    this.city = post.city;
});

// Oldest open reports first
reportSchema.index({ status: 1, createdAt: 1 });

// Reports belonging to a post
reportSchema.index({ post: 1, status: 1 });

// Filter by reason
reportSchema.index({ reason: 1 });

// Filter by city
reportSchema.index({ city: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model('Report', reportSchema);