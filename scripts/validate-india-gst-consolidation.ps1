param(
  [string]$Dataset = ".\datasets\normalized-gst-rules.json",
  [string]$DatabaseBinding = "DB"
)

$ErrorActionPreference = "Stop"
$rows = Get-Content $Dataset -Raw | ConvertFrom-Json
Write-Host "Validated normalized GST records: $($rows.Count)"

$invalid = @($rows | Where-Object {
  -not $_.rule_id -or -not $_.notification -or -not $_.domain -or
  -not $_.classification_type -or -not $_.classification_code -or
  -not $_.rate_kind -or -not $_.effective_from
})
if ($invalid.Count -gt 0) {
  throw "$($invalid.Count) normalized records failed required-field validation."
}

$duplicate = $rows | Group-Object rule_id | Where-Object Count -gt 1
if ($duplicate) {
  throw "Duplicate rule IDs found."
}

$ready = @($rows | Where-Object status -eq "ACTIVATION_READY")
$review = @($rows | Where-Object status -eq "REVIEW_REQUIRED")

Write-Host "Activation-ready: $($ready.Count)"
Write-Host "Manual review required: $($review.Count)"
Write-Host "Apply schema:"
Write-Host "npx wrangler d1 execute $DatabaseBinding --local --file=./migrations/0210_finance_india_gst_notification_consolidation.sql"
Write-Host ""
Write-Host "The dataset is intentionally not auto-activated. Import through the existing guarded statutory importer after legal review."

