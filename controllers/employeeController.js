const User = require('../models/User');
const Employee = require('../models/Employee');

// Helper: Auto-generate Employee Code
const generateEmployeeCode = async () => {
    const year = new Date().getFullYear();
    const prefix = `EMP-${year}-`;
    const lastEmployee = await Employee.findOne({ employeeCode: new RegExp(`^${prefix}`) })
        .sort({ employeeCode: -1 })
        .select('employeeCode');

    let nextNum = 1;
    if (lastEmployee) {
        const parts = lastEmployee.employeeCode.split('-');
        nextNum = parseInt(parts[2], 10) + 1;
    }
    return `${prefix}${String(nextNum).padStart(4, '0')}`;
};

// @desc    Get current logged-in employee/faculty profile
// @route   GET /api/employees/me
// @access  Private (Faculty, Employee)
exports.getMyProfile = async (req, res) => {
    try {
        const employee = await Employee.findOne({ user: req.user.id })
            .populate('user', 'name email profileImage uniqueId role')
            .populate('department', 'name code')
            .populate('subjects', 'name code')
            .populate('classes', 'name semester');

        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee profile not found' });
        }

        res.status(200).json({ success: true, data: employee });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create employee / faculty
// @route   POST /api/employees
// @access  Private (Super Admin)
exports.createEmployee = async (req, res) => {
    try {
        const { name, email, password, role, department, designation, contact, address, joiningDate } = req.body;

        // Validate role
        if (!['Faculty', 'Employee'].includes(role)) {
            return res.status(400).json({ success: false, message: 'Role must be Faculty or Employee' });
        }

        // Check email
        if (email) {
            const emailExists = await User.findOne({ email: email.toLowerCase() });
            if (emailExists) {
                return res.status(400).json({ success: false, message: 'Email already registered' });
            }
        }

        // Auto-generate Employee Code
        const employeeCode = await generateEmployeeCode();

        // Create User account
        const user = await User.create({
            name,
            email: email || undefined,
            password: password || 'password123',
            role,
            uniqueId: employeeCode
        });

        // Create Employee profile
        const employee = await Employee.create({
            user: user._id,
            employeeCode,
            department,
            designation,
            contact,
            address,
            joiningDate,
            createdBy: req.user.id
        });

        res.status(201).json({
            success: true,
            message: 'Employee created successfully',
            data: { employee, employeeCode }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private (Super Admin)
exports.getEmployees = async (req, res) => {
    try {
        const filter = {};
        if (req.query.department) filter.department = req.query.department;

        const employees = await Employee.find(filter)
            .populate('user', 'name email profileImage isActive uniqueId role')
            .populate('department', 'name code')
            .populate('subjects', 'name code')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, count: employees.length, data: employees });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get single employee
// @route   GET /api/employees/:id
// @access  Private (Super Admin)
exports.getEmployee = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate('user', 'name email profileImage isActive uniqueId role')
            .populate('department', 'name code')
            .populate('subjects', 'name code')
            .populate('classes', 'name semester');

        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found' });
        }

        res.status(200).json({ success: true, data: employee });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private (Super Admin)
exports.updateEmployee = async (req, res) => {
    try {
        const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        }).populate('user', 'name email role').populate('department', 'name');

        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found' });
        }

        res.status(200).json({ success: true, data: employee });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Private (Super Admin)
exports.deleteEmployee = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found' });
        }
        await User.findByIdAndDelete(employee.user);
        await employee.deleteOne();
        res.status(200).json({ success: true, message: 'Employee deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get next Employee Code preview
// @route   GET /api/employees/next-code
// @access  Private (Super Admin)
exports.getNextCode = async (req, res) => {
    try {
        const employeeCode = await generateEmployeeCode();
        res.status(200).json({ success: true, data: employeeCode });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
