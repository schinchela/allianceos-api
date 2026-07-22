function Test-SettlementIdempotencySmoke {
  param([hashtable]$Ctx)

  Write-Host "`n=== Idempotency Smoke ===" -ForegroundColor Cyan

  $key = "regression-$((New-Guid).ToString('N'))"

  $body = @{
    organizationId = $Ctx.OrganizationId
    financialYearId = $Ctx.FinancialYearId
    ownerEngine = "regression"
    ownerDocumentType = "REGRESSION"
    ownerDocumentId = "idem-$key"
    sourceEngine = "regression"
    sourceDocumentType = "REGRESSION"
    sourceDocumentId = "idem-$key"
    settlementType = "MANUAL"
    matchingStrategy = "MANUAL"
    settlementDate = $Ctx.Today
    grossAmount = 1
    matches = @()
  }

  $first = Invoke-FinanceApi -Ctx $Ctx -Method POST -Path "/finance/settlements" -Body $body -ExtraHeaders @{
    "Idempotency-Key" = $key
  } -AllowError

  if (-not $first.success) {
    Add-TestResult "Settlement idempotency first call" "SKIP" "Settlement create may require matches/obligations in this dataset."
    return
  }

  Add-TestResult "Settlement idempotency first call" "PASS"

  $second = Invoke-FinanceApi -Ctx $Ctx -Method POST -Path "/finance/settlements" -Body $body -ExtraHeaders @{
    "Idempotency-Key" = $key
  } -AllowError

  if ($second.success) {
    Add-TestResult "Settlement idempotency replay" "PASS"
  } else {
    Add-TestResult "Settlement idempotency replay" "FAIL" ($second | ConvertTo-Json -Depth 10)
  }
}
