function Test-ContraVoucher {
  param(
    [hashtable]$Ctx,
    [switch]$SkipReverseCancel
  )

  Write-Host "`n=== Contra Voucher ===" -ForegroundColor Cyan

  $ref = "TEST-CONTRA-$(New-ShortId)"

  $create = Invoke-FinanceApi POST "/finance/contra-vouchers" @{
    organizationId = $Ctx.OrganizationId
    financialYearId = $Ctx.FinancialYearId
    voucherDate = $Ctx.Today
    transferMode = "BANK_TO_CASH"
    fromAccountId = $Ctx.BankAccountId
    toAccountId = $Ctx.CashAccountId
    amount = 100
    referenceNumber = $ref
    narration = "Regression contra voucher"
  }
  Assert-ApiSuccess $create "Contra create"

  $id = Get-ResponseId $create
  if (-not $id) { throw "Contra create did not return voucher id." }

  $validate = Invoke-FinanceApi POST "/finance/contra-vouchers/$id/validate" @{
    organizationId = $Ctx.OrganizationId
  }
  Assert-ApiSuccess $validate "Contra validate"

  $post = Invoke-FinanceApi POST "/finance/contra-vouchers/$id/post" @{
    organizationId = $Ctx.OrganizationId
    postingDate = $Ctx.Today
    narration = "Regression contra posting"
  }
  Assert-ApiSuccess $post "Contra post"

  if (-not $SkipReverseCancel) {
    Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/contra-vouchers/$id/reverse" -Body @{
      organizationId = $Ctx.OrganizationId
      reason = "Regression reverse"
    } -Label "Contra reverse" | Out-Null
  }

  return [pscustomobject]@{ Id = $id; ReferenceNumber = $ref }
}
