param(
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-determination-test"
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

$random =
  Get-Random `
    -Minimum 10000000 `
    -Maximum 99999999

$leafCode = "$random"
$headingCode =
  $leafCode.Substring(0, 4)

$today =
  Get-Date -Format "yyyy-MM-dd"

$classificationDataset = @{
  datasetId =
    "determination-classification-$([guid]::NewGuid().ToString('N'))"
  classificationSystem = "HSN"
  sourceAuthority =
    "AllianceOS Determination Test"
  sourceDocumentName =
    "Non-statutory determination classification fixture"
  sourceVersion =
    "determination-$today"
  lawVersion = "2017"
  effectiveFrom = $today
  metadata = @{
    testData = $true
    statutoryData = $false
  }
  records = @(
    @{
      code = $headingCode
      description =
        "Determination test heading"
    },
    @{
      code = $leafCode
      description =
        "Determination test tariff item"
    }
  )
}

$classificationBody = @{
  activate = $false
  chunkSize = 100
  dataset = $classificationDataset
} | ConvertTo-Json -Depth 30

Write-Host ""
Write-Host "==> Import and activate test classification"

$classificationImport =
  Invoke-Request `
    -Method POST `
    -Uri "$ApiBase/finance/legislative/india/classifications/import" `
    -Body $classificationBody

$classificationBatchId =
  $classificationImport.data.result.batchId

Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$classificationBatchId/activate" `
  -Body "{}" |
  Out-Null

$rateDataset = @{
  datasetId =
    "determination-rates-$([guid]::NewGuid().ToString('N'))"
  sourceAuthority =
    "AllianceOS Determination Test"
  sourceDocumentName =
    "Non-statutory determination rate fixture"
  sourceVersion =
    "determination-$today"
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
      notificationNumber =
        "TEST-DETERMINE-001"
      notificationSerialNumber = "1"
      notificationEntryDescription =
        "Inherited determination rate"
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
      notificationNumber =
        "TEST-DETERMINE-002"
      notificationSerialNumber = "2"
      notificationEntryDescription =
        "Exact determination rate"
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
      reverseChargeApplicable = $true
      notificationNumber =
        "TEST-DETERMINE-003"
      notificationSerialNumber = "3"
      notificationEntryDescription =
        "Conditional reverse-charge rate"
      requiredConditions = @{
        recipientCategory =
          "SPECIFIED_RECIPIENT"
      }
    }
  )
}

$rateBody = @{
  activate = $false
  chunkSize = 100
  dataset = $rateDataset
} | ConvertTo-Json -Depth 30

Write-Host ""
Write-Host "==> Import and activate test rates"

$rateImport =
  Invoke-Request `
    -Method POST `
    -Uri "$ApiBase/finance/legislative/india/classification-rates/import" `
    -Body $rateBody

$rateBatchId =
  $rateImport.data.result.batchId

Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$rateBatchId/activate-rates" `
  -Body "{}" |
  Out-Null

Write-Host ""
Write-Host "==> Exact forward-charge determination"

$exactRequest = @{
  classificationSystem = "HSN"
  classificationCode = $leafCode
  transactionDate = $today
  reverseChargeContext =
    "FORWARD_CHARGE"
  includeConditionalRates = $false
} | ConvertTo-Json -Depth 20

$exactResponse =
  Invoke-Request `
    -Method POST `
    -Uri "$ApiBase/finance/legislative/india/gst/determine" `
    -Body $exactRequest

$exact =
  $exactResponse.data.determination

Assert-True `
  -Condition ($exact.success -eq $true) `
  -Message "Exact forward-charge determination succeeded"

Assert-True `
  -Condition ($exact.selectedTreatment.totalGstRate -eq 12) `
  -Message "Exact 12 percent treatment was selected"

Assert-True `
  -Condition ($exact.selectedTreatment.matchType -eq "EXACT") `
  -Message "Exact classification rate outranked inherited rate"

Assert-True `
  -Condition ($exact.selectedTreatment.notificationNumber -eq "TEST-DETERMINE-002") `
  -Message "Notification provenance was retained"

Assert-True `
  -Condition ($null -ne $exact.snapshot) `
  -Message "Snapshot-ready determination was generated"

Assert-True `
  -Condition ($exact.snapshot.resolvedClassificationCode -eq $leafCode) `
  -Message "Snapshot retained resolved classification"

Write-Host ""
Write-Host "==> Conditional reverse-charge determination"

$conditionalRequest = @{
  classificationSystem = "HSN"
  classificationCode = $leafCode
  transactionDate = $today
  reverseChargeContext =
    "REVERSE_CHARGE"
  includeConditionalRates = $true
  conditionContext = @{
    recipientCategory =
      "SPECIFIED_RECIPIENT"
  }
} | ConvertTo-Json -Depth 20

$conditionalResponse =
  Invoke-Request `
    -Method POST `
    -Uri "$ApiBase/finance/legislative/india/gst/determine" `
    -Body $conditionalRequest

$conditional =
  $conditionalResponse.data.determination

Assert-True `
  -Condition ($conditional.success -eq $true) `
  -Message "Conditional reverse-charge determination succeeded"

Assert-True `
  -Condition ($conditional.selectedTreatment.totalGstRate -eq 5) `
  -Message "Conditional 5 percent treatment was selected"

Assert-True `
  -Condition ($conditional.selectedTreatment.reverseChargeApplicable -eq $true) `
  -Message "Reverse-charge treatment was retained"

Write-Host ""
Write-Host "==> Inherited-rate fallback"

$inheritedCode =
  "$headingCode" + "99"

$inheritedClassificationDataset = @{
  datasetId =
    "determination-inherited-$([guid]::NewGuid().ToString('N'))"
  classificationSystem = "HSN"
  sourceAuthority =
    "AllianceOS Determination Test"
  sourceDocumentName =
    "Non-statutory inherited determination fixture"
  sourceVersion =
    "determination-inherited-$today"
  lawVersion = "2017"
  effectiveFrom = $today
  metadata = @{
    testData = $true
    statutoryData = $false
  }
  records = @(
    @{
      code = $inheritedCode
      description =
        "Inherited-rate test subheading"
    }
  )
}

$inheritedClassificationBody = @{
  activate = $false
  dataset =
    $inheritedClassificationDataset
} | ConvertTo-Json -Depth 20

$inheritedImport =
  Invoke-Request `
    -Method POST `
    -Uri "$ApiBase/finance/legislative/india/classifications/import" `
    -Body $inheritedClassificationBody

$inheritedBatchId =
  $inheritedImport.data.result.batchId

Invoke-Request `
  -Method POST `
  -Uri "$ApiBase/finance/legislative/import-batches/$inheritedBatchId/activate" `
  -Body "{}" |
  Out-Null

$inheritedRequest = @{
  classificationSystem = "HSN"
  classificationCode =
    $inheritedCode
  transactionDate = $today
  reverseChargeContext =
    "FORWARD_CHARGE"
} | ConvertTo-Json -Depth 20

$inheritedResponse =
  Invoke-Request `
    -Method POST `
    -Uri "$ApiBase/finance/legislative/india/gst/determine" `
    -Body $inheritedRequest

$inherited =
  $inheritedResponse.data.determination

Assert-True `
  -Condition ($inherited.success -eq $true) `
  -Message "Inherited-rate determination succeeded"

Assert-True `
  -Condition ($inherited.selectedTreatment.totalGstRate -eq 18) `
  -Message "Inherited 18 percent heading rate was selected"

Assert-True `
  -Condition ($inherited.selectedTreatment.matchType -eq "INHERITED") `
  -Message "Inherited match type was reported"

Write-Host ""
Write-Host "All statutory determination contract checks completed."
Write-Host "Classification Batch ID: $classificationBatchId"
Write-Host "Rate Batch ID: $rateBatchId"
Write-Host "Generated HSN Code: $leafCode"
Write-Host ""
Write-Host "All records are non-statutory local test fixtures."
