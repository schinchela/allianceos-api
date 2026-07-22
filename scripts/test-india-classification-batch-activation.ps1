param(
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-activation-test"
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

$random = Get-Random -Minimum 100000 -Maximum 999999
$leafCode = "$random"
$parent5 = $leafCode.Substring(0, 5)
$parent4 = $leafCode.Substring(0, 4)
$datasetId = "activation-smoke-$([guid]::NewGuid().ToString('N'))"
$today = Get-Date -Format "yyyy-MM-dd"

$dataset = @{
  datasetId = $datasetId
  classificationSystem = "SAC"
  sourceAuthority = "AllianceOS Activation Test"
  sourceDocumentName = "Non-statutory activation contract fixture"
  sourceVersion = "activation-$today"
  lawVersion = "2017"
  effectiveFrom = $today
  metadata = @{
    testData = $true
    statutoryData = $false
  }
  records = @(
    @{
      code = $parent4
      description = "Activation test group"
    },
    @{
      code = $parent5
      description = "Activation test class"
    },
    @{
      code = $leafCode
      description = "Activation test detailed service"
    }
  )
}

$body = @{
  activate = $false
  chunkSize = 100
  dataset = $dataset
} | ConvertTo-Json -Depth 20

Write-Host ""
Write-Host "==> Create validated DRAFT batch"

$importResponse = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classifications/import" `
  -Body $body

$result = $importResponse.data.result
$batchId = $result.batchId

Assert-True `
  -Condition ($result.activated -eq $false) `
  -Message "Imported batch starts as DRAFT"

Write-Host ""
Write-Host "==> Batch register"

$registerResponse = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/import-batches?datasetType=SAC&limit=100"

$batch = @($registerResponse.data.items) |
  Where-Object {
    $_.id -eq $batchId
  } |
  Select-Object -First 1

Assert-True `
  -Condition ($null -ne $batch) `
  -Message "Imported batch appears in the batch register"

Write-Host ""
Write-Host "==> Activate batch"

$activationResponse = Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$batchId/activate" `
  -Body "{}"

$activatedBatch = $activationResponse.data.batch

Assert-True `
  -Condition ($null -ne $activatedBatch.activatedAt) `
  -Message "Batch activation timestamp was persisted"

Write-Host ""
Write-Host "==> Active search"

$searchResponse = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classifications?classificationSystem=SAC&query=$leafCode&activeOnly=true&transactionDate=$today"

$leaf = @($searchResponse.data.items) |
  Where-Object {
    $_.normalizedCode -eq $leafCode
  } |
  Select-Object -First 1

Assert-True `
  -Condition ($null -ne $leaf) `
  -Message "Activated classification appears in active-only search"

Assert-True `
  -Condition ($leaf.status -eq "ACTIVE") `
  -Message "Activated classification status is ACTIVE"

Write-Host ""
Write-Host "==> Effective-code resolution"

$resolveResponse = Invoke-Request `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classifications/resolve?classificationSystem=SAC&code=$leafCode&transactionDate=$today"

$resolved =
  $resolveResponse.data.classification

Assert-True `
  -Condition ($resolved.id -eq $leaf.id) `
  -Message "Effective-code resolution returned the activated classification"

Write-Host ""
Write-Host "All requested activation checks completed."
Write-Host "Batch ID: $batchId"
Write-Host "Classification ID: $($leaf.id)"
Write-Host "Generated SAC code: $leafCode"
Write-Host ""
Write-Host "This remains non-statutory local test data."
