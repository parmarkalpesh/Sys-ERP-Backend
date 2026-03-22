const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const Timetable = require('../models/Timetable');

// @GET /api/timetable — by class or faculty
exports.getTimetable = asyncHandler(async (req, res) => {
    const filter = { isActive: true };
    if (req.query.class) filter.class = req.query.class;
    if (req.query.faculty) filter.faculty = req.query.faculty;
    if (req.query.day) filter.dayOfWeek = req.query.day;

    const entries = await Timetable.find(filter)
        .populate('class', 'name')
        .populate('subject', 'name code')
        .populate('faculty', 'name email')
        .sort({ dayOfWeek: 1, startTime: 1 })
        .lean();
    sendResponse(res, 200, true, 'Timetable fetched', entries);
});

// @GET /api/timetable/my — faculty gets their own schedule
exports.getMyTimetable = asyncHandler(async (req, res) => {
    const entries = await Timetable.find({ faculty: req.user.id, isActive: true })
        .populate('class', 'name department')
        .populate('subject', 'name code')
        .sort({ dayOfWeek: 1, startTime: 1 })
        .lean();
    sendResponse(res, 200, true, 'My timetable fetched', entries);
});

// @POST /api/timetable
exports.createEntry = asyncHandler(async (req, res) => {
    const entry = await Timetable.create(req.body);
    await entry.populate([
        { path: 'class', select: 'name' },
        { path: 'subject', select: 'name code' },
        { path: 'faculty', select: 'name email' }
    ]);
    sendResponse(res, 201, true, 'Timetable entry created', entry);
});

// @PUT /api/timetable/:id
exports.updateEntry = asyncHandler(async (req, res) => {
    const entry = await Timetable.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
        .populate('class subject faculty', 'name code email');
    if (!entry) return sendResponse(res, 404, false, 'Entry not found');
    sendResponse(res, 200, true, 'Entry updated', entry);
});

// @DELETE /api/timetable/:id
exports.deleteEntry = asyncHandler(async (req, res) => {
    await Timetable.findByIdAndDelete(req.params.id);
    sendResponse(res, 200, true, 'Entry deleted');
});
