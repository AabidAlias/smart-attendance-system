# generate_plots.R
# Standalone script — generates all chart PNG files to /plots folder
# Called by Node.js: Rscript generate_plots.R
# Or scheduled via cron for nightly chart generation

library(ggplot2)
library(dplyr)
library(scales)
library(lubridate)
library(gridExtra)
library(RColorBrewer)

source("db_helper.R")

ACCENT  <- "#6366f1"
GREEN   <- "#10b981"
AMBER   <- "#f59e0b"
RED     <- "#f43f5e"
PALETTE <- c("#6366f1","#10b981","#f59e0b","#f43f5e","#8b5cf6","#06b6d4","#ec4899")
PLOTS_DIR <- "plots"

theme_attend <- function() {
  theme_minimal(base_size = 12) +
  theme(
    plot.title      = element_text(face = "bold", color = "#1e293b", size = 14, margin = margin(b=8)),
    plot.subtitle   = element_text(color = "#64748b", size = 10, margin = margin(b=12)),
    axis.title      = element_text(color = "#475569", size = 10),
    axis.text       = element_text(color = "#64748b", size = 9),
    panel.grid.minor = element_blank(),
    panel.grid.major = element_line(color = "#f1f5f9", linewidth = 0.5),
    plot.margin     = margin(16, 16, 16, 16),
    plot.background = element_rect(fill = "white", color = NA)
  )
}

save_plot <- function(plot, filename, width = 10, height = 5) {
  path <- file.path(PLOTS_DIR, filename)
  ggsave(path, plot = plot, width = width, height = height, dpi = 150, bg = "white")
  cat("Saved:", path, "\n")
}

# ── 1. Daily Attendance Trend (last 30 days) ──────────────────────────────────
cat("Generating daily trend plot...\n")
daily <- get_daily_counts(start_date = as.character(Sys.Date() - 30))

if (nrow(daily) > 0) {
  p1 <- ggplot(daily, aes(x = date, y = count)) +
    geom_area(fill = ACCENT, alpha = 0.12) +
    geom_line(color = ACCENT, linewidth = 1.4) +
    geom_point(color = ACCENT, size = 3, fill = "white", shape = 21, stroke = 2) +
    geom_smooth(method = "loess", se = TRUE, color = GREEN,
                fill = GREEN, alpha = 0.08, linewidth = 1, linetype = "dashed") +
    scale_x_date(date_labels = "%b %d", date_breaks = "5 days") +
    scale_y_continuous(expand = expansion(mult = c(0, 0.1)), labels = comma) +
    labs(
      title    = "Daily Attendance — Last 30 Days",
      subtitle = "Shaded green band = confidence interval of trend",
      x        = NULL, y = "Students Present"
    ) +
    theme_attend()
  save_plot(p1, "daily_trend.png")
}

# ── 2. Department Bar Chart ───────────────────────────────────────────────────
cat("Generating department chart...\n")
dept_df <- get_department_stats(start_date = as.character(Sys.Date() - 30))

if (nrow(dept_df) > 0) {
  p2 <- ggplot(dept_df, aes(x = reorder(department, total), y = total, fill = department)) +
    geom_col(width = 0.7, show.legend = FALSE) +
    geom_text(aes(label = total), hjust = -0.2, size = 3.5, color = "#475569", fontface = "bold") +
    scale_fill_manual(values = PALETTE) +
    scale_y_continuous(expand = expansion(mult = c(0, 0.15))) +
    coord_flip() +
    labs(
      title    = "Attendance by Department",
      subtitle = "Last 30 days",
      x        = NULL, y = "Total Records"
    ) +
    theme_attend()
  save_plot(p2, "department_chart.png", height = 4)
}

# ── 3. Weekly Pattern ─────────────────────────────────────────────────────────
cat("Generating weekly pattern chart...\n")
att <- get_attendance(start_date = as.character(Sys.Date() - 60))

if (nrow(att) > 0) {
  weekly <- att %>%
    mutate(weekday = weekdays(date)) %>%
    group_by(weekday, date) %>%
    summarise(count = n(), .groups = "drop") %>%
    group_by(weekday) %>%
    summarise(avg = round(mean(count), 1), .groups = "drop") %>%
    mutate(weekday = factor(weekday,
      levels = c("Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"))) %>%
    filter(!is.na(weekday))

  p3 <- ggplot(weekly, aes(x = weekday, y = avg, fill = avg)) +
    geom_col(width = 0.65, show.legend = FALSE) +
    geom_text(aes(label = avg), vjust = -0.4, size = 3.5, fontface = "bold", color = "#475569") +
    scale_fill_gradient(low = "#c7d2fe", high = ACCENT) +
    scale_y_continuous(expand = expansion(mult = c(0, 0.15))) +
    labs(
      title    = "Attendance Pattern by Day of Week",
      subtitle = "Average students present per day",
      x        = NULL, y = "Avg Students"
    ) +
    theme_attend()
  save_plot(p3, "weekly_pattern.png", height = 4)
}

# ── 4. Top 10 Students Bar Chart ─────────────────────────────────────────────
cat("Generating top students chart...\n")
student_sum <- get_student_summary(start_date = as.character(Sys.Date() - 30))

if (nrow(student_sum) > 0) {
  top10 <- student_sum %>% head(10)

  p4 <- ggplot(top10, aes(x = reorder(name, total_present), y = total_present, fill = department)) +
    geom_col(width = 0.7) +
    geom_text(aes(label = paste0(total_present, "d")), hjust = -0.2, size = 3.5, fontface = "bold") +
    scale_fill_manual(values = PALETTE, name = "Dept") +
    scale_y_continuous(expand = expansion(mult = c(0, 0.18))) +
    coord_flip() +
    labs(
      title    = "Top 10 Students by Attendance",
      subtitle = "Last 30 days",
      x        = NULL, y = "Days Present"
    ) +
    theme_attend() +
    theme(legend.position = "right", legend.text = element_text(size = 8))
  save_plot(p4, "top_students.png", height = 4.5)
}

# ── 5. Attendance Heatmap ─────────────────────────────────────────────────────
cat("Generating heatmap...\n")

if (nrow(att) > 0 && nrow(student_sum) > 0) {
  top15_ids <- student_sum %>% head(15) %>% pull(student_id)
  att_top   <- att %>% filter(student_id %in% top15_ids)

  heatmap_data <- att_top %>%
    mutate(week = as.Date(floor_date(date, "week"))) %>%
    group_by(name, week) %>%
    summarise(days = n(), .groups = "drop")

  p5 <- ggplot(heatmap_data, aes(x = week, y = reorder(name, days), fill = days)) +
    geom_tile(color = "white", linewidth = 0.6) +
    scale_fill_gradientn(
      colors = c("#f8fafc", "#c7d2fe", "#6366f1"),
      name   = "Days\nPresent",
      breaks = 1:5
    ) +
    scale_x_date(date_labels = "%b %d", date_breaks = "2 weeks") +
    labs(
      title    = "Attendance Heatmap — Top 15 Students",
      subtitle = "Each cell = days present in that week",
      x        = "Week Starting", y = NULL
    ) +
    theme_attend() +
    theme(axis.text.y = element_text(size = 9))
  save_plot(p5, "heatmap.png", width = 12, height = 6)
}

# ── 6. At-Risk Students Chart ─────────────────────────────────────────────────
cat("Generating at-risk chart...\n")
at_risk <- get_at_risk_students(threshold_pct = 75, days = 30)

if (nrow(at_risk) > 0) {
  p6 <- ggplot(at_risk, aes(x = reorder(name, attendance_pct), y = attendance_pct, fill = risk_level)) +
    geom_col(width = 0.7) +
    geom_hline(yintercept = 75, color = GREEN, linetype = "dashed", linewidth = 1) +
    geom_text(aes(label = paste0(attendance_pct, "%")), hjust = -0.2, size = 3.5, fontface = "bold") +
    scale_fill_manual(values = c("Critical" = RED, "Warning" = AMBER), name = "Risk") +
    scale_y_continuous(expand = expansion(mult = c(0, 0.2)), limits = c(0, 100)) +
    coord_flip() +
    labs(
      title    = "At-Risk Students (Below 75% Attendance)",
      subtitle = "Green dashed line = 75% threshold",
      x        = NULL, y = "Attendance %"
    ) +
    theme_attend()
  save_plot(p6, "at_risk.png", height = max(3.5, nrow(at_risk) * 0.4))
}

cat("\nAll plots generated in /plots folder.\n")
