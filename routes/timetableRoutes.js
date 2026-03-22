const express = require('express');
const router = express.Router();
const {
    getTimetable, getMyTimetable, createEntry, updateEntry, deleteEntry
} = require('../controllers/timetableController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);
router.get('/my', getMyTimetable);
router.route('/')
    .get(getTimetable)
    .post(authorize('Super Admin'), createEntry);
router.route('/:id')
    .put(authorize('Super Admin'), updateEntry)
    .delete(authorize('Super Admin'), deleteEntry);

module.exports = router;
