# install_packages.R
# Run this ONCE to install all required R packages
# Usage: Rscript install_packages.R

cat("Installing R packages for Smart Attendance System...\n")

packages <- c(
  "plumber",      # REST API framework for R
  "mongolite",    # MongoDB driver for R
  "ggplot2",      # Data visualization
  "dplyr",        # Data manipulation
  "tidyr",        # Data tidying
  "lubridate",    # Date/time handling
  "rmarkdown",    # PDF/HTML report generation
  "knitr",        # Report knitting
  "scales",       # Chart scale formatting
  "gridExtra",    # Arrange multiple plots
  "RColorBrewer", # Color palettes
  "jsonlite",     # JSON parsing
  "httr",         # HTTP requests
  "ggthemes",     # Extra ggplot2 themes
  "viridis",      # Color scales
  "kableExtra",   # Beautiful tables in reports
  "forecast",     # Time series forecasting
  "reshape2"      # Data reshaping for heatmaps
)

# Install missing packages only
new_pkgs <- packages[!(packages %in% installed.packages()[,"Package"])]

if (length(new_pkgs) > 0) {
  cat("Installing:", paste(new_pkgs, collapse=", "), "\n")
  install.packages(new_pkgs, repos = "https://cran.rstudio.com/", dependencies = TRUE)
} else {
  cat("All packages already installed!\n")
}

cat("Done! You can now run: Rscript plumber_api.R\n")
