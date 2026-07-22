$ErrorActionPreference = "Stop"

$paths = @(
  ".\src\modules\finance\india-gst-rate-engine\tests\indiaGstActivationCompletenessAudit.service.test.ts",
  ".\src\modules\finance\india-gst-rate-engine\tests\indiaGstCurrentLawBridge.rules.test.ts",
  ".\src\modules\finance\india-gst-rate-engine\tests\indiaGstResolvedCandidateOrdering.rules.test.ts",
  ".\src\modules\finance\india-gst-rate-engine\business-rules\indiaGstCurrentLawBridge.rules.ts"
)

foreach ($path in $paths) {
  if (Test-Path $path) {
    Remove-Item $path -Force
    Write-Host "Removed $path"
  }
}

Write-Host "Package 0199A cleanup completed."
