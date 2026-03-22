const Class = require('../models/Class');

// @desc    Create class
// @route   POST /api/classes
// @access  Private (Super Admin)
exports.createClass = async (req, res) => {
    try {
        const cls = await Class.create(req.body);
        await cls.populate('department', 'name code');
        res.status(201).json({ success: true, data: cls });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all classes (optionally filter by department)
// @route   GET /api/classes
// @access  Private
exports.getClasses = async (req, res) => {
    try {
        const filter = {};
        if (req.query.department) filter.department = req.query.department;

        const classes = await Class.find(filter)
            .populate('department', 'name code')
            .sort({ name: 1 });

        res.status(200).json({ success: true, count: classes.length, data: classes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update class
// @route   PUT /api/classes/:id
// @access  Private (Super Admin)
exports.updateClass = async (req, res) => {
    try {
        const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
            .populate('department', 'name code');
        if (!cls) {
            return res.status(404).json({ success: false, message: 'Class not found' });
        }
        res.status(200).json({ success: true, data: cls });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Delete class
// @route   DELETE /api/classes/:id
// @access  Private (Super Admin)
exports.deleteClass = async (req, res) => {
    try {
        const cls = await Class.findByIdAndDelete(req.params.id);
        if (!cls) {
            return res.status(404).json({ success: false, message: 'Class not found' });
        }
        res.status(200).json({ success: true, message: 'Class deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
