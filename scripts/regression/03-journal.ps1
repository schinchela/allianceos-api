function Test-JournalVoucher {
  param(
    [hashtable]$Ctx,
    [switch]$SkipReverseCancel
  )

  Write-Host "`n=== Journal Voucher ===" -ForegroundColor Cyan

  $ref = "TEST-JV-$(New-ShortId)"

  $create = Invoke-FinanceApi POST "/finance/journal-vouchers" @{
    organizationId = $Ctx.OrganizationId
    financialYearId = $Ctx.FinancialYearId
    voucherDate = $Ctx.Today
    referenceNumber = $ref
    narration = "Regression journal voucher"
    lines = @(
      @{
        accountId = $Ctx.ExpenseAccountId
        debit = 100
        credit = 0
        narration = "Regression debit"
      },
      @{
        accountId = $Ctx.IncomeAccountId
        debit = 0
        credit = 100
        narration = "Regression credit"
      }
    )
  }
  Assert-ApiSuccess $create "Journal create"

  $id = Get-ResponseId $create
  if (-not $id) { throw "Journal create did not return voucher id." }

  $validate = Invoke-FinanceApi POST "/finance/journal-vouchers/$id/validate" @{
    organizationId = $Ctx.OrganizationId
  }
  Assert-ApiSuccess $validate "Journal validate"

  $post = Invoke-FinanceApi POST "/finance/journal-vouchers/$id/post" @{
    organizationId = $Ctx.OrganizationId
    postingDate = $Ctx.Today
    narration = "Regression journal posting"
  }
  Assert-ApiSuccess $post "Journal post"

  if (-not $SkipReverseCancel) {
    Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/journal-vouchers/$id/reverse" -Body @{
      organizationId = $Ctx.OrganizationId
      reason = "Regression reverse"
    } -Label "Journal reverse" | Out-Null
  }

  return [pscustomobject]@{ Id = $id; ReferenceNumber = $ref }
}
