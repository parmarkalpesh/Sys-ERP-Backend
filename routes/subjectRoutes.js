const express = require('express');
const {
    createSubject, getSubjects, updateSubject, deleteSubject
} = require('../controllers/subjectController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.route('/')
    .post(protect, authorize('Super Admin'), createSubject)
    .get(protect, getSubjects); // All roles can view subjects

router.route('/:id')
    .put(protect, authorize('Super Admin'), updateSubject)
    .delete(protect, authorize('Super Admin'), deleteSubject);

module.exports = router;
