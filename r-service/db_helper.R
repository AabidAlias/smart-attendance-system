# db_helper.R
# Shared MongoDB connection and data fetching functions
# Sourced by plumber_api.R and all report scripts

library(mongolite)
library(dplyr)
library(lubridate)
library(jsonlite)

# ── Connection config ─────────────────────────────────────────────────────────
MONGO_URI <- Sys.getenv("MONGODB_URI", "mongodb://localhost:27017/smart_attendance")

# ── Get MongoDB collection ────────────────────────────────────────────────────
get_collection <- function(collection_name) {
  mongolite::mongo(
    collection = collection_name,
    url        = MONGO_URI
  )
}

# ── Fetch all attendance records ──────────────────────────────────────────────
get_attendance <- function(start_date = NULL, end_date = NULL, department = NULL) {
  con <- get_collection("attendances")
  on.exit(con$disconnect())

  # Build query filter
  query <- list()
  if (!is.null(start_date) && !is.null(end_date)) {
    query <- list(date = list("$gte" = start_date, "$lte" = end_date))
  } else if (!is.null(start_date)) {
    query <- list(date = list("$gte" = start_date))
  }

  query_json <- if (length(query) > 0) toJSON(query, auto_unbox = TRUE) else "{}"

  df <- con$find(query_json)

  if (nrow(df) == 0) return(data.frame())

  # Clean and type-cast
  df$date      <- as.Date(df$date)
  df$timestamp <- as.POSIXct(df$timestamp, format = "%Y-%m-%dT%H:%M:%S")

  # Filter by department if given
  if (!is.null(department) && department != "") {
    df <- df %>% filter(department == !!department)
  }

  return(df)
}

# ── Fetch all students ────────────────────────────────────────────────────────
get_students <- function() {
  con <- get_collection("students")
  on.exit(con$disconnect())

  df <- con$find('{"isActive": true}',
                 fields = '{"name":1,"student_id":1,"department":1,"createdAt":1,"_id":0}')

  if (nrow(df) == 0) return(data.frame())
  return(df)
}

# ── Attendance summary per student ────────────────────────────────────────────
get_student_summary <- function(start_date = NULL, end_date = NULL) {
  att <- get_attendance(start_date, end_date)
  if (nrow(att) == 0) return(data.frame())

  att %>%
    group_by(student_id, name, department) %>%
    summarise(
      total_present  = n(),
      first_date     = min(date),
      last_date      = max(date),
      .groups        = "drop"
    ) %>%
    arrange(desc(total_present))
}

# ── Daily attendance counts ───────────────────────────────────────────────────
get_daily_counts <- function(start_date = NULL, end_date = NULL) {
  att <- get_attendance(start_date, end_date)
  if (nrow(att) == 0) return(data.frame())

  att %>%
    group_by(date) %>%
    summarise(count = n(), .groups = "drop") %>%
    arrange(date)
}

# ── Department stats ──────────────────────────────────────────────────────────
get_department_stats <- function(start_date = NULL, end_date = NULL) {
  att <- get_attendance(start_date, end_date)
  if (nrow(att) == 0) return(data.frame())

  att %>%
    group_by(department) %>%
    summarise(
      total       = n(),
      unique_days = n_distinct(date),
      .groups     = "drop"
    ) %>%
    arrange(desc(total))
}

# ── At-risk students (< threshold attendance %) ───────────────────────────────
get_at_risk_students <- function(threshold_pct = 75, days = 30) {
  start <- as.character(Sys.Date() - days)
  att   <- get_attendance(start_date = start)
  if (nrow(att) == 0) return(data.frame())

  total_days <- as.numeric(Sys.Date() - as.Date(start))

  att %>%
    group_by(student_id, name, department) %>%
    summarise(days_present = n(), .groups = "drop") %>%
    mutate(
      attendance_pct = round((days_present / total_days) * 100, 1),
      risk_level     = case_when(
        attendance_pct >= threshold_pct ~ "Safe",
        attendance_pct >= 60            ~ "Warning",
        TRUE                            ~ "Critical"
      )
    ) %>%
    filter(attendance_pct < threshold_pct) %>%
    arrange(attendance_pct)
}
