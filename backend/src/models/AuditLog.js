const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
    {
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            immutable: true
        },

        action: {
            type: String,
            enum: ['dismiss', 'remove_post', 'warn_author', 'suspend_author'],
            required: true,
            immutable: true
        },

        entityType: {
            type: String,
            enum: ['Post', 'User', 'Report'],
            required: true,
            immutable: true
        },

        entityId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            immutable: true
        },

        before: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
            immutable: true
        },

        after: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
            immutable: true
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            immutable: true
        }
    },
    {
        // A log entry is never updated, so only record when it was created
        timestamps: { createdAt: true, updatedAt: false }
    }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);