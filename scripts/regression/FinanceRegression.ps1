param(
  [string]$BaseUrl = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
  [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",

  [string]$BankAccountId = "REPLACE_BANK_ACCOUNT_ID",
  [string]$CashAccountId = "REPLACE_CASH_ACCOUNT_ID",
  [string]$ExpenseAccountId = "REPLACE_EXPENSE_ACCOUNT_ID",
  [string]$IncomeAccountId = "REPLACE_INCOME_ACCOUNT_ID",

  [string]$PayeePartyId = "",
  [string]$PayerPartyId = "",
  [string]$AuthToken = "",

  [switch]$SkipReverseCancel
)

$ErrorActionPreference = "Stop"

. "$PSScriptRoot\common.ps1"
. "$PSScriptRoot\01-payment.ps1"
. "$PSScriptRoot\02-receipt.ps1"
. "$PSScriptRoot\03-journal.ps1"
. "$PSScriptRoot\04-contra.ps1"
. "$PSScriptRoot\05-credit-note.ps1"
. "$PSScriptRoot\06-debit-note.ps1"
. "$PSScriptRoot\07-opening-balance.ps1"
. "$PSScriptRoot\08-settlement.ps1"
. "$PSScriptRoot\09-ledger-reporting.ps1"
. "$PSScriptRoot\10-idempotency.ps1"

Require-Configured $BankAccountId "BankAccountId"
Require-Configured $CashAccountId "CashAccountId"
Require-Configured $ExpenseAccountId "ExpenseAccountId"
Require-Configured $IncomeAccountId "IncomeAccountId"

$ctx = New-TestContext `
  -BaseUrl $BaseUrl `
  -TenantId $TenantId `
  -OrganizationId $OrganizationId `
  -FinancialYearId $FinancialYearId `
  -BankAccountId $BankAccountId `
  -CashAccountId $CashAccountId `
  -ExpenseAccountId $ExpenseAccountId `
  -IncomeAccountId $IncomeAccountId `
  -PayeePartyId $PayeePartyId `
  -PayerPartyId $PayerPartyId `
  -AuthToken $AuthToken

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "AllianceOS Finance Regression" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

$payment = Test-PaymentVoucher -Ctx $ctx -SkipReverseCancel:$SkipReverseCancel
$receipt = Test-ReceiptVoucher -Ctx $ctx -SkipReverseCancel:$SkipReverseCancel
$journal = Test-JournalVoucher -Ctx $ctx -SkipReverseCancel:$SkipReverseCancel
$contra = Test-ContraVoucher -Ctx $ctx -SkipReverseCancel:$SkipReverseCancel
$creditNote = Test-CreditNote -Ctx $ctx -SkipReverseCancel:$SkipReverseCancel
$debitNote = Test-DebitNote -Ctx $ctx -SkipReverseCancel:$SkipReverseCancel

Test-OpeningBalanceSmoke -Ctx $ctx
Test-SettlementReportsSmoke -Ctx $ctx
Test-LedgerReportingSmoke -Ctx $ctx
Test-SettlementIdempotencySmoke -Ctx $ctx

Write-Host ""
Write-Host "Created document IDs:" -ForegroundColor Cyan
Write-Host "Payment:     $($payment.Id)"
Write-Host "Receipt:     $($receipt.Id)"
Write-Host "Journal:     $($journal.Id)"
Write-Host "Contra:      $($contra.Id)"
Write-Host "Credit Note: $($creditNote.Id)"
Write-Host "Debit Note:  $($debitNote.Id)"

Show-FinanceRegressionSummary
