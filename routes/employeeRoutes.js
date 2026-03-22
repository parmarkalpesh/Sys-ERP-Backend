const express = require('express');
const { body } = require('express-validator');
const {
    createEmployee, getEmployees, getEmployee,
    updateEmployee, deleteEmployee, getNextCode,
    getMyProfile
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

// Self-service profile for faculty/employees
router.get('/me', protect, authorize('Faculty', 'Employee'), getMyProfile);

router.get('/next-code', protect, authorize('Super Admin'), getNextCode);

// Employee creation validation
const employeeValidation = [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('role').isIn(['Faculty', 'Employee']).withMessage('Role must be Faculty or Employee'),
    body('designation').notEmpty().withMessage('Designation is required').trim(),
];

router.route('/')
    .post(protect, authorize('Super Admin'), employeeValidation, createEmployee)
    .get(protect, authorize('Super Admin'), getEmployees);

router.route('/:id')
    .get(protect, authorize('Super Admin'), getEmployee)
    .put(protect, authorize('Super Admin'), updateEmployee)
    .delete(protect, authorize('Super Admin'), deleteEmployee);

module.exports = router;
