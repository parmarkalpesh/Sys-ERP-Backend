const express = require('express');
const router = express.Router();
const {
    getNotifications, createNotification, markRead, markAllRead, deleteNotification
} = require('../controllers/notificationController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);
router.get('/', getNotifications);
router.post('/', authorize('Super Admin'), createNotification);
router.patch('/mark-all-read', markAllRead);
router.patch('/:id/read', markRead);
router.delete('/:id', authorize('Super Admin'), deleteNotification);

module.exports = router;
