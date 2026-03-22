/**
 * Attendance Controller
 * Handles attendance marking (from Python ML service) and reporting
 */

const Attendance = require('../models/Attendance');
const Student = require('../models/Student');

// ─── Helper: get today's date string ─────────────────────────────────────────
const getTodayDate = () => new Date().toISOString().split('T')[0]; // YYYY-MM-DD

// ─── POST mark attendance (called by Python service or manually) ──────────────
const markAttendance = async (req, res) => {
  try {
    const { name, student_id, timestamp } = req.body;

    if (!student_id || !name) {
      return res.status(400).json({ success: false, message: 'student_id and name are required' });
    }

    // Use provided timestamp or current time
    const now = timestamp ? new Date(timestamp) : new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().split(' ')[0]; // HH:MM:SS

    // Look up student for department
    const student = await Student.findOne({ student_id: student_id.toUpperCase() });

    // Prevent duplicate attendance for the same day
    const existing = await Attendance.findOne({ student_id: student_id.toUpperCase(), date });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Attendance already marked for today',
        attendance: existing,
        duplicate: true,
      });
    }

    const attendance = await Attendance.create({
      student_id: student_id.toUpperCase(),
      name,
      department: student?.department || '',
      date,
      time,
      status: 'present',
      method: req.body.method || 'face_recognition',
    });

    res.status(201).json({
      success: true,
      message: `Attendance marked for ${name}`,
      attendance,
    });
  } catch (err) {
    // Handle duplicate key error (race condition)
    if (err.code === 11000) {
      return res.status(200).json({ success: true, message: 'Attendance already recorded today' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET all attendance (with filters) ───────────────────────────────────────
const getAttendance = async (req, res) => {
  try {
    const { date, student_id, department, startDate, endDate, page = 1, limit = 50 } = req.query;

    let query = {};

    if (date) query.date = date;
    if (student_id) query.student_id = student_id.toUpperCase();
    if (department) query.department = { $regex: department, $options: 'i' };

    // Date range filter
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Attendance.countDocuments(query);
    const records = await Attendance.find(query)
      .sort({ date: -1, time: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET today's attendance ───────────────────────────────────────────────────
const getTodayAttendance = async (req, res) => {
  try {
    const today = getTodayDate();
    const records = await Attendance.find({ date: today }).sort({ time: -1 });

    // Also get total students for attendance rate
    const totalStudents = await Student.countDocuments({ isActive: true });

    res.json({
      success: true,
      date: today,
      totalStudents,
      presentCount: records.length,
      attendanceRate: totalStudents > 0
        ? ((records.length / totalStudents) * 100).toFixed(1)
        : '0.0',
      records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET student attendance report ───────────────────────────────────────────
const getStudentReport = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { month, year } = req.query;

    let query = { student_id: studentId.toUpperCase() };

    // Filter by month/year if provided
    if (month && year) {
      const monthStr = String(month).padStart(2, '0');
      query.date = { $regex: `^${year}-${monthStr}` };
    }

    const records = await Attendance.find(query).sort({ date: -1 });
    const student = await Student.findOne({ student_id: studentId.toUpperCase() });

    res.json({
      success: true,
      student,
      totalDays: records.length,
      records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET dashboard stats ──────────────────────────────────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    const today = getTodayDate();

    // Get last 30 days for monthly chart
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    const startDate = thirtyDaysAgo.toISOString().split('T')[0];

    const [
      totalStudents,
      todayCount,
      totalRecords,
      monthlyData,
    ] = await Promise.all([
      Student.countDocuments({ isActive: true }),
      Attendance.countDocuments({ date: today }),
      Attendance.countDocuments(),
      // Aggregate daily counts for the last 30 days
      Attendance.aggregate([
        { $match: { date: { $gte: startDate } } },
        { $group: { _id: '$date', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Recent attendance (last 10)
    const recentAttendance = await Attendance.find()
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      stats: {
        totalStudents,
        todayAttendance: todayCount,
        totalRecords,
        attendanceRate: totalStudents > 0
          ? ((todayCount / totalStudents) * 100).toFixed(1)
          : '0.0',
      },
      monthlyData: monthlyData.map(d => ({ date: d._id, count: d.count })),
      recentAttendance,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  markAttendance,
  getAttendance,
  getTodayAttendance,
  getStudentReport,
  getDashboardStats,
};
