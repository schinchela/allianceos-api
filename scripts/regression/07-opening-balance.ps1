function Test-OpeningBalanceSmoke {
  param([hashtable]$Ctx)

  Write-Host "`n=== Opening Balance Smoke ===" -ForegroundColor Cyan

  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/opening-balances?organizationId=$($Ctx.OrganizationId)&financialYearId=$($Ctx.FinancialYearId)" -Label "Opening Balance list/smoke" | Out-Null
}
