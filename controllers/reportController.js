const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { generateAttendanceExcel, generateSummaryExcel } = require('../services/excelExport');

// @GET /api/reports/attendance-overview — full analytics
exports.getAttendanceOverview = asyncHandler(async (req, res) => {
    const { from, to, classId, subjectId, departmentId } = req.query;

    const match = {};
    if (from || to) {
        match.date = {};
        if (from) match.date.$gte = new Date(from);
        if (to) {
            const toDate = new Date(to);
            toDate.setHours(23, 59, 59, 999);
            match.date.$lte = toDate;
        }
    }
    if (classId) match.class = require('mongoose').Types.ObjectId.createFromHexString(classId);
    if (subjectId) match.subject = require('mongoose').Types.ObjectId.createFromHexString(subjectId);
    if (departmentId) match.department = require('mongoose').Types.ObjectId.createFromHexString(departmentId);

    // Overall status counts
    const statusCounts = await Attendance.aggregate([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Per-day trend (last 7 days if no date filter)
    const trendMatch = { ...match };
    if (!from && !to) {
        const sevenAgo = new Date();
        sevenAgo.setDate(sevenAgo.getDate() - 7);
        trendMatch.date = { $gte: sevenAgo };
    }
    const trend = await Attendance.aggregate([
        { $match: trendMatch },
        {
            $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
                present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
                absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
                late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
                total: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    // Per-subject breakdown
    const subjectBreakdown = await Attendance.aggregate([
        { $match: match },
        {
            $group: {
                _id: '$subject',
                present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
                absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
                late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
                total: { $sum: 1 }
            }
        },
        {
            $lookup: {
                from: 'subjects', localField: '_id', foreignField: '_id', as: 'subjectInfo'
            }
        },
        { $unwind: { path: '$subjectInfo', preserveNullAndEmpty: true } },
        {
            $project: {
                subject: '$subjectInfo.name',
                code: '$subjectInfo.code',
                present: 1, absent: 1, late: 1, total: 1,
                percentage: {
                    $round: [{ $multiply: [{ $divide: ['$present', { $max: ['$total', 1] }] }, 100] }, 1]
                }
            }
        }
    ]);

    // Student-wise summary (for low attendance alert)
    const studentSummary = await Attendance.aggregate([
        { $match: match },
        {
            $group: {
                _id: '$student',
                present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
                absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
                late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
                total: { $sum: 1 }
            }
        },
        {
            $lookup: {
                from: 'students', localField: '_id', foreignField: '_id', as: 'studentInfo'
            }
        },
        { $unwind: { path: '$studentInfo', preserveNullAndEmpty: true } },
        {
            $lookup: {
                from: 'users', localField: 'studentInfo.user', foreignField: '_id', as: 'userInfo'
            }
        },
        { $unwind: { path: '$userInfo', preserveNullAndEmpty: true } },
        {
            $project: {
                grNumber: '$studentInfo.grNumber',
                name: '$userInfo.name',
                present: 1, absent: 1, late: 1, total: 1,
                percentage: {
                    $round: [{ $multiply: [{ $divide: [{ $add: ['$present', '$late'] }, { $max: ['$total', 1] }] }, 100] }, 1]
                }
            }
        },
        { $sort: { percentage: 1 } }
    ]);

    const totalRecords = statusCounts.reduce((a, c) => a + c.count, 0);
    const presentTotal = statusCounts.find(s => s._id === 'Present')?.count || 0;
    const absentTotal = statusCounts.find(s => s._id === 'Absent')?.count || 0;
    const lateTotal = statusCounts.find(s => s._id === 'Late')?.count || 0;
    const overallPct = totalRecords > 0 ? Math.round(((presentTotal + lateTotal) / totalRecords) * 100) : 0;

    sendResponse(res, 200, true, 'Analytics fetched', {
        summary: { total: totalRecords, present: presentTotal, absent: absentTotal, late: lateTotal, overallPct },
        trend,
        subjectBreakdown,
        studentSummary,
        lowAttendanceStudents: studentSummary.filter(s => s.percentage < 75)
    });
});

// @GET /api/reports/export-excel — download Excel report
exports.exportToExcel = asyncHandler(async (req, res) => {
    const { from, to, classId, subjectId, type = 'detail' } = req.query;

    const filter = {};
    if (from) filter.date = { $gte: new Date(from) };
    if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.date = { ...filter.date, $lte: toDate };
    }
    if (classId) filter.class = classId;
    if (subjectId) filter.subject = subjectId;

    let buffer;
    const filename = `attendance_${type}_${Date.now()}.xlsx`;

    if (type === 'summary') {
        // Student-wise summary
        const aggregated = await Attendance.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: '$student',
                    present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
                    late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
                    total: { $sum: 1 }
                }
            }
        ]);
        const Student = require('../models/Student');
        const populated = await Promise.all(aggregated.map(async r => {
            const s = await Student.findById(r._id).populate('user', 'name').lean();
            return {
                grNumber: s?.grNumber || '',
                name: s?.user?.name || '',
                ...r,
                percentage: r.total > 0 ? Math.round(((r.present + r.late) / r.total) * 100) : 0
            };
        }));
        buffer = generateSummaryExcel(populated);
    } else {
        const records = await Attendance.find(filter)
            .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
            .populate('subject', 'name code')
            .populate('class', 'name')
            .populate('department', 'name')
            .populate('recordedBy', 'name')
            .sort({ date: -1 })
            .lean();
        buffer = generateAttendanceExcel(records);
    }

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
});
