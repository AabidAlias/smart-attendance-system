/**
 * routes/rAnalytics.js
 * All R analytics endpoints — proxied through Node to the R plumber service
 */

const express      = require('express')
const router       = express.Router()
const asyncHandler = require('express-async-handler')
const { protect }  = require('../middleware/auth')
const {
  getDailyTrend,
  getDeptStats,
  getStudentSummary,
  getAtRisk,
  getForecast,
  getHeatmapData,
  generateReport,
  generatePlots,
  checkHealth
} = require('../controllers/rAnalyticsController')

// All R routes are admin-protected
router.get('/health',           asyncHandler(checkHealth))
router.get('/daily-trend',      protect, asyncHandler(getDailyTrend))
router.get('/department-stats', protect, asyncHandler(getDeptStats))
router.get('/student-summary',  protect, asyncHandler(getStudentSummary))
router.get('/at-risk',          protect, asyncHandler(getAtRisk))
router.get('/forecast',         protect, asyncHandler(getForecast))
router.get('/heatmap-data',     protect, asyncHandler(getHeatmapData))
router.post('/generate-report', protect, asyncHandler(generateReport))
router.post('/generate-plots',  protect, asyncHandler(generatePlots))

module.exports = router
