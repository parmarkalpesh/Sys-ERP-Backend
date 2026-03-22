const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const Notification = require('../models/Notification');

// @GET /api/notifications  — for current user's role
exports.getNotifications = asyncHandler(async (req, res) => {
    const userRole = req.user.role;
    const userId = req.user.id;

    const notifications = await Notification.find({
        $or: [
            { targetRoles: 'All' },
            { targetRoles: userRole },
            { targetUsers: userId }
        ],
        // not expired
        $or: [
            { expiresAt: null },
            { expiresAt: { $gt: new Date() } }
        ]
    })
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

    // Add isRead field per user
    const enriched = notifications.map(n => ({
        ...n,
        isRead: n.readBy?.some(id => id.toString() === userId)
    }));

    const unreadCount = enriched.filter(n => !n.isRead).length;

    sendResponse(res, 200, true, 'Notifications fetched', enriched, { unreadCount });
});

// @POST /api/notifications  — Super Admin only
exports.createNotification = asyncHandler(async (req, res) => {
    const notification = await Notification.create({
        ...req.body,
        createdBy: req.user.id
    });
    sendResponse(res, 201, true, 'Notification created', notification);
});

// @PATCH /api/notifications/:id/read  — mark as read
exports.markRead = asyncHandler(async (req, res) => {
    const notification = await Notification.findByIdAndUpdate(
        req.params.id,
        { $addToSet: { readBy: req.user.id } },
        { new: true }
    );
    if (!notification) return sendResponse(res, 404, false, 'Notification not found');
    sendResponse(res, 200, true, 'Marked as read');
});

// @PATCH /api/notifications/mark-all-read — mark all as read
exports.markAllRead = asyncHandler(async (req, res) => {
    const userRole = req.user.role;
    const userId = req.user.id;
    await Notification.updateMany(
        {
            $or: [{ targetRoles: 'All' }, { targetRoles: userRole }, { targetUsers: userId }],
            readBy: { $ne: userId }
        },
        { $addToSet: { readBy: userId } }
    );
    sendResponse(res, 200, true, 'All notifications marked as read');
});

// @DELETE /api/notifications/:id — Super Admin only
exports.deleteNotification = asyncHandler(async (req, res) => {
    await Notification.findByIdAndDelete(req.params.id);
    sendResponse(res, 200, true, 'Notification deleted');
});
