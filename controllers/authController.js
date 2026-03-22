const User = require('../models/User');
const jwt = require('jsonwebtoken');

// @desc    Login user (by uniqueId or email + password)
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { loginId, email, password } = req.body;

        // Support both loginId (GR/EmpCode) and legacy email field
        const identifier = loginId || email;

        if (!identifier || !password) {
            return res.status(400).json({ success: false, message: 'Please provide your ID/email and password' });
        }

        // Find user by uniqueId (GR/EmpCode) or email
        const user = await User.findOne({
            $or: [{ uniqueId: identifier }, { email: identifier.toLowerCase() }]
        }).select('+password');

        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        if (!user.isActive) {
            return res.status(401).json({ success: false, message: 'Your account has been deactivated. Please contact the administrator.' });
        }

        // Check if password matches
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        sendTokenResponse(user, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
    res.status(200).json({ success: true, message: 'Logged out successfully' });
};

// Helper function — create JWT and send response
const sendTokenResponse = (user, statusCode, res) => {
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });

    res.status(statusCode).json({
        success: true,
        token,
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            uniqueId: user.uniqueId,
            role: user.role,
            profileImage: user.profileImage
        }
    });
};
