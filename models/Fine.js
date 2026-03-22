const mongoose = require('mongoose');

const fineSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },
    reason: {
        type: String,
        required: true,
        trim: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    issuedOn: {
        type: Date,
        default: Date.now
    },
    isWaived: {
        type: Boolean,
        default: false
    },
    waivedOn: { type: Date },
    remarks: { type: String, trim: true },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

fineSchema.index({ student: 1, issuedOn: -1 });

module.exports = mongoose.model('Fine', fineSchema);

