const XLSX = require('xlsx');

/**
 * Generate an Excel file buffer from attendance records
 * @param {Array} records - Attendance records (populated)
 * @returns {Buffer} xlsx buffer
 */
const generateAttendanceExcel = (records) => {
    const rows = records.map((r, i) => ({
        '#': i + 1,
        'Date': r.date ? new Date(r.date).toLocaleDateString('en-IN') : '',
        'GR Number': r.student?.grNumber || '',
        'Student Name': r.student?.user?.name || '',
        'Subject': r.subject?.name || '',
        'Subject Code': r.subject?.code || '',
        'Class': r.class?.name || '',
        'Department': r.department?.name || '',
        'Status': r.status || '',
        'Recorded By': r.recordedBy?.name || '',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);

    // Column widths
    ws['!cols'] = [
        { wch: 4 }, { wch: 12 }, { wch: 14 }, { wch: 22 },
        { wch: 20 }, { wch: 12 }, { wch: 16 }, { wch: 20 }, { wch: 10 }, { wch: 20 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Attendance Report');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

/**
 * Generate a student-wise attendance summary Excel
 */
const generateSummaryExcel = (summaryData) => {
    const rows = summaryData.map((s, i) => ({
        '#': i + 1,
        'GR Number': s.grNumber || '',
        'Student Name': s.name || '',
        'Total Classes': s.total || 0,
        'Present': s.present || 0,
        'Absent': s.absent || 0,
        'Late': s.late || 0,
        'Attendance %': `${s.percentage || 0}%`,
        'Status': (s.percentage || 0) >= 75 ? 'Good' : 'Low',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
        { wch: 4 }, { wch: 14 }, { wch: 22 }, { wch: 14 },
        { wch: 10 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 10 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance Summary');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

module.exports = { generateAttendanceExcel, generateSummaryExcel };
