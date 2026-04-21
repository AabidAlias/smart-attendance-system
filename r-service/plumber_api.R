# plumber_api.R
# R REST API using plumber — runs on port 5002
# Called by Node.js backend for analytics endpoints
#
# Start with: Rscript plumber_api.R

library(plumber)
library(jsonlite)

# Load shared DB helper
source("db_helper.R")

# ── Create the plumber router ─────────────────────────────────────────────────
pr <- plumber$new()

# Allow CORS (so Node.js and React can call this)
pr$filter("cors", function(req, res) {
  res$setHeader("Access-Control-Allow-Origin",  "*")
  res$setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
  res$setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization")
  plumber::forward()
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /health
# Health check
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/health", function() {
  list(status = "ok", service = "R Analytics", timestamp = Sys.time())
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /api/r/daily-trend?days=30
# Returns daily attendance counts for trend chart
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/api/r/daily-trend", function(days = "30") {
  days  <- as.integer(days)
  start <- as.character(Sys.Date() - days)
  df    <- get_daily_counts(start_date = start)

  if (nrow(df) == 0) return(list(data = list(), message = "No data"))

  list(
    data = lapply(seq_len(nrow(df)), function(i) {
      list(date = as.character(df$date[i]), count = df$count[i])
    }),
    total = sum(df$count),
    days  = days
  )
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /api/r/department-stats?days=30
# Returns attendance breakdown per department
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/api/r/department-stats", function(days = "30") {
  start <- as.character(Sys.Date() - as.integer(days))
  df    <- get_department_stats(start_date = start)

  if (nrow(df) == 0) return(list(data = list()))

  list(
    data = lapply(seq_len(nrow(df)), function(i) {
      list(
        department  = df$department[i],
        total       = df$total[i],
        unique_days = df$unique_days[i]
      )
    })
  )
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /api/r/student-summary?days=30
# Per-student attendance totals
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/api/r/student-summary", function(days = "30") {
  start <- as.character(Sys.Date() - as.integer(days))
  df    <- get_student_summary(start_date = start)

  if (nrow(df) == 0) return(list(data = list()))

  list(
    data = lapply(seq_len(nrow(df)), function(i) {
      list(
        student_id    = df$student_id[i],
        name          = df$name[i],
        department    = df$department[i],
        total_present = df$total_present[i]
      )
    })
  )
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /api/r/at-risk?threshold=75&days=30
# Students with attendance below threshold %
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/api/r/at-risk", function(threshold = "75", days = "30") {
  df <- get_at_risk_students(
    threshold_pct = as.numeric(threshold),
    days          = as.integer(days)
  )

  if (nrow(df) == 0) return(list(data = list(), count = 0))

  list(
    count = nrow(df),
    data  = lapply(seq_len(nrow(df)), function(i) {
      list(
        student_id     = df$student_id[i],
        name           = df$name[i],
        department     = df$department[i],
        days_present   = df$days_present[i],
        attendance_pct = df$attendance_pct[i],
        risk_level     = df$risk_level[i]
      )
    })
  )
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /api/r/forecast?days=7
# Forecast next N days attendance using time series
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/api/r/forecast", function(days = "7") {
  library(forecast)

  df <- get_daily_counts(start_date = as.character(Sys.Date() - 90))

  if (nrow(df) < 14) {
    return(list(error = "Need at least 14 days of data for forecasting"))
  }

  # Fill missing dates with 0
  all_dates <- seq(min(df$date), max(df$date), by = "day")
  full_df   <- data.frame(date = all_dates) %>%
    left_join(df, by = "date") %>%
    mutate(count = ifelse(is.na(count), 0, count))

  ts_data  <- ts(full_df$count, frequency = 7) # weekly seasonality
  fit      <- auto.arima(ts_data)
  fcast    <- forecast(fit, h = as.integer(days))

  future_dates <- seq(max(df$date) + 1, by = "day", length.out = as.integer(days))

  list(
    forecast = lapply(seq_along(future_dates), function(i) {
      list(
        date     = as.character(future_dates[i]),
        predicted = round(max(0, as.numeric(fcast$mean[i])), 1),
        lower    = round(max(0, as.numeric(fcast$lower[i, 2])), 1),
        upper    = round(as.numeric(fcast$upper[i, 2]), 1)
      )
    }),
    model = as.character(fcast$method)
  )
})

# ─────────────────────────────────────────────────────────────────────────────
# POST /api/r/generate-report
# Generates a PDF report and returns the file path
# Body: { "start_date": "2024-01-01", "end_date": "2024-12-31", "title": "..." }
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("POST", "/api/r/generate-report", function(req) {
  body <- tryCatch(jsonlite::fromJSON(req$postBody), error = function(e) list())

  start_date <- body$start_date %||% as.character(Sys.Date() - 30)
  end_date   <- body$end_date   %||% as.character(Sys.Date())
  title      <- body$title      %||% "Attendance Report"

  # Output file
  timestamp   <- format(Sys.time(), "%Y%m%d_%H%M%S")
  output_file <- file.path("output", paste0("report_", timestamp, ".pdf"))

  tryCatch({
    rmarkdown::render(
      input       = "reports/attendance_report.Rmd",
      output_file = output_file,
      params      = list(
        start_date = start_date,
        end_date   = end_date,
        title      = title
      ),
      envir = new.env()
    )
    list(success = TRUE, file = output_file, filename = basename(output_file))
  }, error = function(e) {
    list(success = FALSE, error = as.character(e$message))
  })
})

# ─────────────────────────────────────────────────────────────────────────────
# GET /api/r/heatmap-data?days=30
# Returns matrix data for attendance heatmap (student x date)
# ─────────────────────────────────────────────────────────────────────────────
pr$handle("GET", "/api/r/heatmap-data", function(days = "30") {
  start <- as.character(Sys.Date() - as.integer(days))
  att   <- get_attendance(start_date = start)

  if (nrow(att) == 0) return(list(data = list(), students = list(), dates = list()))

  # Top 20 students by total attendance
  top_students <- att %>%
    group_by(student_id, name) %>%
    summarise(total = n(), .groups = "drop") %>%
    arrange(desc(total)) %>%
    head(20)

  att_filtered <- att %>% filter(student_id %in% top_students$student_id)
  dates        <- sort(unique(att_filtered$date))

  # Build matrix: 1 = present, 0 = absent
  matrix_data <- lapply(top_students$student_id, function(sid) {
    student_dates <- att_filtered %>%
      filter(student_id == sid) %>%
      pull(date)
    as.integer(dates %in% student_dates)
  })

  list(
    students = top_students$name,
    dates    = as.character(dates),
    matrix   = matrix_data
  )
})

# ── NULL coalescing operator ──────────────────────────────────────────────────
`%||%` <- function(a, b) if (!is.null(a) && length(a) > 0 && a != "") a else b

# ── Start the server ──────────────────────────────────────────────────────────
cat("Starting R Analytics API on port 5002...\n")
pr$run(host = "0.0.0.0", port = 5002)
