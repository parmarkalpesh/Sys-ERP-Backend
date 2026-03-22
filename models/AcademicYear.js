const mongoose = require('mongoose');

const academicYearSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        // e.g. "2025-2026"
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isCurrent: { type: Boolean, default: false },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

// Ensure only one current year
academicYearSchema.pre('save', async function () {
    if (this.isCurrent && this.isModified('isCurrent')) {
        await this.constructor.updateMany(
            { _id: { $ne: this._id } },
            { isCurrent: false }
        );
    }
});

module.exports = mongoose.model('AcademicYear', academicYearSchema);
