require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const connectDB = require('./config/db');

// Connect to database
connectDB();

const app = express();

// Security Middlewares
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 10000 : 100,
    message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});
app.use('/api', limiter);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Dev logging
if (process.env.NODE_ENV !== 'production') {
    app.use(morgan('dev'));
}

// ── Mount Routes ──────────────────────────────────────────
// Auth
app.use('/api/auth', require('./routes/authRoutes'));
// User management
app.use('/api/users', require('./routes/userRoutes'));
// Academic entities
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/departments', require('./routes/departmentRoutes'));
app.use('/api/courses', require('./routes/courseRoutes'));
app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/subjects', require('./routes/subjectRoutes'));
// Scheduling
app.use('/api/timetable', require('./routes/timetableRoutes'));
// Attendance
app.use('/api/attendance', require('./routes/attendanceRoutes'));
// Fees & finance
app.use('/api/fees', require('./routes/feeRoutes'));
// Reports & analytics
app.use('/api/reports', require('./routes/reportRoutes'));
// Notifications
app.use('/api/notifications', require('./routes/notificationRoutes'));

// Health check
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'EduSys ERP API is running...',
        version: '3.0',
        endpoints: [
            '/api/auth', '/api/users', '/api/students', '/api/employees',
            '/api/departments', '/api/courses', '/api/classes', '/api/subjects',
            '/api/timetable', '/api/attendance', '/api/fees', '/api/reports', '/api/notifications'
        ]
    });
});

// 404
app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Global Error handler
app.use((err, req, res, next) => {
    console.error(`[ERROR] ${err.message}`);
    if (process.env.NODE_ENV !== 'production') console.error(err.stack);

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0];
        return res.status(400).json({ success: false, message: `${field} already exists` });
    }
    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map(e => e.message);
        return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error'
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ EduSys ERP Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});
