const express = require('express');
const router = express.Router();
const { getAllUsers, toggleActive, resetPassword, getUserStats } = require('../controllers/userController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect, authorize('Super Admin'));
router.get('/', getAllUsers);
router.get('/stats', getUserStats);
router.patch('/:id/toggle-active', toggleActive);
router.patch('/:id/reset-password', resetPassword);

module.exports = router;
