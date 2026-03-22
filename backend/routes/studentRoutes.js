/**
 * Student Routes
 * All routes related to student management
 */

const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getDepartments,
} = require('../controllers/studentController');

// GET  /api/students  - List all students (public — required by Python ML service)
// POST /api/students  - Create student (admin only)
router.route('/')
  .get(getStudents)
  .post(auth, upload.single('image'), createStudent);

// GET  /api/students/departments - Get unique department list
router.get('/departments', auth, getDepartments);

// GET    /api/students/:id    - Get single student
// PUT    /api/students/:id    - Update student
// DELETE /api/students/:id    - Delete student
router.route('/:id')
  .get(auth, getStudentById)
  .put(auth, upload.single('image'), updateStudent)
  .delete(auth, deleteStudent);

module.exports = router;