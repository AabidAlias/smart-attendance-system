/**
 * Attendance Routes
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const asyncHandler = require('express-async-handler');
const {
  markAttendance,
  getAttendance,
  getTodayAttendance,
  getStudentReport,
  getDashboardStats,
} = require('../controllers/attendanceController');

// POST /api/attendance - Mark attendance (from Python ML service, no auth)
router.post('/', markAttendance);

// GET /api/attendance - Get all records (admin)
router.get('/', auth, getAttendance);

// GET /api/attendance/today - Today's attendance
router.get('/today', auth, getTodayAttendance);

// GET /api/attendance/stats - Dashboard statistics
router.get('/stats', auth, getDashboardStats);

// GET /api/attendance/report/:studentId
router.get('/report/:studentId', auth, getStudentReport);

module.exports = router;