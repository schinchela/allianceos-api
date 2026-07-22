param(
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-test-user"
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

function Invoke-AllianceRequest {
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

$random = Get-Random -Minimum 100 -Maximum 999
$groupCode = "99$($random.ToString().Substring(0, 2))"
$classCode = "$groupCode$($random.ToString().Substring(2, 1))"
$leafCode = "$classCode$(Get-Random -Minimum 0 -Maximum 10)"
$datasetId = "allianceos-sac-smoke-$([guid]::NewGuid().ToString('N'))"
$today = Get-Date -Format "yyyy-MM-dd"

$dataset = @{
  datasetId = $datasetId
  classificationSystem = "SAC"
  sourceAuthority = "AllianceOS Local Test Fixture"
  sourceDocumentName = "Non-statutory SAC Import Contract Test"
  sourceDocumentReference = "LOCAL-SMOKE-ONLY"
  sourceVersion = "smoke-$today"
  lawVersion = "2017"
  effectiveFrom = $today
  metadata = @{
    testData = $true
    statutoryData = $false
    purpose = "Local import contract verification"
  }
  records = @(
    @{
      code = "99"
      description = "AllianceOS local test service chapter"
      metadata = @{
        testData = $true
      }
    },
    @{
      code = $groupCode
      description = "AllianceOS local test service group"
      metadata = @{
        testData = $true
      }
    },
    @{
      code = $classCode
      description = "AllianceOS local test service class"
      metadata = @{
        testData = $true
      }
    },
    @{
      code = $leafCode
      description = "AllianceOS local test detailed service code"
      keywords = @(
        "allianceos",
        "local test",
        "non statutory"
      )
      metadata = @{
        testData = $true
      }
    }
  )
}

$body = @{
  activate = $false
  chunkSize = 100
  dataset = $dataset
} | ConvertTo-Json -Depth 20

Write-Host ""
Write-Host "AllianceOS India HSN/SAC Import Contract Test"
Write-Host "API: $ApiBase"
Write-Host "Dataset: $datasetId"
Write-Host "Generated SAC leaf: $leafCode"
Write-Host ""

Write-Host "==> Import preview"
$previewResponse = Invoke-AllianceRequest `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classifications/import-preview" `
  -Body $body

$preview = $previewResponse.data.preview

Assert-True `
  -Condition ($preview.valid -eq $true) `
  -Message "Import preview is valid"

Assert-True `
  -Condition ($preview.acceptedRecordCount -eq 4) `
  -Message "All four hierarchy records were accepted"

Assert-True `
  -Condition ($preview.rejectedRecordCount -eq 0) `
  -Message "No hierarchy records were rejected"

Write-Host ""
Write-Host "==> Execute DRAFT import"
$importResponse = Invoke-AllianceRequest `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/india/classifications/import" `
  -Body $body

$result = $importResponse.data.result
$batchId = $result.batchId

Assert-True `
  -Condition ($result.importedRecordCount -eq 4) `
  -Message "All four hierarchy records were imported"

Assert-True `
  -Condition ($result.activated -eq $false) `
  -Message "Smoke classifications remained DRAFT"

Assert-True `
  -Condition (-not [string]::IsNullOrWhiteSpace($batchId)) `
  -Message "Import batch ID was returned"

Write-Host ""
Write-Host "==> Import-batch status"
$batchResponse = Invoke-AllianceRequest `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/import-batches/$batchId"

$batch = $batchResponse.data.batch

Assert-True `
  -Condition ($batch.id -eq $batchId) `
  -Message "Import batch detail returned the correct batch"

Assert-True `
  -Condition ($batch.importedRecordCount -eq 4) `
  -Message "Import batch persisted the imported count"

Assert-True `
  -Condition ($null -eq $batch.activatedAt) `
  -Message "Import batch was not activated"

Write-Host ""
Write-Host "==> Search including DRAFT records"
$searchUri = "$ApiBase/finance/legislative/classifications?classificationSystem=SAC&query=$leafCode&activeOnly=false&limit=20"
$searchResponse = Invoke-AllianceRequest `
  -Method GET `
  -Uri $searchUri

$items = @($searchResponse.data.items)
$leaf = $items |
  Where-Object {
    $_.normalizedCode -eq $leafCode
  } |
  Select-Object -First 1

Assert-True `
  -Condition ($null -ne $leaf) `
  -Message "Imported leaf classification is searchable with activeOnly=false"

Assert-True `
  -Condition ($leaf.status -eq "DRAFT") `
  -Message "Imported leaf classification status is DRAFT"

Assert-True `
  -Condition ($leaf.hierarchyLevel -eq "CODE") `
  -Message "Six-digit SAC was classified as a detailed CODE"

Assert-True `
  -Condition ($leaf.parentCode -eq $classCode) `
  -Message "Detailed SAC parent code was persisted"

Write-Host ""
Write-Host "==> Classification detail"
$detailResponse = Invoke-AllianceRequest `
  -Method GET `
  -Uri "$ApiBase/finance/legislative/classifications/$($leaf.id)"

$detail = $detailResponse.data.classification

Assert-True `
  -Condition ($detail.id -eq $leaf.id) `
  -Message "Classification detail returned the correct record"

Assert-True `
  -Condition ($detail.importBatchId -eq $batchId) `
  -Message "Classification retained import-batch provenance"

Assert-True `
  -Condition ($detail.metadata.testData -eq $true) `
  -Message "Test-data marker was retained"

Write-Host ""
Write-Host "==> Active-only visibility"
$activeSearchUri = "$ApiBase/finance/legislative/classifications?classificationSystem=SAC&query=$leafCode&activeOnly=true&limit=20"
$activeSearchResponse = Invoke-AllianceRequest `
  -Method GET `
  -Uri $activeSearchUri

$activeItems = @($activeSearchResponse.data.items)
$activeLeaf = $activeItems |
  Where-Object {
    $_.normalizedCode -eq $leafCode
  } |
  Select-Object -First 1

Assert-True `
  -Condition ($null -eq $activeLeaf) `
  -Message "DRAFT classification is excluded from active-only search"

Write-Host ""
Write-Host "All requested import contract checks completed."
Write-Host "Import Batch ID: $batchId"
Write-Host "Leaf Classification ID: $($leaf.id)"
Write-Host "Generated SAC Code: $leafCode"
Write-Host ""
Write-Host "This dataset is local smoke-test data and is not statutory catalogue data."
