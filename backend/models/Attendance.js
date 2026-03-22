/**
 * Attendance Model
 * Records each attendance event for a student
 */

const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    student_id: {
      type: String,
      required: [true, 'Student ID is required'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
    },
    department: {
      type: String,
      default: '',
    },
    date: {
      type: String, // Format: YYYY-MM-DD — easy for daily queries
      required: true,
    },
    time: {
      type: String, // Format: HH:MM:SS
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'late', 'absent'],
      default: 'present',
    },
    method: {
      type: String,
      enum: ['face_recognition', 'manual'],
      default: 'face_recognition',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: one attendance record per student per day
attendanceSchema.index({ student_id: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 }); // Fast date-based queries

module.exports = mongoose.model('Attendance', attendanceSchema);
