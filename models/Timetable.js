const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema({
    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: true
    },
    subject: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: true
    },
    faculty: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    dayOfWeek: {
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        required: true
    },
    startTime: {
        type: String,  // e.g. "09:00"
        required: true
    },
    endTime: {
        type: String,  // e.g. "10:00"
        required: true
    },
    room: { type: String, default: '' },
    academicYear: { type: String },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Prevent duplicate slot for same class/day/time
timetableSchema.index({ class: 1, dayOfWeek: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model('Timetable', timetableSchema);
