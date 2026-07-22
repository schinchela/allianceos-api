param(
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-rate-review-test"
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

function New-RateDatasetBody {
  param(
    [string]$DatasetId,
    [string]$Code,
    [string]$EffectiveFrom,
    [double]$Rate,
    [string]$NotificationNumber
  )

  $halfRate = $Rate / 2

  $dataset = @{
    datasetId = $DatasetId
    sourceAuthority = "AllianceOS Local Review Test"
    sourceDocumentName = "Non-statutory rate review fixture"
    sourceVersion = $DatasetId
    lawVersion = "2017"
    effectiveFrom = $EffectiveFrom
    metadata = @{
      testData = $true
      statutoryData = $false
    }
    records = @(
      @{
        classificationSystem = "HSN"
        classificationCode = $Code
        matchScope = "EXACT"
        rateEntryType = "STANDARD"
        taxability = "TAXABLE"
        totalGstRate = $Rate
        cgstRate = $halfRate
        sgstRate = $halfRate
        igstRate = $Rate
        notificationNumber = $NotificationNumber
        notificationSerialNumber = "1"
        notificationEntryDescription = "Non-statutory review test rate"
      }
    )
  }

  return @{
    activate = $false
    chunkSize = 100
    dataset = $dataset
  } | ConvertTo-Json -Depth 30
}

$random = Get-Random -Minimum 10000000 -Maximum 99999999
$code = "$random"
$oldDate = "2026-01-01"
$newDate = "2026-07-01"

$oldBody = New-RateDatasetBody `
  -DatasetId "rate-review-old-$([guid]::NewGuid().ToString('N'))" `
  -Code $code `
  -EffectiveFrom $oldDate `
  -Rate 18 `
  -NotificationNumber "TEST-OLD-RATE"

$newBody = New-RateDatasetBody `
  -DatasetId "rate-review-new-$([guid]::NewGuid().ToString('N'))" `
  -Code $code `
  -EffectiveFrom $newDate `
  -Rate 12 `
  -NotificationNumber "TEST-NEW-RATE"

Write-Host ""
Write-Host "==> Import and activate older rate batch"

$oldImport = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classification-rates/import" `
  -Body $oldBody

$oldBatchId =
  $oldImport.data.result.batchId

Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$oldBatchId/activate-rates" `
  -Body "{}" |
  Out-Null

Write-Host ""
Write-Host "==> Import newer DRAFT rate batch"

$newImport = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classification-rates/import" `
  -Body $newBody

$newBatchId =
  $newImport.data.result.batchId

Write-Host ""
Write-Host "==> Review newer batch"

$review = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/import-batches/$newBatchId/rate-review"

Assert-True `
  -Condition ($review.data.summary.totalRateCount -eq 1) `
  -Message "Review summary reports one rate"

Assert-True `
  -Condition ($review.data.summary.byStatus.DRAFT -eq 1) `
  -Message "Review summary reports DRAFT status"

Assert-True `
  -Condition (@($review.data.sampleRates).Count -eq 1) `
  -Message "Review response includes a sample rate"

Assert-True `
  -Condition ($null -ne $review.data.validationReport) `
  -Message "Review response includes the validation report"

Write-Host ""
Write-Host "==> Activate newer batch and supersede older batch"

$activationBody = @{
  supersedeBatchId = $oldBatchId
} | ConvertTo-Json

$activation = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$newBatchId/activate-rates" `
  -Body $activationBody

Assert-True `
  -Condition ($null -ne $activation.data.batch.activatedAt) `
  -Message "Newer rate batch was activated"

Write-Host ""
Write-Host "==> Verify new rate resolution"

$resolution = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classification-rates/resolve?classificationSystem=HSN&classificationCode=$code&transactionDate=$newDate"

Assert-True `
  -Condition ($resolution.data.resolution.matched -eq $true) `
  -Message "New rate resolves after activation"

Assert-True `
  -Condition ($resolution.data.resolution.exactMatches[0].totalGstRate -eq 12) `
  -Message "New 12 percent rate is effective"

Write-Host ""
Write-Host "==> Verify older rates were superseded"

$oldRates = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classification-rates?importBatchId=$oldBatchId&activeOnly=false"

Assert-True `
  -Condition ($oldRates.data.items[0].status -eq "SUPERSEDED") `
  -Message "Older rate was marked SUPERSEDED"

Assert-True `
  -Condition ($oldRates.data.items[0].effectiveTo -eq "2026-06-30") `
  -Message "Older rate effective period was closed"

Write-Host ""
Write-Host "==> Verify older batch status"

$oldBatch = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/import-batches/$oldBatchId"

Assert-True `
  -Condition ($oldBatch.data.batch.validationStatus -eq "SUPERSEDED") `
  -Message "Older batch was marked SUPERSEDED"

Assert-True `
  -Condition ($oldBatch.data.batch.supersededByBatchId -eq $newBatchId) `
  -Message "Older batch links to the newer batch"

Write-Host ""
Write-Host "All requested rate review and supersession checks completed."
Write-Host "Old Batch ID: $oldBatchId"
Write-Host "New Batch ID: $newBatchId"
Write-Host "Generated HSN Code: $code"
Write-Host ""
Write-Host "All test data is non-statutory."
