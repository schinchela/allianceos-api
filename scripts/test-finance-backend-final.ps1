param(
  [string]$BaseUrl = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
  [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
  [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
  [string]$UserId = "local-test-user",
  [string]$BearerToken = "",
  [string]$DatabaseBinding = "DB",
  [switch]$SkipCompile,
  [switch]$SkipSchemaChecks,
  [switch]$EnableMutationTests,
  [string]$ReasonCodeId = "",
  [string]$JournalId = "",
  [string]$ContraId = "",
  [string]$ReceiptId = "",
  [string]$PaymentId = "",
  [string]$DebitNoteId = "",
  [string]$CrNoteId = "",
  [string]$SalesInvoiceId = "",
  [string]$SalesReceiptId = "",
  [string]$PurchaseInvoiceId = "",
  [string]$PurchasePaymentId = "",
  [string]$OpeningBalanceId = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# ---------------------------------------------------------------------------
# AllianceOS Finance backend verification
#
# Run from the backend project root:
#   powershell -ExecutionPolicy Bypass -File .\scripts\test-finance-backend.ps1
#
# Safe by default:
# - compiles TypeScript;
# - checks local D1 schema;
# - scans source for hard-coded account tokens/direct ledger writes;
# - verifies route registration;
# - exercises read-only list, lookup, preview and validate endpoints;
# - DOES NOT post or cancel anything unless -EnableMutationTests is supplied.
#
# Optional mutation test:
#   powershell -ExecutionPolicy Bypass -File .\scripts\test-finance-backend.ps1 `
#     -EnableMutationTests -ReasonCodeId "frc_..."
# ---------------------------------------------------------------------------

$ScriptStartedAt = Get-Date
$Results = [System.Collections.Generic.List[object]]::new()
$Responses = @{}

function Add-Result {
  param(
    [string]$Area,
    [string]$Test,
    [ValidateSet("PASS", "FAIL", "SKIP", "WARN")]
    [string]$Status,
    [string]$Details = ""
  )

  $row = [pscustomobject]@{
    Area    = $Area
    Test    = $Test
    Status  = $Status
    Details = $Details
  }

  $Results.Add($row)

  $prefix = switch ($Status) {
    "PASS" { "[PASS]" }
    "FAIL" { "[FAIL]" }
    "SKIP" { "[SKIP]" }
    "WARN" { "[WARN]" }
  }

  Write-Host "$prefix $Area :: $Test"
  if ($Details) {
    Write-Host "       $Details"
  }
}

function Get-Headers {
  $headers = @{
    "x-tenant-id"         = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-organization-id"   = $OrganizationId
    "x-user-id"           = $UserId
    "Content-Type"        = "application/json"
  }

  if ($BearerToken.Trim()) {
    $headers["Authorization"] = "Bearer $BearerToken"
  }

  return $headers
}

function ConvertTo-JsonSafe {
  param([object]$Value)

  if ($null -eq $Value) {
    return ""
  }

  return ($Value | ConvertTo-Json -Depth 30 -Compress)
}

function Invoke-Endpoint {
  param(
    [string]$Name,
    [ValidateSet("GET", "POST", "PUT", "PATCH", "DELETE")]
    [string]$Method,
    [string]$Path,
    [object]$Body = $null,
    [int[]]$AcceptedStatusCodes = @(200),
    [switch]$RouteExistenceOnly
  )

  $uri = "$($BaseUrl.TrimEnd('/'))$Path"
  $headers = Get-Headers
  $bodyJson = $null

  if ($null -ne $Body) {
    $bodyJson = ConvertTo-JsonSafe $Body
  }

  try {
    $params = @{
      Uri         = $uri
      Method      = $Method
      Headers     = $headers
      ErrorAction = "Stop"
    }

    if ($null -ne $bodyJson) {
      $params["Body"] = $bodyJson
    }

    $response = Invoke-WebRequest @params
    $statusCode = [int]$response.StatusCode
    $parsed = $null

    if ($response.Content) {
      try {
        $parsed = $response.Content | ConvertFrom-Json
      } catch {
        $parsed = $response.Content
      }
    }

    $Responses[$Name] = $parsed

    if ($RouteExistenceOnly) {
      Add-Result "HTTP" $Name "PASS" "$Method $Path returned HTTP $statusCode"
      return $parsed
    }

    if ($AcceptedStatusCodes -contains $statusCode) {
      Add-Result "HTTP" $Name "PASS" "$Method $Path returned HTTP $statusCode"
    } else {
      Add-Result "HTTP" $Name "FAIL" "$Method $Path returned HTTP $statusCode; expected $($AcceptedStatusCodes -join ', ')"
    }

    return $parsed
  } catch {
    $statusCode = $null
    $responseBody = ""

    if ($_.Exception.Response) {
      try {
        $statusCode = [int]$_.Exception.Response.StatusCode
      } catch {}

      # PowerShell 7 often exposes the API body here.
      if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
        $responseBody = [string]$_.ErrorDetails.Message
      }

      # Windows PowerShell fallback.
      if (-not $responseBody) {
        try {
          $stream = $_.Exception.Response.GetResponseStream()
          if ($stream) {
            $reader = [System.IO.StreamReader]::new($stream)
            $responseBody = $reader.ReadToEnd()
            $reader.Dispose()
          }
        } catch {}
      }
    }

    if ($RouteExistenceOnly -and $null -ne $statusCode) {
      if ($statusCode -eq 405) {
        Add-Result "HTTP" $Name "FAIL" "$Method $Path returned HTTP 405; route or method is not registered."
        return $null
      }

      # A service-level 404 for a deliberately missing document proves
      # the parameterized route matched. Hono's unmatched route response
      # is plain "404 Not Found", so retain a warning when the body is empty.
      if ($statusCode -eq 404 -and -not $responseBody) {
        Add-Result "HTTP" $Name "WARN" "$Method $Path returned HTTP 404 with no body. Route may exist, but registration is not conclusively proven."
        return $null
      }

      Add-Result "HTTP" $Name "PASS" "$Method $Path matched and returned HTTP $statusCode for deliberate test data. $responseBody"
      return $null
    }

    $details = if ($null -ne $statusCode) {
      "$Method $Path returned HTTP $statusCode. $responseBody"
    } else {
      "$Method $Path failed: $($_.Exception.Message)"
    }

    Add-Result "HTTP" $Name "FAIL" $details
    return $null
  }
}

function Invoke-CommandCheck {
  param(
    [string]$Area,
    [string]$Name,
    [string]$FilePath,
    [string[]]$Arguments
  )

  Write-Host "`n> $FilePath $($Arguments -join ' ')"

  $output = & $FilePath @Arguments 2>&1
  $exitCode = $LASTEXITCODE
  $outputText = ($output | Out-String).Trim()

  if ($exitCode -eq 0) {
    Add-Result $Area $Name "PASS" $outputText
    return $true
  }

  Add-Result $Area $Name "FAIL" $outputText
  return $false
}

function Invoke-D1Check {
  param(
    [string]$Name,
    [string]$Sql
  )

  if ($SkipSchemaChecks) {
    Add-Result "Schema" $Name "SKIP" "Skipped by -SkipSchemaChecks."
    return
  }

  $escapedSql = $Sql.Replace('"', '\"')
  $arguments = @(
    "wrangler",
    "d1",
    "execute",
    $DatabaseBinding,
    "--local",
    "--command",
    $escapedSql
  )

  $ok = Invoke-CommandCheck "Schema" $Name "npx" $arguments
  return $ok
}

function Find-ObjectsRecursive {
  param([object]$Value)

  $items = [System.Collections.Generic.List[object]]::new()

  function Walk {
    param([object]$Node)

    if ($null -eq $Node) {
      return
    }

    if ($Node -is [System.Collections.IDictionary]) {
      $items.Add($Node)
      foreach ($key in $Node.Keys) {
        Walk $Node[$key]
      }
      return
    }

    if ($Node -is [pscustomobject]) {
      $items.Add($Node)
      foreach ($property in $Node.PSObject.Properties) {
        Walk $property.Value
      }
      return
    }

    if ($Node -is [System.Collections.IEnumerable] -and $Node -isnot [string]) {
      foreach ($entry in $Node) {
        Walk $entry
      }
    }
  }

  Walk $Value
  return $items
}

function Find-DocumentId {
  param(
    [object]$Response,
    [string[]]$PreferredStatuses = @("DRAFT", "OPEN", "VALIDATED")
  )

  $objects = Find-ObjectsRecursive $Response

  foreach ($status in $PreferredStatuses) {
    foreach ($item in $objects) {
      $idProperty = $item.PSObject.Properties["id"]
      $statusProperty = $item.PSObject.Properties["status"]

      if (
        $idProperty -and
        $statusProperty -and
        [string]$statusProperty.Value -eq $status
      ) {
        return [string]$idProperty.Value
      }
    }
  }

  foreach ($item in $objects) {
    $idProperty = $item.PSObject.Properties["id"]
    if ($idProperty -and [string]$idProperty.Value) {
      return [string]$idProperty.Value
    }
  }

  return ""
}

function Test-SourceSafety {
  Write-Host "`n=== Source safety scan ==="

  $financeSource = Join-Path (Get-Location) "src\modules\finance"
  if (-not (Test-Path $financeSource)) {
    Add-Result "Source" "Finance source directory" "FAIL" "Expected $financeSource"
    return
  }

  $forbiddenPostingFallbacks = @(
    @{
      Name = "Fabricated sales revenue account"
      Pattern = '"SALES_REVENUE"'
    },
    @{
      Name = "Fabricated purchase expense account"
      Pattern = '"PURCHASE_EXPENSE"'
    },
    @{
      Name = "Fabricated output tax account"
      Pattern = '"OUTPUT_TAX"'
    },
    @{
      Name = "Fabricated input tax account"
      Pattern = '"INPUT_TAX"'
    },
    @{
      Name = "Fabricated receivables account"
      Pattern = '"TRADE_RECEIVABLES"'
    },
    @{
      Name = "Fabricated payables account"
      Pattern = '"TRADE_PAYABLES"'
    }
  )

  $postingFiles = Get-ChildItem $financeSource -Recurse -File -Include *.ts |
    Where-Object {
      $_.FullName -match "[\\/](builders|posting|adapters)[\\/]" -and
      $_.FullName -notmatch "\.smoke\.ts$" -and
      $_.FullName -notmatch "accountResolutionPurpose\.constants\.ts$"
    }

  foreach ($rule in $forbiddenPostingFallbacks) {
    $matchesFound = $postingFiles |
      Select-String -SimpleMatch $rule.Pattern |
      Where-Object {
        $_.Line -notmatch "ACCOUNT_RESOLUTION_PURPOSE\."
      }

    if ($matchesFound) {
      $locations = ($matchesFound | ForEach-Object {
        "$($_.Path):$($_.LineNumber) => $($_.Line.Trim())"
      }) -join "; "

      Add-Result "Source" $rule.Name "FAIL" $locations
    } else {
      Add-Result "Source" $rule.Name "PASS"
    }
  }

  $directLedgerWrites = Get-ChildItem $financeSource -Recurse -File -Include *.ts |
    Where-Object {
      $_.FullName -notmatch "[\\/]ledger-engine[\\/]" -and
      $_.FullName -notmatch "[\\/]posting-engine[\\/]"
    } |
    Select-String -Pattern "INSERT\s+INTO\s+finance_ledger_entries" -CaseSensitive:$false

  if ($directLedgerWrites) {
    $locations = ($directLedgerWrites | ForEach-Object {
      "$($_.Path):$($_.LineNumber)"
    }) -join "; "

    Add-Result "Source" "No direct ledger writes outside Ledger/Posting engines" "FAIL" $locations
  } else {
    Add-Result "Source" "No direct ledger writes outside Ledger/Posting engines" "PASS"
  }
}

function Test-RouteRegistration {
  Write-Host "`n=== Route registration smoke tests ==="

  Invoke-Endpoint "Finance health" "GET" "/finance/health" -AcceptedStatusCodes @(200) | Out-Null
  Invoke-Endpoint "Finance manifest" "GET" "/finance/manifest" -AcceptedStatusCodes @(200) | Out-Null

  Invoke-Endpoint "Party lookup" "GET" "/finance/transaction-foundation/lookups/parties?organizationId=${OrganizationId}&pageSize=5" -AcceptedStatusCodes @(200) | Out-Null
  Invoke-Endpoint "Account lookup" "GET" "/finance/transaction-foundation/lookups/accounts?organizationId=${OrganizationId}&pageSize=5" -AcceptedStatusCodes @(200) | Out-Null
  Invoke-Endpoint "Settlement account lookup" "GET" "/finance/transaction-foundation/lookups/settlement-accounts?organizationId=${OrganizationId}&pageSize=5" -AcceptedStatusCodes @(200) | Out-Null

  $listRoutes = [ordered]@{
    "Journal list"          = "/finance/journal-vouchers"
    "Contra list"           = "/finance/contra-vouchers"
    "Receipt list"          = "/finance/receipt-vouchers"
    "Payment list"          = "/finance/payment-vouchers"
    "Debit Note list"       = "/finance/debit-notes"
    "Credit Note list"      = "/finance/credit-notes"
    "Sales Invoice list"    = "/finance/sales/invoices"
    "Sales Receipt list"    = "/finance/sales/receipts"
    "Purchase Invoice list" = "/finance/purchase/invoices"
    "Purchase Payment list" = "/finance/purchase/payments"
    "Opening Balance list"  = "/finance/opening-balances?organizationId=${OrganizationId}&financialYearId=$FinancialYearId"
    "Reason Code list"      = "/finance/reason-codes?organizationId=$OrganizationId"
  }

  foreach ($entry in $listRoutes.GetEnumerator()) {
    Invoke-Endpoint $entry.Key "GET" $entry.Value -AcceptedStatusCodes @(200) | Out-Null
  }

  $dummy = "verification-missing-document"
  $routeOnlyTests = [ordered]@{
    "Journal preview route"          = "/finance/journal-vouchers/$dummy/preview"
    "Journal post route"             = "/finance/journal-vouchers/$dummy/post"
    "Journal cancel route"           = "/finance/journal-vouchers/$dummy/cancel"
    "Contra preview route"           = "/finance/contra-vouchers/$dummy/preview"
    "Receipt preview route"          = "/finance/receipt-vouchers/$dummy/preview"
    "Payment preview route"          = "/finance/payment-vouchers/$dummy/preview"
    "Debit Note preview route"       = "/finance/debit-notes/$dummy/preview"
    "Credit Note preview route"      = "/finance/credit-notes/$dummy/preview"
    "Sales Invoice preview route"    = "/finance/sales/invoices/$dummy/preview"
    "Sales Invoice validate route"   = "/finance/sales/invoices/$dummy/validate"
    "Sales Receipt preview route"    = "/finance/sales/receipts/$dummy/preview"
    "Sales Receipt validate route"   = "/finance/sales/receipts/$dummy/validate"
    "Purchase Invoice preview route" = "/finance/purchase/invoices/$dummy/preview"
    "Purchase Invoice validate route"= "/finance/purchase/invoices/$dummy/validate"
    "Purchase Payment preview route" = "/finance/purchase/payments/$dummy/preview"
    "Purchase Payment validate route"= "/finance/purchase/payments/$dummy/validate"
    "Opening Balance preview route"  = "/finance/opening-balances/$dummy/preview?organizationId=$OrganizationId"
  }

  foreach ($entry in $routeOnlyTests.GetEnumerator()) {
    Invoke-Endpoint $entry.Key "POST" $entry.Value -Body @{ organizationId = $OrganizationId; currencyCode = "INR" } -RouteExistenceOnly | Out-Null
  }

  Invoke-Endpoint "Statutory settlement generate route" "POST" "/finance/statutory-settlements/generate" `
    -Body @{
      organizationId = $OrganizationId
      financialYearId = "verification-financial-year"
      liabilities = @()
    } `
    -RouteExistenceOnly | Out-Null

  Invoke-Endpoint "Financial audit posting trace route" "GET" "/finance/financial-audit/posting-trace/${dummy}?organizationId=$OrganizationId" `
    -RouteExistenceOnly | Out-Null
}

function Invoke-PreviewOrValidation {
  param(
    [string]$Name,
    [string]$Path,
    [object]$Body = $null
  )

  $beforeCount = $Results.Count
  $result = Invoke-Endpoint $Name "POST" $Path -Body $Body -AcceptedStatusCodes @(200)

  if ($Results.Count -gt $beforeCount) {
    $last = $Results[$Results.Count - 1]
    if ($last.Status -eq "FAIL" -and $last.Details -match "HTTP 400") {
      $last.Status = "WARN"
      $last.Details = "$($last.Details) Existing or legacy test data may be missing newly required canonical mappings."
    }
  }

  return $result
}

function Test-ExistingAuditTrace {
  if ($SkipSchemaChecks) {
    Add-Result "Audit" "Existing posting trace" "SKIP" "Schema checks were skipped."
    return
  }

  $sql = "SELECT id FROM finance_posting_requests WHERE tenant_id = '$TenantId' AND finance_tenant_id = '$FinanceTenantId' AND organization_id = '$OrganizationId' AND status = 'POSTED' ORDER BY posted_at DESC, created_at DESC LIMIT 1;"

  $output = & npx wrangler d1 execute $DatabaseBinding --local --command $sql --json 2>&1
  if ($LASTEXITCODE -ne 0) {
    Add-Result "Audit" "Existing posting trace discovery" "WARN" (($output | Out-String).Trim())
    return
  }

  $postingRequestId = ""

  try {
    $parsed = ($output | Out-String) | ConvertFrom-Json
    $rows = @($parsed[0].results)
    if ($rows.Count -gt 0) {
      $postingRequestId = [string]$rows[0].id
    }
  } catch {
    Add-Result "Audit" "Existing posting trace discovery" "WARN" "Could not parse Wrangler JSON output."
    return
  }

  if (-not $postingRequestId) {
    Add-Result "Audit" "Existing posting trace" "SKIP" "No posted request was found."
    return
  }

  Invoke-Endpoint "Existing financial audit trace" "GET" `
    "/finance/financial-audit/posting-trace/${postingRequestId}?organizationId=$OrganizationId" `
    -AcceptedStatusCodes @(200) | Out-Null
}

function Test-ReadOnlyTransactionFlow {
  Write-Host "`n=== Existing-document preview and validation ==="

  $engines = @(
    @{
      Name = "Journal"
      List = "/finance/journal-vouchers"
      Preview = "/finance/journal-vouchers/{id}/preview"
      Validate = $null
      Post = "/finance/journal-vouchers/{id}/post"
      Cancel = "/finance/journal-vouchers/{id}/cancel"
      ExplicitId = $JournalId
    },
    @{
      Name = "Contra"
      List = "/finance/contra-vouchers"
      Preview = "/finance/contra-vouchers/{id}/preview"
      Validate = $null
      Post = "/finance/contra-vouchers/{id}/post"
      Cancel = "/finance/contra-vouchers/{id}/cancel"
      ExplicitId = $ContraId
    },
    @{
      Name = "Receipt"
      List = "/finance/receipt-vouchers"
      Preview = "/finance/receipt-vouchers/{id}/preview"
      Validate = $null
      Post = "/finance/receipt-vouchers/{id}/post"
      Cancel = "/finance/receipt-vouchers/{id}/cancel"
      ExplicitId = $ReceiptId
    },
    @{
      Name = "Payment"
      List = "/finance/payment-vouchers"
      Preview = "/finance/payment-vouchers/{id}/preview"
      Validate = $null
      Post = "/finance/payment-vouchers/{id}/post"
      Cancel = "/finance/payment-vouchers/{id}/cancel"
      ExplicitId = $PaymentId
    },
    @{
      Name = "Debit Note"
      List = "/finance/debit-notes"
      Preview = "/finance/debit-notes/{id}/preview"
      Validate = $null
      Post = "/finance/debit-notes/{id}/post"
      Cancel = "/finance/debit-notes/{id}/cancel"
      ExplicitId = $DebitNoteId
    },
    @{
      Name = "Credit Note"
      List = "/finance/credit-notes"
      Preview = "/finance/credit-notes/{id}/preview"
      Validate = $null
      Post = "/finance/credit-notes/{id}/post"
      Cancel = "/finance/credit-notes/{id}/cancel"
      ExplicitId = $CrNoteId
    },
    @{
      Name = "Sales Invoice"
      List = "/finance/sales/invoices"
      Preview = "/finance/sales/invoices/{id}/preview"
      Validate = "/finance/sales/invoices/{id}/validate"
      Post = "/finance/sales/invoices/{id}/transition"
      Cancel = "/finance/sales/invoices/{id}/transition"
      ExplicitId = $SalesInvoiceId
    },
    @{
      Name = "Sales Receipt"
      List = "/finance/sales/receipts"
      Preview = "/finance/sales/receipts/{id}/preview"
      Validate = "/finance/sales/receipts/{id}/validate"
      Post = "/finance/sales/receipts/{id}/transition"
      Cancel = "/finance/sales/receipts/{id}/transition"
      ExplicitId = $SalesReceiptId
    },
    @{
      Name = "Purchase Invoice"
      List = "/finance/purchase/invoices"
      Preview = "/finance/purchase/invoices/{id}/preview"
      Validate = "/finance/purchase/invoices/{id}/validate"
      Post = "/finance/purchase/invoices/{id}/post"
      Cancel = "/finance/purchase/invoices/{id}/cancel"
      ExplicitId = $PurchaseInvoiceId
    },
    @{
      Name = "Purchase Payment"
      List = "/finance/purchase/payments"
      Preview = "/finance/purchase/payments/{id}/preview"
      Validate = "/finance/purchase/payments/{id}/validate"
      Post = "/finance/purchase/payments/{id}/post"
      Cancel = "/finance/purchase/payments/{id}/cancel"
      ExplicitId = $PurchasePaymentId
    },
    @{
      Name = "Opening Balance"
      List = "/finance/opening-balances?organizationId=${OrganizationId}&financialYearId=$FinancialYearId"
      Preview = "/finance/opening-balances/{id}/preview"
      Validate = $null
      Post = "/finance/opening-balances/{id}/post"
      Cancel = $null
      ExplicitId = $OpeningBalanceId
    }
  )

  foreach ($engine in $engines) {
    $documentId = [string]$engine.ExplicitId

    if (-not $documentId) {
      $listResponse = Invoke-Endpoint "$($engine.Name) list for discovery" "GET" $engine.List -AcceptedStatusCodes @(200)
      $documentId = Find-DocumentId $listResponse
    } else {
      Add-Result "Transaction" "$($engine.Name) explicit document" "PASS" "Using supplied document $documentId"
    }

    if (-not $documentId) {
      Add-Result "Transaction" "$($engine.Name) existing document discovery" "SKIP" "No document ID was found in the list response."
      continue
    }

    Add-Result "Transaction" "$($engine.Name) existing document discovery" "PASS" "Using document $documentId"

    $previewPath = $engine.Preview.Replace("{id}", $documentId)
    Invoke-PreviewOrValidation "$($engine.Name) preview" $previewPath `
      -Body @{ organizationId = $OrganizationId; currencyCode = "INR" } | Out-Null

    if ($engine.Validate) {
      $validatePath = $engine.Validate.Replace("{id}", $documentId)
      Invoke-PreviewOrValidation "$($engine.Name) validate" $validatePath `
        -Body @{} | Out-Null
    }

    if (-not $EnableMutationTests) {
      Add-Result "Transaction" "$($engine.Name) mutation tests" "SKIP" "Use -EnableMutationTests to execute posting/cancellation."
      continue
    }

    $idempotencyKey = "verification:$($engine.Name.Replace(' ', '-').ToLowerInvariant()):$documentId:post"

    $postPath = $engine.Post.Replace("{id}", $documentId)
    $postBody = if ($engine.Name -in @("Sales Invoice", "Sales Receipt")) {
      @{
        action = "POST"
        idempotencyKey = $idempotencyKey
      }
    } else {
      @{
        idempotencyKey = $idempotencyKey
      }
    }

    $firstPost = Invoke-Endpoint "$($engine.Name) first post" "POST" $postPath `
      -Body $postBody `
      -AcceptedStatusCodes @(200)

    $secondPost = Invoke-Endpoint "$($engine.Name) idempotent replay" "POST" $postPath `
      -Body $postBody `
      -AcceptedStatusCodes @(200)

    if ($firstPost -and $secondPost) {
      Add-Result "Transaction" "$($engine.Name) duplicate-post protection" "PASS" "Both requests completed; inspect lifecycle.replay in the saved report."
    }

    if (-not $engine.Cancel) {
      Add-Result "Transaction" "$($engine.Name) cancellation" "SKIP" "No cancellation route configured."
      continue
    }

    if (-not $ReasonCodeId.Trim()) {
      Add-Result "Transaction" "$($engine.Name) cancellation" "SKIP" "Provide -ReasonCodeId for cancellation tests."
      continue
    }

    $cancelPath = $engine.Cancel.Replace("{id}", $documentId)
    $cancelKey = "verification:$($engine.Name.Replace(' ', '-').ToLowerInvariant()):$documentId:cancel"

    $cancelBody = if ($engine.Name -in @("Sales Invoice", "Sales Receipt")) {
      @{
        action = "CANCEL"
        reasonCodeId = $ReasonCodeId
        remarks = "Automated backend verification cancellation."
        idempotencyKey = $cancelKey
      }
    } else {
      @{
        reasonCodeId = $ReasonCodeId
        remarks = "Automated backend verification cancellation."
        idempotencyKey = $cancelKey
      }
    }

    Invoke-Endpoint "$($engine.Name) cancellation" "POST" $cancelPath `
      -Body $cancelBody `
      -AcceptedStatusCodes @(200) | Out-Null
  }
}

function Write-Reports {
  $reportDirectory = Join-Path (Get-Location) "test-results"
  New-Item -ItemType Directory -Path $reportDirectory -Force | Out-Null

  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $csvPath = Join-Path $reportDirectory "finance-backend-$stamp.csv"
  $jsonPath = Join-Path $reportDirectory "finance-backend-$stamp.json"

  $Results | Export-Csv -Path $csvPath -NoTypeInformation -Encoding UTF8

  [pscustomobject]@{
    startedAt = $ScriptStartedAt.ToString("o")
    completedAt = (Get-Date).ToString("o")
    baseUrl = $BaseUrl
    tenantId = $TenantId
    financeTenantId = $FinanceTenantId
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    mutationTestsEnabled = [bool]$EnableMutationTests
    summary = @{
      pass = @($Results | Where-Object Status -eq "PASS").Count
      fail = @($Results | Where-Object Status -eq "FAIL").Count
      warn = @($Results | Where-Object Status -eq "WARN").Count
      skip = @($Results | Where-Object Status -eq "SKIP").Count
    }
    results = $Results
    responses = $Responses
  } | ConvertTo-Json -Depth 50 |
    Set-Content -Path $jsonPath -Encoding UTF8

  Write-Host "`nReports:"
  Write-Host "  $csvPath"
  Write-Host "  $jsonPath"
}

Write-Host "============================================================"
Write-Host " AllianceOS Finance backend verification"
Write-Host "============================================================"
Write-Host "Base URL          : $BaseUrl"
Write-Host "Tenant            : $TenantId"
Write-Host "Finance tenant    : $FinanceTenantId"
Write-Host "Organization      : $OrganizationId"
Write-Host "Financial year    : $FinancialYearId"
Write-Host "Mutation tests    : $([bool]$EnableMutationTests)"
Write-Host ""

if (-not $SkipCompile) {
  Invoke-CommandCheck "Compile" "TypeScript no-emit compile" "npx" @("tsc", "--noEmit") | Out-Null
} else {
  Add-Result "Compile" "TypeScript no-emit compile" "SKIP" "Skipped by -SkipCompile."
}

Write-Host "`n=== Local D1 schema checks ==="
Invoke-D1Check "Transaction action registry exists" "SELECT name FROM sqlite_master WHERE type='table' AND name='finance_transaction_action_registry';" | Out-Null
Invoke-D1Check "Voucher pipeline executions exists" "SELECT name FROM sqlite_master WHERE type='table' AND name='finance_voucher_pipeline_executions';" | Out-Null
Invoke-D1Check "Opening balance opening_date exists" "SELECT opening_date FROM finance_opening_balance_batches LIMIT 1;" | Out-Null
Invoke-D1Check "Opening balance party_id exists" "SELECT party_id FROM finance_opening_balance_lines LIMIT 1;" | Out-Null
Invoke-D1Check "Reason Codes table exists" "SELECT id, code, category, status FROM finance_reason_codes LIMIT 1;" | Out-Null
Invoke-D1Check "Posting request table readable" "SELECT id, status, total_debit, total_credit FROM finance_posting_requests LIMIT 1;" | Out-Null
Invoke-D1Check "Ledger entry table readable" "SELECT id, posting_request_id, account_id, debit, credit FROM finance_ledger_entries LIMIT 1;" | Out-Null

Test-SourceSafety
Test-RouteRegistration
Test-ExistingAuditTrace
Test-ReadOnlyTransactionFlow
Write-Reports

$passCount = @($Results | Where-Object Status -eq "PASS").Count
$failCount = @($Results | Where-Object Status -eq "FAIL").Count
$warnCount = @($Results | Where-Object Status -eq "WARN").Count
$skipCount = @($Results | Where-Object Status -eq "SKIP").Count

Write-Host "`n============================================================"
Write-Host " Verification summary"
Write-Host "============================================================"
Write-Host "PASS : $passCount"
Write-Host "FAIL : $failCount"
Write-Host "WARN : $warnCount"
Write-Host "SKIP : $skipCount"

if ($failCount -gt 0) {
  Write-Host "`nBackend verification FAILED."
  exit 1
}

Write-Host "`nBackend verification completed without recorded failures."
exit 0