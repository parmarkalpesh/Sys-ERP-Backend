const Student = require('../models/Student');
const Employee = require('../models/Employee');

/**
 * Generate next GR number: GR-YYYY-NNNN
 */
const generateGRNumber = async () => {
    const year = new Date().getFullYear();
    const prefix = `GR-${year}-`;
    const last = await Student.findOne({ grNumber: { $regex: `^${prefix}` } })
        .sort({ grNumber: -1 })
        .lean();
    if (!last) return `${prefix}0001`;
    const lastNum = parseInt(last.grNumber.split('-')[2], 10);
    return `${prefix}${String(lastNum + 1).padStart(4, '0')}`;
};

/**
 * Generate next Employee Code: EMP-YYYY-NNNN
 */
const generateEmployeeCode = async () => {
    const year = new Date().getFullYear();
    const prefix = `EMP-${year}-`;
    const last = await Employee.findOne({ employeeCode: { $regex: `^${prefix}` } })
        .sort({ employeeCode: -1 })
        .lean();
    if (!last) return `${prefix}0001`;
    const lastNum = parseInt(last.employeeCode.split('-')[2], 10);
    return `${prefix}${String(lastNum + 1).padStart(4, '0')}`;
};

module.exports = { generateGRNumber, generateEmployeeCode };
