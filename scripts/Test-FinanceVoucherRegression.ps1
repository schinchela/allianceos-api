param(
  [string]$BaseUrl = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
  [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",

  # Replace these with valid chart-of-account ids from your local DB.
  [string]$BankAccountId = "REPLACE_BANK_ACCOUNT_ID",
  [string]$CashAccountId = "REPLACE_CASH_ACCOUNT_ID",
  [string]$ExpenseAccountId = "REPLACE_EXPENSE_ACCOUNT_ID",
  [string]$IncomeAccountId = "REPLACE_INCOME_ACCOUNT_ID",

  # Optional party ids. Leave blank for non-party smoke test.
  [string]$PayeePartyId = "",
  [string]$PayerPartyId = "",

  [string]$AuthToken = ""
)

$ErrorActionPreference = "Stop"

$headers = @{
  "Content-Type" = "application/json"
  "x-tenant-id" = $TenantId
  "x-user-id" = "regression-user"
}

if ($AuthToken.Trim()) {
  $headers["Authorization"] = "Bearer $AuthToken"
}

function Invoke-Api {
  param(
    [string]$Method,
    [string]$Path,
    [object]$Body = $null
  )

  $uri = "$BaseUrl$Path"

  if ($null -eq $Body) {
    return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
  }

  $json = $Body | ConvertTo-Json -Depth 20
  return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -Body $json
}

function Assert-Success {
  param(
    [object]$Response,
    [string]$Label
  )

  if (-not $Response.success) {
    throw "$Label failed: $($Response | ConvertTo-Json -Depth 20)"
  }

  Write-Host "PASS: $Label" -ForegroundColor Green
}

function Assert-Status {
  param(
    [string]$Actual,
    [string]$Expected,
    [string]$Label
  )

  if ($Actual -ne $Expected) {
    throw "$Label expected status '$Expected' but got '$Actual'"
  }

  Write-Host "PASS: $Label status = $Expected" -ForegroundColor Green
}

function Test-Configured {
  param([string]$Value, [string]$Name)

  if (-not $Value -or $Value.StartsWith("REPLACE_")) {
    throw "Configure parameter $Name before running this test."
  }
}

Test-Configured $BankAccountId "BankAccountId"
Test-Configured $CashAccountId "CashAccountId"
Test-Configured $ExpenseAccountId "ExpenseAccountId"
Test-Configured $IncomeAccountId "IncomeAccountId"

$today = (Get-Date).ToString("yyyy-MM-dd")

Write-Host "`n=== Payment Voucher Regression ===" -ForegroundColor Cyan

$paymentCreate = Invoke-Api POST "/finance/payment-vouchers" @{
  organizationId = $OrganizationId
  financialYearId = $FinancialYearId
  voucherDate = $today
 paymentMode = "CASH"
paymentAccountId = $CashAccountId
  payeePartyId = if ($PayeePartyId.Trim()) { $PayeePartyId } else { $null }
  referenceNumber = "TEST-PAY-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  
  narration = "Regression payment voucher"
  lines = @(
    @{
      expenseAccountId = $ExpenseAccountId
      amount = 100
      narration = "Regression expense"
      partyId = if ($PayeePartyId.Trim()) { $PayeePartyId } else { $null }
    }
  )
}
Assert-Success $paymentCreate "Create payment voucher"

$paymentId = $paymentCreate.data.voucher.document.id

$paymentValidation = Invoke-Api GET "/finance/payment-vouchers/$paymentId/validation?organizationId=$OrganizationId"
Assert-Success $paymentValidation "Payment validation calculation"

$paymentValidate = Invoke-Api POST "/finance/payment-vouchers/$paymentId/validate" @{
  organizationId = $OrganizationId
}
Assert-Success $paymentValidate "Validate payment voucher"

$paymentPost = Invoke-Api POST "/finance/payment-vouchers/$paymentId/post" @{
  organizationId = $OrganizationId
  postingDate = $today
  narration = "Regression payment posting"
  settlements = @()
}
Assert-Success $paymentPost "Post payment voucher"
Assert-Status $paymentPost.data.voucher.document.status "POSTED" "Payment voucher"

$paymentGet = Invoke-Api GET "/finance/payment-vouchers/$paymentId?organizationId=$OrganizationId"
Assert-Success $paymentGet "Get posted payment voucher"
Assert-Status $paymentGet.data.voucher.status "POSTED" "Payment get"

Write-Host "`n=== Receipt Voucher Regression ===" -ForegroundColor Cyan

$receiptCreate = Invoke-Api POST "/finance/receipt-vouchers" @{
  organizationId = $OrganizationId
  financialYearId = $FinancialYearId
  voucherDate = $today
  receiptMode = "CASH"
receiptAccountId = $CashAccountId
  payerPartyId = if ($PayerPartyId.Trim()) { $PayerPartyId } else { $null }
  referenceNumber = "TEST-REC-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  narration = "Regression receipt voucher"
  lines = @(
    @{
      incomeAccountId = $IncomeAccountId
      amount = 100
      narration = "Regression income"
      partyId = if ($PayerPartyId.Trim()) { $PayerPartyId } else { $null }
    }
  )
}
Assert-Success $receiptCreate "Create receipt voucher"

$receiptId = $receiptCreate.data.voucher.id

$receiptValidation = Invoke-Api GET "/finance/receipt-vouchers/$receiptId/validation?organizationId=$OrganizationId"
Assert-Success $receiptValidation "Receipt validation calculation"

$receiptValidate = Invoke-Api POST "/finance/receipt-vouchers/$receiptId/validate" @{
  organizationId = $OrganizationId
}
Assert-Success $receiptValidate "Validate receipt voucher"

$receiptPost = Invoke-Api POST "/finance/receipt-vouchers/$receiptId/post" @{
  organizationId = $OrganizationId
  postingDate = $today
  narration = "Regression receipt posting"
  settlements = @()
}
Assert-Success $receiptPost "Post receipt voucher"
Assert-Status $receiptPost.data.voucher.document.status "POSTED" "Receipt voucher"

$receiptGet = Invoke-Api GET "/finance/receipt-vouchers/$receiptId?organizationId=$OrganizationId"
Assert-Success $receiptGet "Get posted receipt voucher"
Assert-Status $receiptGet.data.voucher.status "POSTED" "Receipt get"

Write-Host "`n=== Journal Voucher Regression ===" -ForegroundColor Cyan

$journalCreate = Invoke-Api POST "/finance/journal-vouchers" @{
  organizationId = $OrganizationId
  financialYearId = $FinancialYearId
  voucherDate = $today
  referenceNumber = "TEST-JV-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  narration = "Regression journal voucher"
  lines = @(
    @{
      accountId = $ExpenseAccountId
      debit = 100
      credit = 0
      narration = "Debit line"
    },
    @{
      accountId = $IncomeAccountId
      debit = 0
      credit = 100
      narration = "Credit line"
    }
  )
}
Assert-Success $journalCreate "Create journal voucher"

$journalId = $journalCreate.data.voucher.id

$journalValidate = Invoke-Api POST "/finance/journal-vouchers/$journalId/validate" @{
  organizationId = $OrganizationId
}
Assert-Success $journalValidate "Validate journal voucher"

$journalPost = Invoke-Api POST "/finance/journal-vouchers/$journalId/post" @{
  organizationId = $OrganizationId
  postingDate = $today
  narration = "Regression journal posting"
}
Assert-Success $journalPost "Post journal voucher"
Assert-Status $journalPost.data.voucher.document.status "POSTED" "Journal voucher"

Write-Host "`n=== Contra Voucher Regression ===" -ForegroundColor Cyan

$contraCreate = Invoke-Api POST "/finance/contra-vouchers" @{
  organizationId = $OrganizationId
  financialYearId = $FinancialYearId
  voucherDate = $today
  transferMode = "BANK_TO_CASH"
  fromAccountId = $BankAccountId
  toAccountId = $CashAccountId
  amount = 100
  referenceNumber = "TEST-CONTRA-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  narration = "Regression contra voucher"
}
Assert-Success $contraCreate "Create contra voucher"

$contraId = $contraCreate.data.voucher.id

$contraValidate = Invoke-Api POST "/finance/contra-vouchers/$contraId/validate" @{
  organizationId = $OrganizationId
}
Assert-Success $contraValidate "Validate contra voucher"

$contraPost = Invoke-Api POST "/finance/contra-vouchers/$contraId/post" @{
  organizationId = $OrganizationId
  postingDate = $today
  narration = "Regression contra posting"
}
Assert-Success $contraPost "Post contra voucher"
Assert-Status $contraPost.data.voucher.document.status "POSTED" "Contra voucher"

Write-Host "`n=== Finance Voucher Regression Complete ===" -ForegroundColor Green
Write-Host "Payment: $paymentId"
Write-Host "Receipt: $receiptId"
Write-Host "Journal: $journalId"
Write-Host "Contra: $contraId"