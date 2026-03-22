const express = require('express');
const {
    createDepartment, getDepartments, updateDepartment, deleteDepartment
} = require('../controllers/departmentController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.route('/')
    .post(protect, authorize('Super Admin'), createDepartment)
    .get(protect, getDepartments); // All roles can view departments

router.route('/:id')
    .put(protect, authorize('Super Admin'), updateDepartment)
    .delete(protect, authorize('Super Admin'), deleteDepartment);

module.exports = router;
