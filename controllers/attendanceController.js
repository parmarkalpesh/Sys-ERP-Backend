const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Employee = require('../models/Employee');

// Strip time from date — only keep year/month/day
const stripTime = (date) => {
    const d = new Date(date || Date.now());
    d.setHours(0, 0, 0, 0);
    return d;
};

// @desc    Mark bulk attendance for a class/subject/date
// @route   POST /api/attendance/mark-bulk
// @access  Private (Faculty, Super Admin)
exports.markBulkAttendance = async (req, res) => {
    try {
        const { classId, subjectId, departmentId, date, records } = req.body;
        // records = [{ studentId, status, remarks }]

        if (!classId || !subjectId || !departmentId || !date) {
            return res.status(400).json({
                success: false,
                message: 'classId, subjectId, departmentId and date are required'
            });
        }

        if (!records || !Array.isArray(records) || records.length === 0) {
            return res.status(400).json({ success: false, message: 'Please provide attendance records' });
        }

        // Enforce: Faculty can mark attendance only for assigned classes/subjects
        if (req.user.role === 'Faculty') {
            const facultyProfile = await Employee.findOne({ user: req.user.id }).select('classes subjects');
            if (!facultyProfile) {
                return res.status(403).json({
                    success: false,
                    message: 'Faculty profile not found. Contact administrator.'
                });
            }

            const isClassAssigned = facultyProfile.classes?.some(
                cls => cls.toString() === classId.toString()
            );
            const isSubjectAssigned = facultyProfile.subjects?.some(
                sub => sub.toString() === subjectId.toString()
            );

            if (!isClassAssigned || !isSubjectAssigned) {
                return res.status(403).json({
                    success: false,
                    message: 'You are not assigned to this class/subject'
                });
            }
        }

        const attendanceDate = stripTime(date);

        const ops = records.map(({ studentId, status, remarks }) => ({
            updateOne: {
                filter: {
                    student: studentId,
                    subject: subjectId,
                    date: {
                        $gte: attendanceDate,
                        $lt: new Date(attendanceDate.getTime() + 86400000)
                    }
                },
                update: {
                    $set: {
                        student: studentId,
                        subject: subjectId,
                        class: classId,
                        department: departmentId,
                        date: attendanceDate,
                        status,
                        remarks: remarks || '',
                        recordedBy: req.user.id
                    }
                },
                upsert: true
            }
        }));

        await Attendance.bulkWrite(ops);

        res.status(200).json({ success: true, message: `Attendance marked for ${records.length} students` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get attendance records with filters
// @route   GET /api/attendance
// @access  Private (Super Admin, Faculty)
exports.getAttendance = async (req, res) => {
    try {
        const query = {};
        if (req.query.class) query.class = req.query.class;
        if (req.query.subject) query.subject = req.query.subject;
        if (req.query.department) query.department = req.query.department;
        if (req.query.student) query.student = req.query.student;
        if (req.query.date) {
            const searchDate = stripTime(req.query.date);
            query.date = { $gte: searchDate, $lt: new Date(searchDate.getTime() + 86400000) };
        }

        const records = await Attendance.find(query)
            .populate({ path: 'student', select: 'grNumber', populate: { path: 'user', select: 'name' } })
            .populate('subject', 'name code')
            .populate('class', 'name semester')
            .populate('department', 'name')
            .populate('recordedBy', 'name uniqueId')
            .sort({ date: -1 });

        res.status(200).json({ success: true, count: records.length, data: records });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get student's own attendance
// @route   GET /api/attendance/me
// @access  Private (Student)
exports.getMyAttendance = async (req, res) => {
    try {
        const student = await Student.findOne({ user: req.user.id });
        if (!student) {
            return res.status(404).json({ success: false, message: 'Student profile not found' });
        }

        const query = { student: student._id };
        if (req.query.subject) query.subject = req.query.subject;

        const records = await Attendance.find(query)
            .populate('subject', 'name code')
            .populate('recordedBy', 'name')
            .sort({ date: -1 });

        // Calculate summary per subject
        const summaryMap = {};
        records.forEach(rec => {
            const key = rec.subject?._id?.toString();
            if (!key) return;
            if (!summaryMap[key]) {
                summaryMap[key] = {
                    subject: rec.subject,
                    total: 0,
                    present: 0,
                    absent: 0,
                    late: 0,
                    excused: 0
                };
            }
            summaryMap[key].total++;
            const s = rec.status.toLowerCase();
            if (summaryMap[key][s] !== undefined) summaryMap[key][s]++;
        });

        const summary = Object.values(summaryMap).map(s => ({
            ...s,
            percentage: s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 0
        }));

        res.status(200).json({ success: true, count: records.length, data: records, summary });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get attendance report for a class/subject (admin full report)
// @route   GET /api/attendance/report
// @access  Private (Super Admin, Faculty)
exports.getAttendanceReport = async (req, res) => {
    try {
        const { classId, subjectId, from, to } = req.query;

        const query = {};
        if (classId) query.class = classId;
        if (subjectId) query.subject = subjectId;
        if (from || to) {
            query.date = {};
            if (from) query.date.$gte = stripTime(from);
            if (to) {
                const toDate = stripTime(to);
                toDate.setHours(23, 59, 59, 999);
                query.date.$lte = toDate;
            }
        }

        const records = await Attendance.find(query)
            .populate({ path: 'student', select: 'grNumber', populate: { path: 'user', select: 'name' } })
            .populate('subject', 'name code')
            .populate('class', 'name semester')
            .populate('recordedBy', 'name uniqueId')
            .sort({ date: -1, 'student.grNumber': 1 });

        res.status(200).json({ success: true, count: records.length, data: records });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get dashboard stats for Super Admin
// @route   GET /api/attendance/stats
// @access  Private (Super Admin)
exports.getStats = async (req, res) => {
    try {
        const today = stripTime(new Date());
        const todayEnd = new Date(today.getTime() + 86400000);

        const [totalStudents, todayAttendance, presentToday] = await Promise.all([
            Student.countDocuments({ status: 'Active' }),
            Attendance.countDocuments({ date: { $gte: today, $lt: todayEnd } }),
            Attendance.countDocuments({ date: { $gte: today, $lt: todayEnd }, status: 'Present' })
        ]);

        res.status(200).json({
            success: true,
            data: {
                totalStudents,
                todayAttendance,
                presentToday,
                absentToday: todayAttendance - presentToday,
                presentPercentage: todayAttendance > 0 ? Math.round((presentToday / todayAttendance) * 100) : 0
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
