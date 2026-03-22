const express = require('express');
const router = express.Router();
const { getAttendanceOverview, exportToExcel } = require('../controllers/reportController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);
router.get('/attendance-overview', authorize('Super Admin', 'Faculty'), getAttendanceOverview);
router.get('/export-excel', authorize('Super Admin', 'Faculty'), exportToExcel);

module.exports = router;
