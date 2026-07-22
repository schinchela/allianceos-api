$script:FinanceRegressionResults = @()

function New-TestContext {
  param(
    [string]$BaseUrl,
    [string]$TenantId,
    [string]$OrganizationId,
    [string]$FinancialYearId,
    [string]$BankAccountId,
    [string]$CashAccountId,
    [string]$ExpenseAccountId,
    [string]$IncomeAccountId,
    [string]$PayeePartyId,
    [string]$PayerPartyId,
    [string]$AuthToken
  )

  $headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-user-id" = "finance-regression-user"
  }

  if ($AuthToken -and $AuthToken.Trim()) {
    $headers["Authorization"] = "Bearer $AuthToken"
  }

  return [ordered]@{
    BaseUrl = $BaseUrl.TrimEnd("/")
    TenantId = $TenantId
    OrganizationId = $OrganizationId
    FinancialYearId = $FinancialYearId
    BankAccountId = $BankAccountId
    CashAccountId = $CashAccountId
    ExpenseAccountId = $ExpenseAccountId
    IncomeAccountId = $IncomeAccountId
    PayeePartyId = $PayeePartyId
    PayerPartyId = $PayerPartyId
    Headers = $headers
    Today = (Get-Date).ToString("yyyy-MM-dd")
  }
}

function Add-TestResult {
  param(
    [string]$Name,
    [string]$Status,
    [string]$Message = ""
  )

  $script:FinanceRegressionResults += [pscustomobject]@{
    Name = $Name
    Status = $Status
    Message = $Message
  }

  if ($Status -eq "PASS") {
    Write-Host "PASS: $Name" -ForegroundColor Green
  } elseif ($Status -eq "SKIP") {
    Write-Host "SKIP: $Name - $Message" -ForegroundColor Yellow
  } else {
    Write-Host "FAIL: $Name - $Message" -ForegroundColor Red
  }
}

function Require-Configured {
  param(
    [string]$Value,
    [string]$Name
  )

  if (-not $Value -or $Value.StartsWith("REPLACE_")) {
    throw "Configure parameter $Name before running this test."
  }
}

function New-ShortId {
  return [guid]::NewGuid().ToString("N").Substring(0, 8)
}

function ConvertTo-ApiJson {
  param([object]$Body)
  return ($Body | ConvertTo-Json -Depth 50 -Compress)
}

function Invoke-FinanceApi {
  param(
    [hashtable]$Ctx,
    [string]$Method,
    [string]$Path,
    [object]$Body = $null,
    [hashtable]$ExtraHeaders = $null,
    [switch]$AllowError
  )

  $uri = "$($Ctx.BaseUrl)$Path"
  $headers = @{}
  foreach ($key in $Ctx.Headers.Keys) {
    $headers[$key] = $Ctx.Headers[$key]
  }

  if ($ExtraHeaders) {
    foreach ($key in $ExtraHeaders.Keys) {
      $headers[$key] = $ExtraHeaders[$key]
    }
  }

  try {
    if ($null -eq $Body) {
      return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
    }

    $json = ConvertTo-ApiJson $Body
    return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -Body $json
  } catch {
    if ($AllowError) {
      return [pscustomobject]@{
        success = $false
        error = $_.Exception.Message
        raw = $_
      }
    }

    throw
  }
}

function Assert-ApiSuccess {
  param(
    [object]$Response,
    [string]$Label
  )

  if ($null -eq $Response) {
    throw "$Label failed: empty response"
  }

  if ($Response.PSObject.Properties.Name -contains "success") {
    if (-not $Response.success) {
      throw "$Label failed: $($Response | ConvertTo-Json -Depth 20)"
    }
  }

  Add-TestResult $Label "PASS"
}

function Assert-Equals {
  param(
    [object]$Actual,
    [object]$Expected,
    [string]$Label
  )

  if ($Actual -ne $Expected) {
    throw "$Label expected '$Expected' but got '$Actual'"
  }

  Add-TestResult $Label "PASS" "Value = $Expected"
}

function Get-FirstExistingProperty {
  param(
    [object]$Object,
    [string[]]$Names
  )

  if ($null -eq $Object) {
    return $null
  }

  foreach ($name in $Names) {
    if ($Object.PSObject.Properties.Name -contains $name) {
      return $Object.$name
    }
  }

  return $null
}

function Get-ResponseVoucher {
  param([object]$Response)

  $data = Get-FirstExistingProperty $Response @("data")
  if ($null -eq $data) { return $null }

  $voucher = Get-FirstExistingProperty $data @("voucher", "document", "paymentVoucher", "receiptVoucher", "journalVoucher", "contraVoucher", "creditNote", "debitNote")
  if ($voucher -and ($voucher.PSObject.Properties.Name -contains "document")) {
    return $voucher.document
  }

  return $voucher
}

function Get-ResponseId {
  param([object]$Response)

  $voucher = Get-ResponseVoucher $Response
  if ($voucher -and ($voucher.PSObject.Properties.Name -contains "id")) {
    return $voucher.id
  }

  $data = Get-FirstExistingProperty $Response @("data")
  if ($data -and ($data.PSObject.Properties.Name -contains "id")) {
    return $data.id
  }

  return $null
}

function Invoke-OptionalApi {
  param(
    [hashtable]$Ctx,
    [string]$Method,
    [string]$Path,
    [object]$Body = $null,
    [string]$Label
  )

  $response = Invoke-FinanceApi -Ctx $Ctx -Method $Method -Path $Path -Body $Body -AllowError
  if ($response -and ($response.PSObject.Properties.Name -contains "success") -and $response.success) {
    Add-TestResult $Label "PASS"
    return $response
  }

  Add-TestResult $Label "SKIP" "Endpoint unavailable or returned non-success."
  return $response
}

function Show-FinanceRegressionSummary {
  Write-Host ""
  Write-Host "====================================" -ForegroundColor Cyan
  Write-Host "AllianceOS Finance Regression Summary" -ForegroundColor Cyan
  Write-Host "====================================" -ForegroundColor Cyan

  $script:FinanceRegressionResults | Format-Table -AutoSize

  $failed = $script:FinanceRegressionResults | Where-Object { $_.Status -eq "FAIL" }
  if ($failed.Count -gt 0) {
    Write-Host "STATUS: FAIL" -ForegroundColor Red
    exit 1
  }

  Write-Host "STATUS: PASS" -ForegroundColor Green
}
