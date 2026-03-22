const mongoose = require('mongoose');

const scholarshipSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        enum: ['percentage', 'amount'],
        required: true
    },
    value: {
        type: Number,
        required: true,
        min: 0
    },
    validFrom: { type: Date },
    validTo: { type: Date },
    isActive: { type: Boolean, default: true },
    remarks: { type: String, trim: true },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

scholarshipSchema.index({ student: 1, isActive: 1 });

module.exports = mongoose.model('Scholarship', scholarshipSchema);

