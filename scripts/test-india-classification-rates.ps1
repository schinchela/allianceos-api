param(
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-rate-test"
)

$ErrorActionPreference = "Stop"

$headers = @{
  "x-tenant-id" = $TenantId
  "x-user-id" = $UserId
  "Content-Type" = "application/json"
}

function Assert-True {
  param(
    [bool]$Condition,
    [string]$Message
  )

  if (-not $Condition) {
    throw "Assertion failed: $Message"
  }

  Write-Host "PASS: $Message"
}

function Invoke-Request {
  param(
    [ValidateSet("GET", "POST")]
    [string]$Method,
    [string]$Uri,
    [string]$Body = ""
  )

  try {
    if ($Method -eq "GET") {
      return Invoke-RestMethod `
        -Method Get `
        -Uri $Uri `
        -Headers $headers
    }

    return Invoke-RestMethod `
      -Method Post `
      -Uri $Uri `
      -Headers $headers `
      -Body $Body
  }
  catch {
    Write-Host "Request failed: $Method $Uri"
    if (
      $_.ErrorDetails -and
      $_.ErrorDetails.Message
    ) {
      Write-Host $_.ErrorDetails.Message
    }

    throw
  }
}

$random = Get-Random -Minimum 10000000 -Maximum 99999999
$leafCode = "$random"
$headingCode = $leafCode.Substring(0, 4)
$datasetId = "rate-smoke-$([guid]::NewGuid().ToString('N'))"
$today = Get-Date -Format "yyyy-MM-dd"

$dataset = @{
  datasetId = $datasetId
  sourceAuthority = "AllianceOS Local Rate Test"
  sourceDocumentName = "Non-statutory GST rate contract fixture"
  sourceVersion = "rate-smoke-$today"
  lawVersion = "2017"
  effectiveFrom = $today
  metadata = @{
    testData = $true
    statutoryData = $false
  }
  records = @(
    @{
      classificationSystem = "HSN"
      classificationCode = $headingCode
      matchScope = "HEADING"
      rateEntryType = "STANDARD"
      taxability = "TAXABLE"
      totalGstRate = 18
      cgstRate = 9
      sgstRate = 9
      igstRate = 18
      notificationNumber = "TEST-RATE-001"
      notificationSerialNumber = "1"
      notificationEntryDescription = "Inherited heading rate"
      explanation = "Non-statutory local test rate"
    },
    @{
      classificationSystem = "HSN"
      classificationCode = $leafCode
      matchScope = "EXACT"
      rateEntryType = "CONCESSIONAL"
      taxability = "TAXABLE"
      totalGstRate = 12
      cgstRate = 6
      sgstRate = 6
      igstRate = 12
      notificationNumber = "TEST-RATE-002"
      notificationSerialNumber = "2"
      notificationEntryDescription = "Exact leaf rate"
      explanation = "Non-statutory local test rate"
    },
    @{
      classificationSystem = "HSN"
      classificationCode = $leafCode
      matchScope = "EXACT"
      rateEntryType = "SPECIAL"
      taxability = "TAXABLE"
      totalGstRate = 5
      cgstRate = 2.5
      sgstRate = 2.5
      igstRate = 5
      notificationNumber = "TEST-RATE-003"
      notificationSerialNumber = "3"
      notificationEntryDescription = "Conditional leaf rate"
      conditionExpression = @{
        testCondition = "SPECIAL_USE"
      }
      explanation = "Conditional non-statutory local test rate"
    }
  )
}

$body = @{
  activate = $false
  chunkSize = 100
  dataset = $dataset
} | ConvertTo-Json -Depth 30

Write-Host ""
Write-Host "AllianceOS India GST Classification Rate Contract Test"
Write-Host "API: $ApiBase"
Write-Host "Dataset: $datasetId"
Write-Host "Leaf HSN: $leafCode"
Write-Host ""

Write-Host "==> Rate import preview"
$previewResponse = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classification-rates/import-preview" `
  -Body $body

$preview = $previewResponse.data.preview

Assert-True `
  -Condition ($preview.valid -eq $true) `
  -Message "Rate import preview is valid"

Assert-True `
  -Condition ($preview.acceptedRecordCount -eq 3) `
  -Message "All three rate records were accepted"

Write-Host ""
Write-Host "==> Execute DRAFT rate import"
$importResponse = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classification-rates/import" `
  -Body $body

$result = $importResponse.data.result
$batchId = $result.batchId

Assert-True `
  -Condition ($result.importedRecordCount -eq 3) `
  -Message "All three rate records were imported"

Assert-True `
  -Condition ($result.activated -eq $false) `
  -Message "Rate batch remained DRAFT"

Write-Host ""
Write-Host "==> DRAFT rate search"
$draftSearch = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classification-rates?classificationSystem=HSN&classificationCode=$leafCode&activeOnly=false&transactionDate=$today"

$draftRates = @($draftSearch.data.items)

Assert-True `
  -Condition ($draftRates.Count -eq 2) `
  -Message "Both exact DRAFT rate entries are searchable"

$exactDraft = $draftRates |
  Where-Object {
    $_.notificationNumber -eq "TEST-RATE-002"
  } |
  Select-Object -First 1

Assert-True `
  -Condition ($null -ne $exactDraft) `
  -Message "Exact DRAFT rate entry was returned"

Write-Host ""
Write-Host "==> DRAFT rate detail"
$detailResponse = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classification-rates/$($exactDraft.id)"

$detail = $detailResponse.data.rate

Assert-True `
  -Condition ($detail.importBatchId -eq $batchId) `
  -Message "Rate detail retained import-batch provenance"

Write-Host ""
Write-Host "==> Activate rate batch"
$activationResponse = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$batchId/activate-rates" `
  -Body "{}"

$activatedBatch = $activationResponse.data.batch

Assert-True `
  -Condition ($null -ne $activatedBatch.activatedAt) `
  -Message "Rate batch activation timestamp was persisted"

Write-Host ""
Write-Host "==> Active resolution excluding conditional rates"
$resolutionResponse = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classification-rates/resolve?classificationSystem=HSN&classificationCode=$leafCode&transactionDate=$today&includeConditional=false"

$resolution = $resolutionResponse.data.resolution

Assert-True `
  -Condition ($resolution.matched -eq $true) `
  -Message "Active rate resolution returned matches"

Assert-True `
  -Condition (@($resolution.exactMatches).Count -eq 1) `
  -Message "Conditional exact rate was excluded"

Assert-True `
  -Condition (@($resolution.inheritedMatches).Count -eq 1) `
  -Message "Inherited heading rate was returned"

Assert-True `
  -Condition ($resolution.exactMatches[0].totalGstRate -eq 12) `
  -Message "Exact 12 percent rate was resolved"

Assert-True `
  -Condition ($resolution.inheritedMatches[0].totalGstRate -eq 18) `
  -Message "Inherited 18 percent heading rate was resolved"

Write-Host ""
Write-Host "==> Active resolution including conditional rates"
$conditionalResolutionResponse = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classification-rates/resolve?classificationSystem=HSN&classificationCode=$leafCode&transactionDate=$today&includeConditional=true"

$conditionalResolution =
  $conditionalResolutionResponse.data.resolution

Assert-True `
  -Condition (@($conditionalResolution.exactMatches).Count -eq 2) `
  -Message "Conditional exact rate is visible when requested"

Write-Host ""
Write-Host "All requested rate contract checks completed."
Write-Host "Rate Batch ID: $batchId"
Write-Host "Exact Rate ID: $($exactDraft.id)"
Write-Host "Generated HSN Code: $leafCode"
Write-Host ""
Write-Host "All test rates are non-statutory local fixtures."
