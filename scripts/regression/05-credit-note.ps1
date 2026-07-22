function Test-CreditNote {
  param(
    [hashtable]$Ctx,
    [switch]$SkipReverseCancel
  )

  Write-Host "`n=== Credit Note ===" -ForegroundColor Cyan

  $ref = "TEST-CN-$(New-ShortId)"

  $create = Invoke-FinanceApi POST "/finance/credit-notes" @{
    organizationId = $Ctx.OrganizationId
    financialYearId = $Ctx.FinancialYearId
    creditNoteDate = $Ctx.Today
    creditNoteType = "CUSTOMER"
    creditAccountId = $Ctx.IncomeAccountId
    partyId = if ($Ctx.PayerPartyId) { $Ctx.PayerPartyId } else { $null }
    referenceNumber = $ref
    narration = "Regression credit note"
    lines = @(
      @{
        debitAccountId = $Ctx.ExpenseAccountId
        amount = 100
        grossAmount = 100
        narration = "Regression credit note line"
        partyId = if ($Ctx.PayerPartyId) { $Ctx.PayerPartyId } else { $null }
      }
    )
  }
  Assert-ApiSuccess $create "Credit Note create"

  $id = Get-ResponseId $create
  if (-not $id) { throw "Credit Note create did not return note id." }

  Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/credit-notes/$id/validate" -Body @{
    organizationId = $Ctx.OrganizationId
  } -Label "Credit Note validate" | Out-Null

  $post = Invoke-FinanceApi POST "/finance/credit-notes/$id/post" @{
    organizationId = $Ctx.OrganizationId
    postingDate = $Ctx.Today
    narration = "Regression credit note posting"
    settlements = @()
  }
  Assert-ApiSuccess $post "Credit Note post"

  if (-not $SkipReverseCancel) {
    Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/credit-notes/$id/reverse" -Body @{
      organizationId = $Ctx.OrganizationId
      reason = "Regression reverse"
    } -Label "Credit Note reverse" | Out-Null
  }

  return [pscustomobject]@{ Id = $id; ReferenceNumber = $ref }
}
