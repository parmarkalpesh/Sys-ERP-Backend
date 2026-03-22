const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const Course = require('../models/Course');

// @GET /api/courses
exports.getCourses = asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
    const courses = await Course.find(filter).populate('department', 'name code').lean();
    sendResponse(res, 200, true, 'Courses fetched', courses);
});

// @POST /api/courses
exports.createCourse = asyncHandler(async (req, res) => {
    const course = await Course.create(req.body);
    await course.populate('department', 'name code');
    sendResponse(res, 201, true, 'Course created', course);
});

// @GET /api/courses/:id
exports.getCourse = asyncHandler(async (req, res) => {
    const course = await Course.findById(req.params.id).populate('department', 'name code');
    if (!course) return sendResponse(res, 404, false, 'Course not found');
    sendResponse(res, 200, true, 'Course fetched', course);
});

// @PUT /api/courses/:id
exports.updateCourse = asyncHandler(async (req, res) => {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
        .populate('department', 'name code');
    if (!course) return sendResponse(res, 404, false, 'Course not found');
    sendResponse(res, 200, true, 'Course updated', course);
});

// @DELETE /api/courses/:id
exports.deleteCourse = asyncHandler(async (req, res) => {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) return sendResponse(res, 404, false, 'Course not found');
    sendResponse(res, 200, true, 'Course deleted');
});
