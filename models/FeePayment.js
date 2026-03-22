const mongoose = require('mongoose');

const feePaymentSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },
    feeStructure: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FeeStructure',
        required: true
    },
    academicYear: {
        type: String,
        required: true,
        trim: true
    },
    amountPayable: {
        type: Number,
        required: true,
        min: 0
    },
    scholarshipAmount: {
        type: Number,
        default: 0,
        min: 0
    },
    fineAmount: {
        type: Number,
        default: 0,
        min: 0
    },
    amountPaid: {
        type: Number,
        required: true,
        min: 0
    },
    balanceAmount: {
        type: Number,
        default: 0,
        min: 0
    },
    paymentDate: {
        type: Date,
        default: Date.now
    },
    mode: {
        type: String,
        enum: ['cash', 'card', 'upi', 'bank-transfer', 'cheque'],
        required: true
    },
    referenceNo: {
        type: String,
        trim: true
    },
    receiptNo: {
        type: String,
        required: true,
        unique: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

feePaymentSchema.index({ academicYear: 1, student: 1 });

module.exports = mongoose.model('FeePayment', feePaymentSchema);

