function Test-LedgerReportingSmoke {
  param([hashtable]$Ctx)

  Write-Host "`n=== Ledger and Reporting Smoke ===" -ForegroundColor Cyan

  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/ledger/trial-balance?organizationId=$($Ctx.OrganizationId)&financialYearId=$($Ctx.FinancialYearId)" -Label "Ledger trial balance" | Out-Null
  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/ledger/summary?organizationId=$($Ctx.OrganizationId)&financialYearId=$($Ctx.FinancialYearId)" -Label "Ledger summary" | Out-Null
  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/reporting/reports/trial-balance?organizationId=$($Ctx.OrganizationId)&financialYearId=$($Ctx.FinancialYearId)" -Label "Reporting trial balance" | Out-Null
  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/reporting/reports/day-book?organizationId=$($Ctx.OrganizationId)&financialYearId=$($Ctx.FinancialYearId)" -Label "Reporting day book" | Out-Null
}
