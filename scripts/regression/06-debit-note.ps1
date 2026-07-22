function Test-DebitNote {
  param(
    [hashtable]$Ctx,
    [switch]$SkipReverseCancel
  )

  Write-Host "`n=== Debit Note ===" -ForegroundColor Cyan

  $ref = "TEST-DN-$(New-ShortId)"

  $create = Invoke-FinanceApi POST "/finance/debit-notes" @{
    organizationId = $Ctx.OrganizationId
    financialYearId = $Ctx.FinancialYearId
    debitNoteDate = $Ctx.Today
    debitAccountId = $Ctx.ExpenseAccountId
    partyId = if ($Ctx.PayeePartyId) { $Ctx.PayeePartyId } else { $null }
    referenceNumber = $ref
    narration = "Regression debit note"
    lines = @(
      @{
        creditAccountId = $Ctx.IncomeAccountId
        amount = 100
        grossAmount = 100
        narration = "Regression debit note line"
        partyId = if ($Ctx.PayeePartyId) { $Ctx.PayeePartyId } else { $null }
      }
    )
  }
  Assert-ApiSuccess $create "Debit Note create"

  $id = Get-ResponseId $create
  if (-not $id) { throw "Debit Note create did not return note id." }

  Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/debit-notes/$id/validate" -Body @{
    organizationId = $Ctx.OrganizationId
  } -Label "Debit Note validate" | Out-Null

  $post = Invoke-FinanceApi POST "/finance/debit-notes/$id/post" @{
    organizationId = $Ctx.OrganizationId
    postingDate = $Ctx.Today
    narration = "Regression debit note posting"
    settlements = @()
  }
  Assert-ApiSuccess $post "Debit Note post"

  if (-not $SkipReverseCancel) {
    Invoke-OptionalApi -Ctx $Ctx -Method POST -Path "/finance/debit-notes/$id/reverse" -Body @{
      organizationId = $Ctx.OrganizationId
      reason = "Regression reverse"
    } -Label "Debit Note reverse" | Out-Null
  }

  return [pscustomobject]@{ Id = $id; ReferenceNumber = $ref }
}
