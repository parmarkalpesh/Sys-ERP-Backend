const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    grNumber: {
        type: String,
        required: [true, 'GR Number is required'],
        unique: true,
        trim: true
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: [true, 'Please select a department']
    },
    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class'
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: [true, 'Please assign a course']
    },
    semester: {
        type: String
    },
    batch: {
        type: String,
        required: [true, 'Please select a batch/year']
    },
    contact: {
        type: String
    },
    parentName: {
        type: String
    },
    parentPhone: {
        type: String
    },
    address: {
        type: String
    },
    dob: {
        type: Date
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    status: {
        type: String,
        enum: ['Active', 'Suspended', 'Graduated', 'Transferred'],
        default: 'Active'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Student', studentSchema);
