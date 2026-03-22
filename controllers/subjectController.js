const Subject = require('../models/Subject');

// @desc    Create subject
// @route   POST /api/subjects
// @access  Private (Super Admin)
exports.createSubject = async (req, res) => {
    try {
        const subject = await Subject.create(req.body);
        await subject.populate([
            { path: 'department', select: 'name code' },
            { path: 'class', select: 'name semester' },
            { path: 'faculty', select: 'name uniqueId' }
        ]);
        res.status(201).json({ success: true, data: subject });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Subject code already exists' });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all subjects (filter by class or department)
// @route   GET /api/subjects
// @access  Private
exports.getSubjects = async (req, res) => {
    try {
        const filter = {};
        if (req.query.department) filter.department = req.query.department;
        if (req.query.class) filter.class = req.query.class;
        if (req.query.faculty) filter.faculty = req.query.faculty;

        const subjects = await Subject.find(filter)
            .populate('department', 'name code')
            .populate('class', 'name semester')
            .populate('faculty', 'name uniqueId')
            .sort({ name: 1 });

        res.status(200).json({ success: true, count: subjects.length, data: subjects });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private (Super Admin)
exports.updateSubject = async (req, res) => {
    try {
        const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
            .populate('department', 'name')
            .populate('class', 'name')
            .populate('faculty', 'name uniqueId');

        if (!subject) {
            return res.status(404).json({ success: false, message: 'Subject not found' });
        }
        res.status(200).json({ success: true, data: subject });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private (Super Admin)
exports.deleteSubject = async (req, res) => {
    try {
        const subject = await Subject.findByIdAndDelete(req.params.id);
        if (!subject) {
            return res.status(404).json({ success: false, message: 'Subject not found' });
        }
        res.status(200).json({ success: true, message: 'Subject deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
