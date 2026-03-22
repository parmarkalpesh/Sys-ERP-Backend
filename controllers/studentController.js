const User = require('../models/User');
const Student = require('../models/Student');
const FeeStructure = require('../models/FeeStructure');
const FeePayment = require('../models/FeePayment');

// Helper: Auto-generate next GR Number for the current year
const generateGRNumber = async () => {
    const year = new Date().getFullYear();
    const prefix = `GR-${year}-`;
    // Fetch all GR numbers for this year and find the numeric max (string sort is unreliable beyond GR-YYYY-0009)
    const students = await Student.find({ grNumber: new RegExp(`^${prefix}`) }).select('grNumber');

    let maxNum = 0;
    for (const s of students) {
        const parts = s.grNumber.split('-');
        const num = parseInt(parts[2], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
    }
    return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
};

// @desc    Admit a new student
// @route   POST /api/students
// @access  Private (Super Admin only)
exports.admitStudent = async (req, res) => {
    try {
        const {
            name, email, password,
            department, class: classId, course, semester, batch,
            contact, parentName, parentPhone, address, dob
        } = req.body;

        // Check if email already exists (optional)
        if (email) {
            const emailExists = await User.findOne({ email: email.toLowerCase() });
            if (emailExists) {
                return res.status(400).json({ success: false, message: 'Email already registered' });
            }
        }

        // Auto-generate GR Number
        const grNumber = await generateGRNumber();

        // Create User account
        const user = await User.create({
            name,
            email: email || undefined,
            password: password || 'password123',
            role: 'Student',
            uniqueId: grNumber
        });

        // Create Student profile
        const student = await Student.create({
            user: user._id,
            grNumber,
            department,
            class: classId || undefined,
            course,
            semester,
            batch,
            contact,
            parentName,
            parentPhone,
            address,
            dob,
            createdBy: req.user.id
        });

        // Optional: auto-create initial fee entry based on active fee structure for this class/course/year
        try {
            const feeStructure = await FeeStructure.findOne({
                academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
                class: classId || undefined,
                course: course || undefined,
                isActive: true
            });

            if (feeStructure) {
                const totalComponents = (feeStructure.components || []).reduce((sum, c) => sum + (c.amount || 0), 0);
                const amountPayable = feeStructure.baseAmount + totalComponents;

                await FeePayment.create({
                    student: student._id,
                    feeStructure: feeStructure._id,
                    academicYear: feeStructure.academicYear,
                    amountPayable,
                    scholarshipAmount: 0,
                    fineAmount: 0,
                    amountPaid: 0,
                    balanceAmount: amountPayable,
                    mode: 'cash',
                    referenceNo: 'AUTO-DUE',
                    receiptNo: `DUE-${feeStructure.academicYear}-${grNumber}`,
                    createdBy: req.user.id
                });
            }
        } catch (e) {
            console.error('Failed to auto-create initial fee entry:', e.message);
        }

        res.status(201).json({
            success: true,
            message: 'Student admitted successfully',
            data: { student, grNumber }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all students
// @route   GET /api/students
// @access  Private (Super Admin, Faculty)
exports.getStudents = async (req, res) => {
    try {
        const filter = {};
        if (req.query.department) filter.department = req.query.department;
        if (req.query.class) filter.class = req.query.class;
        if (req.query.status) filter.status = req.query.status;

        const students = await Student.find(filter)
            .populate('user', 'name email profileImage isActive uniqueId')
            .populate('department', 'name code')
            .populate('class', 'name semester')
            .populate('course', 'name code')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, count: students.length, data: students });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get student's own profile
// @route   GET /api/students/me
// @access  Private (Student only)
exports.getMyProfile = async (req, res) => {
    try {
        const student = await Student.findOne({ user: req.user.id })
            .populate('user', 'name email profileImage role uniqueId')
            .populate('department', 'name code')
            .populate('class', 'name semester')
            .populate('course', 'name code');

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student profile not found' });
        }

        res.status(200).json({ success: true, data: student });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get single student by ID
// @route   GET /api/students/:id
// @access  Private
exports.getStudent = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id)
            .populate('user', 'name email profileImage isActive uniqueId')
            .populate('department', 'name code')
            .populate('class', 'name semester')
            .populate('course', 'name code');

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student not found' });
        }

        res.status(200).json({ success: true, data: student });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private (Super Admin)
exports.updateStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        }).populate('user', 'name email').populate('department', 'name');

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student not found' });
        }

        res.status(200).json({ success: true, data: student });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private (Super Admin)
exports.deleteStudent = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student not found' });
        }

        // Delete linked user account
        await User.findByIdAndDelete(student.user);
        await student.deleteOne();

        res.status(200).json({ success: true, message: 'Student deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get next GR number preview
// @route   GET /api/students/next-gr
// @access  Private (Super Admin)
exports.getNextGR = async (req, res) => {
    try {
        const grNumber = await generateGRNumber();
        res.status(200).json({ success: true, data: grNumber });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
