param(
  [string]$BaseUrl = "http://127.0.0.1:8787",
  [Parameter(Mandatory = $true)]
  [string]$Token,
  [string]$OperatorId = "local-test-user",
  [string]$OperatorName = "Local GST Operator",
  [string]$OverlayPath = ".\datasets\india-gst-2025-forward-overlay.json",
  [switch]$Activate
)

$ErrorActionPreference = "Stop"
$headers = @{
  Authorization = "Bearer $Token"
  "x-user-id" = $OperatorId
}

$activeResponse = Invoke-RestMethod `
  -Method Get `
  -Uri "$BaseUrl/finance/india-gst-rates/activations/active" `
  -Headers $headers

$active = $activeResponse.data
if (-not $active.activationId) {
  throw "No active India GST activation was found."
}

$allExisting = @()
$offset = 0
$limit = 250
do {
  $pageResponse = Invoke-RestMethod `
    -Method Get `
    -Uri "$BaseUrl/finance/india-gst-rates/rates/search?limit=$limit&offset=$offset" `
    -Headers $headers

  $page = @($pageResponse.data.items)
  $allExisting += $page
  $offset += $page.Count
} while ($page.Count -eq $limit)

$overlay = Get-Content $OverlayPath -Raw | ConvertFrom-Json
$now = [DateTime]::UtcNow.ToString("o")
$activationId = "gstactivation_" + [Guid]::NewGuid().ToString("N")
$candidateId = "gstcandidate_" + [Guid]::NewGuid().ToString("N")

$existingActivationRecords = @()
$sequence = 0
foreach ($item in $allExisting) {
  $sequence++
  $existingActivationRecords += [ordered]@{
    stagingRecordId = "carry_" + $item.sourceRecordId
    idempotencyKey = "CARRY_FORWARD::" + $item.idempotencyKey
    status = "READY_FOR_ACTIVATION"
    automaticActivationAllowed = [bool]$item.automaticActivationAllowed
    quarantineReasons = @()
    sourceDatasetId = "INDIA_GST_2025_FORWARD_BASELINE"
    sourceVersion = "2025.09.22"
    lawVersion = "GST_2025_FORWARD"
    record = [ordered]@{
      classificationSystem = $item.classificationSystem
      classificationCode = $item.classificationCode
      classificationId = $item.classificationId
      matchScope = $item.matchScope
      automaticActivationAllowed = [bool]$item.automaticActivationAllowed
      rateEntryType = $item.rateEntryType
      taxability = $item.taxability
      totalGstRate = [double]$item.totalGstRate
      cgstRate = $item.cgstRate
      sgstRate = $item.sgstRate
      igstRate = $item.igstRate
      utgstRate = $item.utgstRate
      cessRate = $item.cessRate
      cessAmount = $item.cessAmount
      cessUnitCode = $item.cessUnitCode
      reverseChargeApplicable = [bool]$item.reverseChargeApplicable
      reverseChargeCategory = $item.reverseChargeCategory
      inputTaxCreditAllowed = $item.inputTaxCreditAllowed
      scheduleCode = $item.scheduleCode
      scheduleName = $item.scheduleName
      notificationNumber = $item.notificationNumber
      notificationDate = $item.notificationDate
      notificationSerialNumber = $item.notificationSerialNumber
      notificationEntryDescription = $item.notificationEntryDescription
      effectiveFrom = $item.effectiveFrom
      effectiveTo = $item.effectiveTo
      sourceNote = "Carried forward from activation $($active.activationId)."
      metadata = [ordered]@{
        sourceRecordId = $item.sourceRecordId
        carriedForwardFromActivationId = $active.activationId
      }
    }
  }
}

$records = @($existingActivationRecords) + @($overlay.records)
$recordsJson = $records | ConvertTo-Json -Depth 100 -Compress
$sha = [System.Security.Cryptography.SHA256]::Create()
$recordsHash = [BitConverter]::ToString(
  $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($recordsJson))
).Replace("-", "").ToLowerInvariant()

$manifest = [ordered]@{
  activationId = $activationId
  activationStatus = "ACTIVE"
  activatedAt = $now
  activatedBy = [ordered]@{
    operatorId = $OperatorId
    operatorName = $OperatorName
    reason = "Activate India GST 2025-forward baseline."
    reference = "INDIA_GST_2025_FORWARD_BASELINE"
  }
  sourceActivationCandidateId = $candidateId
  sourceReviewQueueId = "INDIA_GST_2025_FORWARD_REVIEW"
  sourceStagingDatasetId = "INDIA_GST_2025_FORWARD_STAGING"
  sourceDatasetId = "INDIA_GST_2025_FORWARD_BASELINE"
  sourceVersion = "2025.09.22"
  lawVersion = "GST_2025_FORWARD"
  effectiveFrom = "2025-09-22"
  recordCount = $records.Count
  automaticallyReadyCount = @($records | Where-Object automaticActivationAllowed).Count
  manuallyApprovedCount = @($records | Where-Object { -not $_.automaticActivationAllowed }).Count
  recordsChecksumSha256 = $recordsHash
  candidateChecksumSha256 = $recordsHash
  supersedesActivationId = $active.activationId
  records = $records
}

$manifestPath = ".\india-gst-2025-forward.activation-manifest.json"
$manifest | ConvertTo-Json -Depth 100 | Set-Content $manifestPath -Encoding UTF8

Write-Host "Existing active records carried forward: $($existingActivationRecords.Count)"
Write-Host "2025-forward overlay records: $($overlay.records.Count)"
Write-Host "Combined activation records: $($records.Count)"
Write-Host "Manifest: $manifestPath"

if (-not $Activate) {
  Write-Host "Dry run complete. Re-run with -Activate after reviewing the manifest."
  exit 0
}

$activateHeaders = @{
  Authorization = "Bearer $Token"
  "x-user-id" = $OperatorId
  "x-confirm-gst-activation" = "ACTIVATE"
  "Content-Type" = "application/json"
}

$response = Invoke-RestMethod `
  -Method Post `
  -Uri "$BaseUrl/finance/india-gst-rates/activations/import" `
  -Headers $activateHeaders `
  -Body ($manifest | ConvertTo-Json -Depth 100 -Compress)

$response | ConvertTo-Json -Depth 20

