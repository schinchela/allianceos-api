param(
  [string]$BaseUrl = "http://127.0.0.1:8787",
  [Parameter(Mandatory = $true)]
  [string]$TenantId,
  [Parameter(Mandatory = $true)]
  [string]$FinanceTenantId,
  [Parameter(Mandatory = $true)]
  [string]$OrganizationId,
  [string]$UserId = "local-admin",
  [string]$SalesInvoiceId = "",
  [string]$TaxDebitNoteId = "",
  [string]$TaxCreditNoteId = ""
)

$ErrorActionPreference = "Stop"

function Write-Step {
  param([string]$Message)
  Write-Host ""
  Write-Host "==> $Message"
}

function Assert-True {
  param(
    [bool]$Condition,
    [string]$Message
  )

  if (-not $Condition) {
    throw "ASSERTION FAILED: $Message"
  }
}

function Invoke-AllianceApi {
  param(
    [ValidateSet("GET", "POST")]
    [string]$Method,
    [string]$Path,
    [object]$Body = $null
  )

  $headers = @{
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-organization-id" = $OrganizationId
    "x-user-id" = $UserId
  }

  $params = @{
    Method = $Method
    Uri = "$BaseUrl$Path"
    Headers = $headers
  }

  if ($null -ne $Body) {
    $headers["Content-Type"] = "application/json"
    $params["Body"] = ($Body | ConvertTo-Json -Depth 20)
  }

  return Invoke-RestMethod @params
}

function Get-Data {
  param([object]$Response)

  if ($null -ne $Response.data) {
    return $Response.data
  }

  return $Response
}

function Test-SnapshotHistory {
  param(
    [string]$DocumentType,
    [string]$DocumentId
  )

  $encodedFinanceTenantId =
    [System.Uri]::EscapeDataString($FinanceTenantId)

  $encodedDocumentType =
    [System.Uri]::EscapeDataString($DocumentType)

  $encodedDocumentId =
    [System.Uri]::EscapeDataString($DocumentId)

  $encodedOrganizationId =
    [System.Uri]::EscapeDataString($OrganizationId)

  $response = Invoke-AllianceApi `
    -Method GET `
    -Path (
      "/finance/transaction-foundation/statutory-snapshots" +
      "?financeTenantId=$encodedFinanceTenantId" +
      "&organizationId=$encodedOrganizationId" +
      "&documentType=$encodedDocumentType" +
      "&documentId=$encodedDocumentId"
    )

  $data = Get-Data $response
  $snapshots = @($data.snapshots)

  Assert-True `
    ($snapshots.Count -gt 0) `
    "$DocumentType $DocumentId has no statutory snapshot history."

  $active = @(
    $snapshots |
      Where-Object {
        $_.snapshotStatus -eq "ACTIVE"
      }
  )

  Assert-True `
    ($active.Count -gt 0) `
    "$DocumentType $DocumentId has no ACTIVE snapshots."

  foreach ($snapshot in $active) {
    Assert-True `
      (-not [string]::IsNullOrWhiteSpace(
        [string]$snapshot.determinationHash
      )) `
      "Snapshot $($snapshot.id) has no determination hash."

    Assert-True `
      (-not [string]::IsNullOrWhiteSpace(
        [string]$snapshot.resolvedClassificationCode
      )) `
      "Snapshot $($snapshot.id) has no resolved classification."

    Assert-True `
      (-not [string]::IsNullOrWhiteSpace(
        [string]$snapshot.selectedRateId
      )) `
      "Snapshot $($snapshot.id) has no selected rate."

    Assert-True `
      (-not [string]::IsNullOrWhiteSpace(
        [string]$snapshot.notificationNumber
      )) `
      "Snapshot $($snapshot.id) has no notification provenance."
  }

  Write-Host (
    "PASS: {0} {1} - {2} history row(s), {3} active." -f `
      $DocumentType,
      $DocumentId,
      $snapshots.Count,
      $active.Count
  )
}

Write-Step "Checking API availability"

$healthChecked = $false

try {
  $null = Invoke-RestMethod `
    -Method GET `
    -Uri "$BaseUrl/health"
  $healthChecked = $true
}
catch {
  Write-Host (
    "Health endpoint was unavailable; continuing with Finance route tests."
  )
}

if ($healthChecked) {
  Write-Host "PASS: API health endpoint responded."
}

$tested = 0

if (-not [string]::IsNullOrWhiteSpace($SalesInvoiceId)) {
  Write-Step "Testing Sales Invoice preview or posted-document fallback"

  $previewValidated = $false

  try {
    $preview = Invoke-AllianceApi `
      -Method POST `
      -Path "/finance/sales/invoices/$SalesInvoiceId/preview"

    $previewData = Get-Data $preview

    Assert-True `
      ($null -ne $previewData.statutoryPreview) `
      "Sales Invoice preview did not return statutoryPreview."

    Assert-True `
      ($previewData.statutoryPreview.blocking -eq $false) `
      "Sales Invoice statutory preview is blocking."

    Write-Host "PASS: Sales Invoice statutory preview."
    $previewValidated = $true
  }
  catch {
    $errorText = $_.Exception.Message

    if ($null -ne $_.ErrorDetails.Message) {
      $errorText = $_.ErrorDetails.Message
    }

    if (
      $errorText -match
        "Only draft sales invoices can be previewed"
    ) {
      Write-Host (
        "INFO: Sales Invoice is already posted; " +
        "the draft-only preview check was skipped."
      )
    }
    else {
      throw
    }
  }

  Write-Step "Testing Sales Invoice snapshot history"
  Test-SnapshotHistory `
    -DocumentType "SALES_INVOICE" `
    -DocumentId $SalesInvoiceId

  if (-not $previewValidated) {
    Write-Host (
      "PASS: Posted Sales Invoice validated through snapshot history."
    )
  }

  $tested++
}

if (-not [string]::IsNullOrWhiteSpace($TaxDebitNoteId)) {
  Write-Step "Testing Tax Debit Note posting preview"

  $encodedOrganizationId =
    [System.Uri]::EscapeDataString($OrganizationId)

  $preview = Invoke-AllianceApi `
    -Method GET `
    -Path (
      "/finance/tax-debit-notes/$TaxDebitNoteId/posting-preview" +
      "?organizationId=$encodedOrganizationId"
    )

  $previewData = Get-Data $preview

  Assert-True `
    ($null -ne $previewData.postingPreview) `
    "Tax Debit Note did not return postingPreview."

  Assert-True `
    ($null -ne $previewData.statutoryPreview) `
    "Tax Debit Note did not return statutoryPreview."

  Assert-True `
    ($previewData.statutoryPreview.blocking -eq $false) `
    "Tax Debit Note statutory preview is blocking."

  Write-Host "PASS: Tax Debit Note posting/statutory preview."

  Write-Step "Testing Tax Debit Note snapshot history"
  Test-SnapshotHistory `
    -DocumentType "TAX_DEBIT_NOTE" `
    -DocumentId $TaxDebitNoteId

  $tested++
}

if (-not [string]::IsNullOrWhiteSpace($TaxCreditNoteId)) {
  Write-Step "Testing Tax Credit Note posting preview"

  $encodedOrganizationId =
    [System.Uri]::EscapeDataString($OrganizationId)

  $preview = Invoke-AllianceApi `
    -Method GET `
    -Path (
      "/finance/tax-credit-notes/$TaxCreditNoteId/posting-preview" +
      "?organizationId=$encodedOrganizationId"
    )

  $previewData = Get-Data $preview

  Assert-True `
    ($null -ne $previewData.postingPreview) `
    "Tax Credit Note did not return postingPreview."

  Assert-True `
    ($null -ne $previewData.statutoryPreview) `
    "Tax Credit Note did not return statutoryPreview."

  Assert-True `
    ($previewData.statutoryPreview.blocking -eq $false) `
    "Tax Credit Note statutory preview is blocking."

  Write-Host "PASS: Tax Credit Note posting/statutory preview."

  Write-Step "Testing Tax Credit Note snapshot history"
  Test-SnapshotHistory `
    -DocumentType "TAX_CREDIT_NOTE" `
    -DocumentId $TaxCreditNoteId

  $tested++
}

Assert-True `
  ($tested -gt 0) `
  "Provide at least one posted Sales Invoice or Tax Note ID."

Write-Step "Regression checks completed"
Write-Host "PASS: $tested transaction type(s) verified."
