const FeeStructure = require('../models/FeeStructure');
const FeePayment = require('../models/FeePayment');
const Scholarship = require('../models/Scholarship');
const Fine = require('../models/Fine');
const Student = require('../models/Student');

// Helper to generate simple receipt numbers
const generateReceiptNo = async () => {
    const prefix = `RCPT-${new Date().getFullYear()}-`;
    const last = await FeePayment.findOne({ receiptNo: new RegExp(`^${prefix}`) })
        .sort({ receiptNo: -1 })
        .select('receiptNo');
    let next = 1;
    if (last) {
        const parts = last.receiptNo.split('-');
        next = parseInt(parts[2], 10) + 1;
    }
    return `${prefix}${String(next).padStart(5, '0')}`;
};

// ── Fee Structure Setup ───────────────────────────────────────────────

// @route POST /api/fees/structures
// @access Private (Super Admin)
exports.createFeeStructure = async (req, res) => {
    try {
        const data = { ...req.body, createdBy: req.user.id };
        const feeStructure = await FeeStructure.create(data);
        res.status(201).json({ success: true, data: feeStructure });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @route GET /api/fees/structures
// @access Private (Super Admin)
exports.getFeeStructures = async (req, res) => {
    try {
        const filter = {};
        if (req.query.academicYear) filter.academicYear = req.query.academicYear;
        if (req.query.class) filter.class = req.query.class;
        if (req.query.course) filter.course = req.query.course;
        if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

        const items = await FeeStructure.find(filter)
            .populate('department', 'name code')
            .populate('class', 'name')
            .populate('course', 'name code')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, count: items.length, data: items });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ── Fee Collection & Receipts ─────────────────────────────────────────

// @route POST /api/fees/collect
// @access Private (Super Admin, Employee)
exports.collectFee = async (req, res) => {
    try {
        const { studentId, feeStructureId, academicYear, amountPayable, scholarshipAmount = 0, fineAmount = 0, amountPaid, mode, referenceNo } = req.body;

        const receiptNo = await generateReceiptNo();
        const balanceAmount = Math.max(0, (amountPayable - scholarshipAmount + fineAmount) - amountPaid);

        const payment = await FeePayment.create({
            student: studentId,
            feeStructure: feeStructureId,
            academicYear,
            amountPayable,
            scholarshipAmount,
            fineAmount,
            amountPaid,
            balanceAmount,
            mode,
            referenceNo,
            receiptNo,
            createdBy: req.user.id
        });

        const populated = await payment
            .populate({ path: 'student', select: 'grNumber', populate: { path: 'user', select: 'name' } })
            .populate('feeStructure', 'name academicYear');

        res.status(201).json({ success: true, data: populated });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @route GET /api/fees/receipts/:id
// @access Private (Super Admin, Employee)
exports.getReceipt = async (req, res) => {
    try {
        const payment = await FeePayment.findById(req.params.id)
            .populate({ path: 'student', select: 'grNumber', populate: { path: 'user', select: 'name email' } })
            .populate('feeStructure', 'name academicYear');

        if (!payment) return res.status(404).json({ success: false, message: 'Receipt not found' });
        res.status(200).json({ success: true, data: payment });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ── Scholarships & Fines ──────────────────────────────────────────────

// @route POST /api/fees/scholarships
// @access Private (Super Admin)
exports.createScholarship = async (req, res) => {
    try {
        const payload = { ...req.body, createdBy: req.user.id };
        const scholarship = await Scholarship.create(payload);
        res.status(201).json({ success: true, data: scholarship });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @route POST /api/fees/fines
// @access Private (Super Admin, Employee)
exports.createFine = async (req, res) => {
    try {
        const payload = { ...req.body, createdBy: req.user.id };
        const fine = await Fine.create(payload);
        res.status(201).json({ success: true, data: fine });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ── Student Fee View (self-service) ───────────────────────────────────

// @route GET /api/fees/me
// @access Private (Student)
exports.getMyFees = async (req, res) => {
    try {
        const student = await Student.findOne({ user: req.user.id });
        if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

        const payments = await FeePayment.find({ student: student._id })
            .populate('feeStructure', 'name academicYear')
            .sort({ paymentDate: -1 });

        const fines = await Fine.find({ student: student._id, isWaived: false }).sort({ issuedOn: -1 });
        const scholarships = await Scholarship.find({ student: student._id, isActive: true }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: {
                payments,
                fines,
                scholarships
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ── Fee Reports ───────────────────────────────────────────────────────

// @route GET /api/fees/reports/summary
// @access Private (Super Admin)
exports.getFeeSummaryReport = async (req, res) => {
    try {
        const { academicYear } = req.query;
        const match = {};
        if (academicYear) match.academicYear = academicYear;

        const agg = await FeePayment.aggregate([
            { $match: match },
            {
                $group: {
                    _id: '$academicYear',
                    totalPayable: { $sum: '$amountPayable' },
                    totalScholarship: { $sum: '$scholarshipAmount' },
                    totalFine: { $sum: '$fineAmount' },
                    totalPaid: { $sum: '$amountPaid' },
                    totalBalance: { $sum: '$balanceAmount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: -1 } }
        ]);

        res.status(200).json({ success: true, data: agg });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

