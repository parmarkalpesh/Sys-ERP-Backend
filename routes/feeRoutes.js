const express = require('express');
const { protect, authorize } = require('../middlewares/authMiddleware');
const {
    createFeeStructure,
    getFeeStructures,
    collectFee,
    getReceipt,
    createScholarship,
    createFine,
    getMyFees,
    getFeeSummaryReport
} = require('../controllers/feeController');

const router = express.Router();

// Fee structures
router.route('/structures')
    .post(protect, authorize('Super Admin'), createFeeStructure)
    .get(protect, authorize('Super Admin'), getFeeStructures);

// Fee collection & receipts (entry only by Super Admin)
router.post('/collect', protect, authorize('Super Admin'), collectFee);
router.get('/receipts/:id', protect, authorize('Super Admin', 'Employee'), getReceipt);

// Scholarships & fines
router.post('/scholarships', protect, authorize('Super Admin'), createScholarship);
router.post('/fines', protect, authorize('Super Admin', 'Employee'), createFine);

// Student self-service
router.get('/me', protect, authorize('Student'), getMyFees);

// Reports
router.get('/reports/summary', protect, authorize('Super Admin'), getFeeSummaryReport);

module.exports = router;

