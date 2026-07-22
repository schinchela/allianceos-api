param(
  [Parameter(Mandatory = $true)]
  [string]$TenantId,

  [Parameter(Mandatory = $true)]
  [string]$FinanceTenantId,

  [Parameter(Mandatory = $true)]
  [string]$OrganizationId,

  [Parameter(Mandatory = $true)]
  [string]$FinancialYearId,

  [Parameter(Mandatory = $true)]
  [string]$PartyId,

  [Parameter(Mandatory = $true)]
  [string]$OriginalSalesInvoiceId,

  [Parameter(Mandatory = $true)]
  [string]$OriginalSalesInvoiceNumber,

  [Parameter(Mandatory = $true)]
  [string]$PartyControlAccountId,

  [Parameter(Mandatory = $true)]
  [string]$RevenueAccountId,

  [Parameter(Mandatory = $true)]
  [string]$OutputTaxAccountId,

  [string]$ApiBaseUrl = "http://127.0.0.1:8787",

  [string]$AuthorizationToken = "",

  [switch]$SkipPosting
)

$ErrorActionPreference = "Stop"

function Write-Step {
  param([string]$Message)
  Write-Host ""
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-FinanceApi {
  param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("GET", "POST", "PUT", "OPTIONS")]
    [string]$Method,

    [Parameter(Mandatory = $true)]
    [string]$Path,

    [object]$Body = $null
  )

  $headers = @{
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-organization-id" = $OrganizationId
    "Content-Type" = "application/json"
  }

  if ($AuthorizationToken.Trim()) {
    $headers["Authorization"] = "Bearer $AuthorizationToken"
  }

  $uri = "$ApiBaseUrl$Path"

  try {
    if ($null -eq $Body) {
      return Invoke-RestMethod `
        -Method $Method `
        -Uri $uri `
        -Headers $headers
    }

    return Invoke-RestMethod `
      -Method $Method `
      -Uri $uri `
      -Headers $headers `
      -Body ($Body | ConvertTo-Json -Depth 20)
  }
  catch {
    Write-Host "Request failed: $Method $uri" -ForegroundColor Red

    if ($_.ErrorDetails.Message) {
      Write-Host $_.ErrorDetails.Message -ForegroundColor Red
    }
    else {
      Write-Host $_.Exception.Message -ForegroundColor Red
    }

    throw
  }
}

function Assert-True {
  param(
    [bool]$Condition,
    [string]$Message
  )

  if (-not $Condition) {
    throw "Assertion failed: $Message"
  }

  Write-Host "PASS: $Message" -ForegroundColor Green
}

function Resolve-Note {
  param([object]$Response)

  if ($null -ne $Response.note) {
    return $Response.note
  }

  if ($null -ne $Response.data.note) {
    return $Response.data.note
  }

  if ($null -ne $Response.data) {
    return $Response.data
  }

  throw "Unable to resolve Tax Note from response."
}

function Resolve-Notes {
  param([object]$Response)

  if ($null -ne $Response.notes) {
    return @($Response.notes)
  }

  if ($null -ne $Response.data.notes) {
    return @($Response.data.notes)
  }

  if ($Response.data -is [System.Array]) {
    return @($Response.data)
  }

  return @()
}

function Resolve-PostingPreview {
  param([object]$Response)

  if ($null -ne $Response.postingPreview) {
    return $Response.postingPreview
  }

  if ($null -ne $Response.data.postingPreview) {
    return $Response.data.postingPreview
  }

  if ($null -ne $Response.data) {
    return $Response.data
  }

  throw "Unable to resolve posting preview from response."
}

function Test-Collection {
  param(
    [string]$Path,
    [string]$Label
  )

  Write-Step "$Label register"
  $response = Invoke-FinanceApi `
    -Method GET `
    -Path "${Path}?organizationId=$OrganizationId&financialYearId=$FinancialYearId"

  $notes = @(Resolve-Notes $response)

  Assert-True `
    -Condition ($notes -is [System.Array]) `
    -Message "$Label register returned a collection"

  Write-Host "$Label register count: $($notes.Count)"
}

function New-TaxNote {
  param(
    [ValidateSet("TAX_DEBIT_NOTE", "TAX_CREDIT_NOTE")]
    [string]$TaxNoteType,

    [string]$Path
  )

  $isDebit = $TaxNoteType -eq "TAX_DEBIT_NOTE"

  $originalTaxable = 1000.00
  $originalTax = 180.00
  $originalGross = 1180.00

  if ($isDebit) {
    $revisedTaxable = 1100.00
    $revisedTax = 198.00
    $revisedGross = 1298.00
  }
  else {
    $revisedTaxable = 900.00
    $revisedTax = 162.00
    $revisedGross = 1062.00
  }

  $body = @{
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    taxNoteDate = (Get-Date).ToString("yyyy-MM-dd")
    originalDocumentType = "SALES_INVOICE"
    originalDocumentId = $OriginalSalesInvoiceId
    originalDocumentNumber = $OriginalSalesInvoiceNumber
    originalDocumentDate = (Get-Date).ToString("yyyy-MM-dd")
    partyId = $PartyId
    statutoryReasonCode = if ($isDebit) { "VALUE_INCREASE" } else { "VALUE_REDUCTION" }
    statutoryReasonDescription = if ($isDebit) {
      "Contract value increased after invoice."
    }
    else {
      "Commercial value reduced after invoice."
    }
    narration = if ($isDebit) {
      "Automated Tax Debit Note contract test"
    }
    else {
      "Automated Tax Credit Note contract test"
    }
    jurisdictionCode = "IN"
    taxRegimeCode = "GST"
    placeOfSupplyCode = "36"
    supplyType = "INTRA_STATE"
    currencyCode = "INR"
    legislativeVersionId = "TEST_LEGISLATIVE_VERSION"
    determinationSnapshotId = "TEST_DETERMINATION_SNAPSHOT"
    returnPeriodCode = (Get-Date).ToString("yyyy-MM")
    lines = @(
      @{
        originalDocumentLineId = "TEST_ORIGINAL_LINE"
        itemType = "SERVICE"
        description = "Professional consultancy service adjustment"
        classificationSystem = "SAC"
        classificationId = "TEST_SAC_998311"
        classificationCode = "998311"
        classificationDescription = "Management consulting services"
        quantity = 1
        unitCode = "NOS"
        originalUnitRate = $originalTaxable
        revisedUnitRate = $revisedTaxable
        originalTaxableAmount = $originalTaxable
        revisedTaxableAmount = $revisedTaxable
        originalTaxRate = 18
        revisedTaxRate = 18
        originalTaxAmount = $originalTax
        revisedTaxAmount = $revisedTax
        originalGrossAmount = $originalGross
        revisedGrossAmount = $revisedGross
        taxTreatmentCode = "STANDARD"
        taxProfileId = "TEST_GST_18"
        reverseChargeApplicable = $false
        cessApplicable = $false
        revenueOrExpenseAccountId = $RevenueAccountId
        partyControlAccountId = $PartyControlAccountId
        igstAccountId = $OutputTaxAccountId
        legislativeVersionId = "TEST_LEGISLATIVE_VERSION"
        determinationSnapshotId = "TEST_DETERMINATION_SNAPSHOT"
        reportingMappingId = "TEST_REPORTING_MAPPING"
        taxComponents = @(
          @{
            componentCode = "IGST"
            originalRate = 18
            revisedRate = 18
            originalAmount = $originalTax
            revisedAmount = $revisedTax
            taxAccountId = $OutputTaxAccountId
          }
        )
      }
    )
  }

  Write-Step "Create $TaxNoteType"

  $response = Invoke-FinanceApi `
    -Method POST `
    -Path $Path `
    -Body $body

  $note = Resolve-Note $response

  Assert-True `
    -Condition ($note.taxNoteType -eq $TaxNoteType) `
    -Message "Created document type is $TaxNoteType"

  Assert-True `
    -Condition ($note.status -eq "DRAFT") `
    -Message "Created Tax Note is DRAFT"

  Assert-True `
    -Condition ($note.originalDocumentId -eq $OriginalSalesInvoiceId) `
    -Message "Original Sales Invoice linkage persisted"

  return $note
}

function Test-Lifecycle {
  param(
    [string]$Path,
    [object]$CreatedNote,
    [string]$Label
  )

  $id = $CreatedNote.id

  Write-Step "$Label detail"
  $detail = Resolve-Note (
    Invoke-FinanceApi `
      -Method GET `
      -Path "${Path}/${id}?organizationId=$OrganizationId"
  )

  Assert-True `
    -Condition ($detail.id -eq $id) `
    -Message "$Label detail returned the correct document"

  Write-Step "$Label validation calculation"
  $validationResponse = Invoke-FinanceApi `
    -Method GET `
    -Path "${Path}/${id}/validation?organizationId=$OrganizationId"

  $validation = if ($null -ne $validationResponse.validation) {
    $validationResponse.validation
  }
  elseif ($null -ne $validationResponse.data.validation) {
    $validationResponse.data.validation
  }
  else {
    $validationResponse.data
  }

  Assert-True `
    -Condition ($validation.isValid -eq $true) `
    -Message "$Label validation is valid"

  Write-Step "Validate $Label"
  $validated = Resolve-Note (
    Invoke-FinanceApi `
      -Method POST `
      -Path "${Path}/${id}/validate" `
      -Body @{
        organizationId = $OrganizationId
      }
  )

  Assert-True `
    -Condition ($validated.status -eq "VALIDATED") `
    -Message "$Label moved to VALIDATED"

  Write-Step "Approve $Label"
  $approved = Resolve-Note (
    Invoke-FinanceApi `
      -Method POST `
      -Path "${Path}/${id}/approve" `
      -Body @{
        organizationId = $OrganizationId
      }
  )

  Assert-True `
    -Condition ($approved.status -eq "APPROVED") `
    -Message "$Label moved to APPROVED"

  Write-Step "$Label posting preview"
  $preview = Resolve-PostingPreview (
    Invoke-FinanceApi `
      -Method GET `
      -Path "${Path}/${id}/posting-preview?organizationId=$OrganizationId"
  )

  Assert-True `
    -Condition ([math]::Abs([double]$preview.difference) -lt 0.01) `
    -Message "$Label posting preview is balanced"

  Write-Host "Debit: $($preview.totalDebit)"
  Write-Host "Credit: $($preview.totalCredit)"

  if (-not $SkipPosting) {
    Write-Step "Post $Label"
    $posted = Resolve-Note (
      Invoke-FinanceApi `
        -Method POST `
        -Path "${Path}/${id}/post" `
        -Body @{
          organizationId = $OrganizationId
        }
    )

    Assert-True `
      -Condition ($posted.status -eq "POSTED") `
      -Message "$Label moved to POSTED"

    Assert-True `
      -Condition (-not [string]::IsNullOrWhiteSpace($posted.postingRequestId)) `
      -Message "$Label retained Posting Engine request ID"

    Write-Step "$Label reporting readiness"
    $readinessResponse = Invoke-FinanceApi `
      -Method GET `
      -Path "${Path}/${id}/reporting-readiness?organizationId=$OrganizationId"

    $readiness = if ($null -ne $readinessResponse.readiness) {
      $readinessResponse.readiness
    }
    elseif ($null -ne $readinessResponse.data.readiness) {
      $readinessResponse.data.readiness
    }
    else {
      $readinessResponse.data
    }

    Write-Host ($readiness | ConvertTo-Json -Depth 10)
  }

  Write-Step "$Label events"
  $eventsResponse = Invoke-FinanceApi `
    -Method GET `
    -Path "${Path}/${id}/events?organizationId=$OrganizationId"

  $events = @(
    if ($null -ne $eventsResponse.events) {
      $eventsResponse.events
    }
    elseif ($null -ne $eventsResponse.data.events) {
      $eventsResponse.data.events
    }
  )

  Assert-True `
    -Condition ($events.Count -ge 3) `
    -Message "$Label lifecycle events were persisted"

  return $id
}

Write-Host "AllianceOS Finance v2 Tax Note Backend Contract Test" -ForegroundColor Yellow
Write-Host "API: $ApiBaseUrl"

Test-Collection `
  -Path "/finance/tax-debit-notes" `
  -Label "Tax Debit Note"

Test-Collection `
  -Path "/finance/tax-credit-notes" `
  -Label "Tax Credit Note"

$debit = New-TaxNote `
  -TaxNoteType "TAX_DEBIT_NOTE" `
  -Path "/finance/tax-debit-notes"

$credit = New-TaxNote `
  -TaxNoteType "TAX_CREDIT_NOTE" `
  -Path "/finance/tax-credit-notes"

$debitId = Test-Lifecycle `
  -Path "/finance/tax-debit-notes" `
  -CreatedNote $debit `
  -Label "Tax Debit Note"

$creditId = Test-Lifecycle `
  -Path "/finance/tax-credit-notes" `
  -CreatedNote $credit `
  -Label "Tax Credit Note"

Write-Host ""
Write-Host "All requested contract checks completed." -ForegroundColor Green
Write-Host "Tax Debit Note ID: $debitId"
Write-Host "Tax Credit Note ID: $creditId"
