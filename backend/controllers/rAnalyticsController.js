/**
 * rAnalyticsController.js
 * Node.js controller that proxies requests to the R plumber API (port 5002)
 * and also can trigger R scripts directly via child_process
 */

const { exec } = require('child_process')
const path     = require('path')
const fs       = require('fs')

const R_API_URL  = process.env.R_SERVICE_URL || 'http://localhost:5002'
const R_DIR      = path.join(__dirname, '../../r-service')
const OUTPUT_DIR = path.join(R_DIR, 'output')

// Ensure output dir exists
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true })

// ── Helper: proxy GET to R API ────────────────────────────────────────────────
const proxyR = async (endpoint, res) => {
  try {
    const response = await fetch(`${R_API_URL}${endpoint}`, {
      signal: AbortSignal.timeout(15000)
    })
    const data = await response.json()
    res.json(data)
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.name === 'AbortError') {
      res.status(503).json({
        error: 'R Analytics service is not running.',
        hint:  'Start it with: cd r-service && Rscript plumber_api.R'
      })
    } else {
      res.status(500).json({ error: err.message })
    }
  }
}

// GET /api/r/daily-trend?days=30
const getDailyTrend = (req, res) =>
  proxyR(`/api/r/daily-trend?days=${req.query.days || 30}`, res)

// GET /api/r/department-stats?days=30
const getDeptStats = (req, res) =>
  proxyR(`/api/r/department-stats?days=${req.query.days || 30}`, res)

// GET /api/r/student-summary?days=30
const getStudentSummary = (req, res) =>
  proxyR(`/api/r/student-summary?days=${req.query.days || 30}`, res)

// GET /api/r/at-risk?threshold=75&days=30
const getAtRisk = (req, res) =>
  proxyR(`/api/r/at-risk?threshold=${req.query.threshold || 75}&days=${req.query.days || 30}`, res)

// GET /api/r/forecast?days=7
const getForecast = (req, res) =>
  proxyR(`/api/r/forecast?days=${req.query.days || 7}`, res)

// GET /api/r/heatmap-data?days=30
const getHeatmapData = (req, res) =>
  proxyR(`/api/r/heatmap-data?days=${req.query.days || 30}`, res)

// POST /api/r/generate-report
// Triggers R Markdown PDF generation
const generateReport = async (req, res) => {
  const { start_date, end_date, title } = req.body

  try {
    // Try via R API first (if plumber is running)
    const response = await fetch(`${R_API_URL}/api/r/generate-report`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ start_date, end_date, title }),
      signal:  AbortSignal.timeout(60000) // PDF gen can take time
    })
    const data = await response.json()

    if (data.success) {
      // Serve the generated PDF
      const filePath = path.join(R_DIR, data.file)
      if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'application/pdf')
        res.setHeader('Content-Disposition', `attachment; filename="${data.filename}"`)
        return fs.createReadStream(filePath).pipe(res)
      }
    }
    return res.status(500).json({ error: data.error || 'PDF generation failed' })

  } catch {
    // Fallback: trigger Rscript directly
    const outputFile = path.join(OUTPUT_DIR, `report_${Date.now()}.pdf`)
    const rCmd = `Rscript -e "rmarkdown::render('${path.join(R_DIR, 'reports/attendance_report.Rmd')}', output_file='${outputFile}', params=list(start_date='${start_date || ''}', end_date='${end_date || ''}', title='${title || 'Attendance Report'}'))"`

    exec(rCmd, { cwd: R_DIR }, (err) => {
      if (err) {
        return res.status(503).json({
          error: 'R service unavailable and direct Rscript call failed.',
          hint:  'Ensure R is installed: https://cran.r-project.org'
        })
      }
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', `attachment; filename="attendance_report.pdf"`)
      fs.createReadStream(outputFile).pipe(res)
    })
  }
}

// POST /api/r/generate-plots
// Runs generate_plots.R to regenerate all chart PNGs
const generatePlots = (req, res) => {
  exec('Rscript generate_plots.R', { cwd: R_DIR, timeout: 120000 }, (err, stdout, stderr) => {
    if (err) {
      return res.status(500).json({ error: stderr || err.message })
    }
    res.json({ success: true, message: 'Plots regenerated', log: stdout })
  })
}

// GET /api/r/health
const checkHealth = (req, res) =>
  proxyR('/health', res)

module.exports = {
  getDailyTrend,
  getDeptStats,
  getStudentSummary,
  getAtRisk,
  getForecast,
  getHeatmapData,
  generateReport,
  generatePlots,
  checkHealth
}
