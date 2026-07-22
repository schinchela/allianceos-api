function Test-ReceiptVoucher {
  param(
    [hashtable]$Ctx,
    [switch]$SkipReverseCancel
  )

  Write-Host "`n=== Receipt Voucher ===" -ForegroundColor Cyan

  $ref = "TEST-REC-$(New-ShortId)"

  $create = Invoke-FinanceApi POST "/finance/receipt-vouchers" @{
  organizationId = $Ctx.OrganizationId
  financialYearId = $Ctx.FinancialYearId
  voucherDate = $Ctx.Today
  receiptMode = "CASH"
receiptAccountId = $Ctx.CashAccountId
  payerPartyId = if ($Ctx.PayerPartyId) { $Ctx.PayerPartyId } else { $null }
  referenceNumber = $ref
  bankReferenceNumber = "BANK-REC-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  instrumentNumber = "REC-$([guid]::NewGuid().ToString('N').Substring(0,6))"
  instrumentDate = $Ctx.Today
  narration = "Regression receipt voucher"
  lines = @(
    @{
      incomeAccountId = $Ctx.IncomeAccountId
      amount = 100
      narration = "Regression income"
      partyId = if ($Ctx.PayerPartyId) { $Ctx.PayerPartyId } else { $null }
    }
  )
}
  Assert-ApiSuccess $create "Receipt create"

  $id = Get-ResponseId $create
  if (-not $id) { throw "Receipt create did not return voucher id." }

  Invoke-OptionalApi -Ctx $Ctx -Method GET -Path "/finance/receipt-vouchers/$id/validation?organizationId=$($Ctx.OrganizationId)" -Label "Receipt validation calculation" | Out-Null

  $validate = Invoke-FinanceApi POST "/finance/receipt-vouchers/$id/validate" @{
    organizationId = $Ctx.OrganizationId
  }
  Assert-ApiSuccess $validate "Receipt validate"

  $post = Invoke-FinanceApi POST "/finance/receipt-vouchers/$id/post" @{
    organizationId = $Ctx.OrganizationId
    postingDate = $Ctx.Today
    narration = "Regression receipt posting"
    settlements = @()
  }
  Assert-ApiSuccess $post "Receipt post"

  $get = Invoke-FinanceApi GET "/finance/receipt-vouchers/$id?organizationId=$($Ctx.OrganizationId)"
  Assert-ApiSuccess $get "Receipt get posted"

  if (-not $SkipReverseCancel) {
    Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/receipt-vouchers/$id/reverse" -Body @{
      organizationId = $Ctx.OrganizationId
      reason = "Regression reverse"
    } -Label "Receipt reverse" | Out-Null
  }

  return [pscustomobject]@{ Id = $id; ReferenceNumber = $ref }
}
