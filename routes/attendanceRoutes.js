const express = require('express');
const {
    markBulkAttendance, getAttendance, getMyAttendance,
    getAttendanceReport, getStats
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

// Faculty/Admin mark attendance
router.post('/mark-bulk', protect, authorize('Super Admin', 'Faculty'), markBulkAttendance);

// Student's own attendance
router.get('/me', protect, authorize('Student'), getMyAttendance);

// Admin reports
router.get('/report', protect, authorize('Super Admin', 'Faculty'), getAttendanceReport);

// Dashboard stats
router.get('/stats', protect, authorize('Super Admin'), getStats);

// General attendance (admin/faculty)
router.get('/', protect, authorize('Super Admin', 'Faculty'), getAttendance);

module.exports = router;
