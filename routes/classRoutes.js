const express = require('express');
const {
    createClass, getClasses, updateClass, deleteClass
} = require('../controllers/classController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.route('/')
    .post(protect, authorize('Super Admin'), createClass)
    .get(protect, getClasses); // All roles can view classes

router.route('/:id')
    .put(protect, authorize('Super Admin'), updateClass)
    .delete(protect, authorize('Super Admin'), deleteClass);

module.exports = router;
