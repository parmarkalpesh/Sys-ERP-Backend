const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const User = require('../models/User');
const Student = require('../models/Student');
const Employee = require('../models/Employee');

// @GET /api/users — list all users with pagination
exports.getAllUsers = asyncHandler(async (req, res) => {
    const { role, search, page = 1, limit = 20, isActive } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
            { uniqueId: { $regex: search, $options: 'i' } }
        ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(filter);
    const users = await User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean();
    sendResponse(res, 200, true, 'Users fetched', users, { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) });
});

// @PATCH /api/users/:id/toggle-active — activate/deactivate user
exports.toggleActive = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return sendResponse(res, 404, false, 'User not found');
    if (user.role === 'Super Admin') return sendResponse(res, 403, false, 'Cannot deactivate Super Admin');
    user.isActive = !user.isActive;
    await user.save();
    sendResponse(res, 200, true, `User ${user.isActive ? 'activated' : 'deactivated'}`, { isActive: user.isActive });
});

// @PATCH /api/users/:id/reset-password — reset to default password
exports.resetPassword = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return sendResponse(res, 404, false, 'User not found');
    user.password = req.body.newPassword || 'password123';
    await user.save();
    sendResponse(res, 200, true, 'Password reset successfully');
});

// @GET /api/users/stats — overview counts for admin
exports.getUserStats = asyncHandler(async (req, res) => {
    const [totalUsers, totalStudents, totalFaculty, totalEmployees, activeUsers] = await Promise.all([
        User.countDocuments(),
        Student.countDocuments({ status: 'Active' }),
        User.countDocuments({ role: 'Faculty', isActive: true }),
        User.countDocuments({ role: 'Employee', isActive: true }),
        User.countDocuments({ isActive: true }),
    ]);
    sendResponse(res, 200, true, 'User stats fetched', {
        totalUsers, totalStudents, totalFaculty, totalEmployees, activeUsers,
        inactiveUsers: totalUsers - activeUsers
    });
});
