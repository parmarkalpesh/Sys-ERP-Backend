const mongoose = require('mongoose');

const feeComponentSchema = new mongoose.Schema({
    label: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 }
}, { _id: false });

const feeStructureSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    academicYear: {
        type: String,
        required: true,
        trim: true
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department'
    },
    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class'
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course'
    },
    baseAmount: {
        type: Number,
        required: true,
        min: 0
    },
    components: [feeComponentSchema],
    dueDate: {
        type: Date
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

feeStructureSchema.index({ academicYear: 1, class: 1, course: 1, name: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('FeeStructure', feeStructureSchema);

