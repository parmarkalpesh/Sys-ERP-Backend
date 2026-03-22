const express = require('express');
const { body } = require('express-validator');
const {
    admitStudent, getStudents, getMyProfile,
    getStudent, updateStudent, deleteStudent, getNextGR
} = require('../controllers/studentController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

// Student self-service
router.get('/me', protect, authorize('Student'), getMyProfile);

// Next GR preview
router.get('/next-gr', protect, authorize('Super Admin'), getNextGR);

// Student creation validation
const studentValidation = [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('department').notEmpty().withMessage('Department is required'),
    body('course').notEmpty().withMessage('Course is required'),
    body('batch').notEmpty().withMessage('Batch year is required'),
];

// Admin management
router.route('/')
    .post(protect, authorize('Super Admin'), studentValidation, admitStudent)
    .get(protect, authorize('Super Admin', 'Faculty'), getStudents);

router.route('/:id')
    .get(protect, authorize('Super Admin', 'Faculty'), getStudent)
    .put(protect, authorize('Super Admin'), updateStudent)
    .delete(protect, authorize('Super Admin'), deleteStudent);

module.exports = router;
