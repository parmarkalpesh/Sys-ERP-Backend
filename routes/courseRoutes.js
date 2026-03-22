const express = require('express');
const router = express.Router();
const {
    getCourses, createCourse, getCourse, updateCourse, deleteCourse
} = require('../controllers/courseController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);
router.route('/')
    .get(getCourses)
    .post(authorize('Super Admin'), createCourse);
router.route('/:id')
    .get(getCourse)
    .put(authorize('Super Admin'), updateCourse)
    .delete(authorize('Super Admin'), deleteCourse);

module.exports = router;
