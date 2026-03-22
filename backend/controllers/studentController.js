/**
 * Student Controller
 * Handles all CRUD operations for students
 */

const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const fs = require('fs');
const path = require('path');

// ─── GET all students ─────────────────────────────────────────────────────────
const getStudents = async (req, res) => {
  try {
    const { search, department } = req.query;
    let query = { isActive: true };

    // Optional text search
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { student_id: { $regex: search, $options: 'i' } },
      ];
    }

    if (department) {
      query.department = { $regex: department, $options: 'i' };
    }

    const students = await Student.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: students.length,
      students,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET single student ───────────────────────────────────────────────────────
const getStudentById = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST create student ──────────────────────────────────────────────────────
const createStudent = async (req, res) => {
  try {
    const { name, student_id, department, email } = req.body;

    // Check for duplicate student_id
    const existing = await Student.findOne({ student_id: student_id.toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Student ID already exists' });
    }

    const studentData = {
      name,
      student_id,
      department,
      email,
      image: req.file ? req.file.filename : null,
    };

    const student = await Student.create(studentData);

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      student,
    });
  } catch (err) {
    // If there was an uploaded file and creation failed, delete it
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT update student ───────────────────────────────────────────────────────
const updateStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const { name, department, email } = req.body;

    // If new image uploaded, delete old one
    if (req.file && student.image) {
      const oldPath = path.join(__dirname, '../uploads', student.image);
      if (fs.existsSync(oldPath)) fs.unlink(oldPath, () => {});
    }

    const updated = await Student.findByIdAndUpdate(
      req.params.id,
      {
        name: name || student.name,
        department: department || student.department,
        email: email || student.email,
        ...(req.file && { image: req.file.filename }),
      },
      { new: true, runValidators: true }
    );

    res.json({ success: true, message: 'Student updated', student: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE student ───────────────────────────────────────────────────────────
const deleteStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Delete the student's photo from disk
    if (student.image) {
      const imagePath = path.join(__dirname, '../uploads', student.image);
      if (fs.existsSync(imagePath)) fs.unlink(imagePath, () => {});
    }

    await Student.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Student deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET department list ──────────────────────────────────────────────────────
const getDepartments = async (req, res) => {
  try {
    const departments = await Student.distinct('department', { isActive: true });
    res.json({ success: true, departments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getDepartments,
};
