function Test-SettlementReportsSmoke {
  param([hashtable]$Ctx)

  Write-Host "`n=== Settlement Reports Smoke ===" -ForegroundColor Cyan

  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/settlements/reports/outstanding-register" -Label "Settlement outstanding register" | Out-Null
  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/settlements/reports/settlement-register" -Label "Settlement register" | Out-Null
  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/settlements/reports/allocation-history" -Label "Settlement allocation history" | Out-Null
  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/settlements/reports/aging" -Label "Settlement ageing" | Out-Null
}
