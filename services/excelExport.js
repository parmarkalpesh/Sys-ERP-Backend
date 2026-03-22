const ExcelJS = require('exceljs');

/**
 * Generate an Excel file buffer from attendance records
 * @param {Array} records - Attendance records (populated)
 * @returns {Promise<Buffer>} xlsx buffer
 */
const generateAttendanceExcel = async (records) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Attendance Report');

    // Define columns
    ws.columns = [
        { header: '#',            key: 'no',         width: 5  },
        { header: 'Date',         key: 'date',        width: 14 },
        { header: 'GR Number',    key: 'grNumber',    width: 16 },
        { header: 'Student Name', key: 'name',        width: 24 },
        { header: 'Subject',      key: 'subject',     width: 22 },
        { header: 'Subject Code', key: 'subjectCode', width: 14 },
        { header: 'Class',        key: 'class',       width: 18 },
        { header: 'Department',   key: 'department',  width: 22 },
        { header: 'Status',       key: 'status',      width: 12 },
        { header: 'Recorded By',  key: 'recordedBy',  width: 22 },
    ];

    // Style header row
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: 'FF4F46E5' }
    };
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Add data rows
    records.forEach((r, i) => {
        ws.addRow({
            no:          i + 1,
            date:        r.date ? new Date(r.date).toLocaleDateString('en-IN') : '',
            grNumber:    r.student?.grNumber || '',
            name:        r.student?.user?.name || '',
            subject:     r.subject?.name || '',
            subjectCode: r.subject?.code || '',
            class:       r.class?.name || '',
            department:  r.department?.name || '',
            status:      r.status || '',
            recordedBy:  r.recordedBy?.name || '',
        });
    });

    return wb.xlsx.writeBuffer();
};

/**
 * Generate a student-wise attendance summary Excel
 * @param {Array} summaryData
 * @returns {Promise<Buffer>} xlsx buffer
 */
const generateSummaryExcel = async (summaryData) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Attendance Summary');

    ws.columns = [
        { header: '#',              key: 'no',         width: 5  },
        { header: 'GR Number',      key: 'grNumber',   width: 16 },
        { header: 'Student Name',   key: 'name',       width: 24 },
        { header: 'Total Classes',  key: 'total',      width: 14 },
        { header: 'Present',        key: 'present',    width: 10 },
        { header: 'Absent',         key: 'absent',     width: 10 },
        { header: 'Late',           key: 'late',       width: 8  },
        { header: 'Attendance %',   key: 'percentage', width: 14 },
        { header: 'Status',         key: 'status',     width: 10 },
    ];

    ws.getRow(1).fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: 'FF4F46E5' }
    };
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    summaryData.forEach((s, i) => {
        const pct = s.percentage || 0;
        ws.addRow({
            no:         i + 1,
            grNumber:   s.grNumber || '',
            name:       s.name || '',
            total:      s.total || 0,
            present:    s.present || 0,
            absent:     s.absent || 0,
            late:       s.late || 0,
            percentage: `${pct}%`,
            status:     pct >= 75 ? 'Good' : 'Low',
        });
    });

    return wb.xlsx.writeBuffer();
};

module.exports = { generateAttendanceExcel, generateSummaryExcel };
