param(
  [Parameter(Mandatory = $true)]
  [string]$SourceFile,

  [Parameter(Mandatory = $true)]
  [ValidateSet("HSN", "SAC")]
  [string]$ClassificationSystem,

  [Parameter(Mandatory = $true)]
  [string]$SourceAuthority,

  [Parameter(Mandatory = $true)]
  [string]$SourceDocumentName,

  [Parameter(Mandatory = $true)]
  [string]$SourceVersion,

  [Parameter(Mandatory = $true)]
  [string]$EffectiveFrom,

  [string]$LawVersion = "2017",
  [string]$SourceDocumentReference = "",
  [string]$SourceDocumentDate = "",
  [string]$SourceUrl = "",
  [string]$MappingFile = "",
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-import-user",
  [string]$OutputDirectory = ".\classification-import-output",
  [int]$ChunkSize = 100,
  [switch]$Import,
  [switch]$Activate
)

$ErrorActionPreference = "Stop"

function Write-JsonFile {
  param(
    [string]$Path,
    [object]$Value
  )

  $Value |
    ConvertTo-Json -Depth 100 |
    Set-Content `
      -LiteralPath $Path `
      -Encoding UTF8
}

function Get-ObjectValue {
  param(
    [object]$Object,
    [string]$PropertyName
  )

  $property = $Object.PSObject.Properties |
    Where-Object {
      $_.Name -ieq $PropertyName
    } |
    Select-Object -First 1

  if ($null -eq $property) {
    return $null
  }

  return $property.Value
}

function Convert-SourceBoolean {
  param(
    [object]$Value
  )

  if ($null -eq $Value) {
    return $true
  }

  $text = "$Value".Trim().ToLowerInvariant()

  if (
    $text -in @(
      "false",
      "0",
      "no",
      "n",
      "inactive",
      "disabled",
      "withdrawn"
    )
  ) {
    return $false
  }

  return $true
}

function Convert-KeywordList {
  param(
    [object]$Value
  )

  if ($null -eq $Value) {
    return @()
  }

  return @(
    "$Value" -split "[|;,]" |
      ForEach-Object {
        $_.Trim()
      } |
      Where-Object {
        $_
      } |
      Select-Object -Unique
  )
}

$sourcePath = (
  Resolve-Path `
    -LiteralPath $SourceFile
).Path

$extension = [System.IO.Path]::GetExtension($sourcePath).ToLowerInvariant()

if (
  $extension -notin @(
    ".csv",
    ".json"
  )
) {
  throw "SourceFile must be CSV or JSON."
}

$mapping = [ordered]@{
  code = "code"
  description = "description"
  shortDescription = "shortDescription"
  parentCode = "parentCode"
  hierarchyLevel = "hierarchyLevel"
  sectionCode = "sectionCode"
  chapterCode = "chapterCode"
  headingCode = "headingCode"
  subheadingCode = "subheadingCode"
  tariffItemCode = "tariffItemCode"
  unitOfQuantityCode = "unitOfQuantityCode"
  keywords = "keywords"
  sourceSerialNumber = "sourceSerialNumber"
  sourceNote = "sourceNote"
  effectiveFrom = "effectiveFrom"
  effectiveTo = "effectiveTo"
  active = "active"
}

if ($MappingFile) {
  $mappingPath = (
    Resolve-Path `
      -LiteralPath $MappingFile
  ).Path

  $customMapping = Get-Content `
    -LiteralPath $mappingPath `
    -Raw |
    ConvertFrom-Json

  foreach (
    $property in
    $customMapping.PSObject.Properties
  ) {
    $mapping[$property.Name] =
      "$($property.Value)"
  }
}

if ($extension -eq ".csv") {
  $sourceRows = @(
    Import-Csv `
      -LiteralPath $sourcePath
  )
}
else {
  $jsonSource = Get-Content `
    -LiteralPath $sourcePath `
    -Raw |
    ConvertFrom-Json

  if (
    $jsonSource -is [System.Array]
  ) {
    $sourceRows = @($jsonSource)
  }
  elseif (
    $null -ne
    $jsonSource.PSObject.Properties[
      "records"
    ]
  ) {
    $sourceRows = @(
      $jsonSource.records
    )
  }
  else {
    throw "JSON must be an array or contain a records array."
  }
}

$acceptedRecords =
  New-Object System.Collections.Generic.List[object]

$rejectedRecords =
  New-Object System.Collections.Generic.List[object]

$rowNumber = 0

foreach ($row in $sourceRows) {
  $rowNumber += 1

  $code = Get-ObjectValue `
    -Object $row `
    -PropertyName $mapping.code

  $description = Get-ObjectValue `
    -Object $row `
    -PropertyName $mapping.description

  $rowIssues =
    New-Object System.Collections.Generic.List[object]

  if (
    [string]::IsNullOrWhiteSpace(
      "$code"
    )
  ) {
    $rowIssues.Add(
      [ordered]@{
        severity = "ERROR"
        code = "SOURCE_CODE_REQUIRED"
        message = "Classification code is empty."
        rowNumber = $rowNumber
        field = "code"
      }
    )
  }

  if (
    [string]::IsNullOrWhiteSpace(
      "$description"
    )
  ) {
    $rowIssues.Add(
      [ordered]@{
        severity = "ERROR"
        code = "SOURCE_DESCRIPTION_REQUIRED"
        message = "Classification description is empty."
        rowNumber = $rowNumber
        field = "description"
      }
    )
  }

  if ($rowIssues.Count -gt 0) {
    $rejectedRecords.Add(
      [ordered]@{
        rowNumber = $rowNumber
        raw = $row
        issues = $rowIssues.ToArray()
      }
    )
    continue
  }

  $record = [ordered]@{
    code = "$code".Trim()
    description =
      "$description".Trim()
  }

  foreach (
    $optionalField in @(
      "shortDescription",
      "parentCode",
      "hierarchyLevel",
      "sectionCode",
      "chapterCode",
      "headingCode",
      "subheadingCode",
      "tariffItemCode",
      "unitOfQuantityCode",
      "sourceSerialNumber",
      "sourceNote",
      "effectiveFrom",
      "effectiveTo"
    )
  ) {
    $sourceColumn =
      $mapping[$optionalField]

    if (-not $sourceColumn) {
      continue
    }

    $value = Get-ObjectValue `
      -Object $row `
      -PropertyName $sourceColumn

    if (
      -not
      [string]::IsNullOrWhiteSpace(
        "$value"
      )
    ) {
      $record[$optionalField] =
        "$value".Trim()
    }
  }

  $keywordSource =
    $mapping.keywords

  if ($keywordSource) {
    $keywords = Convert-KeywordList `
      -Value (
        Get-ObjectValue `
          -Object $row `
          -PropertyName $keywordSource
      )

    if ($keywords.Count -gt 0) {
      $record.keywords = $keywords
    }
  }

  $activeSource = $mapping.active

  if ($activeSource) {
    $record.active =
      Convert-SourceBoolean `
        -Value (
          Get-ObjectValue `
            -Object $row `
            -PropertyName $activeSource
        )
  }

  $sourceMetadata = Get-ObjectValue `
    -Object $row `
    -PropertyName "metadata"

  $record.metadata = [ordered]@{}

  if (
    $null -ne $sourceMetadata -and
    $sourceMetadata -isnot [string]
  ) {
    foreach (
      $metadataProperty in
      $sourceMetadata.PSObject.Properties
    ) {
      $record.metadata[$metadataProperty.Name] =
        $metadataProperty.Value
    }
  }
  elseif (
    $sourceMetadata -is [string] -and
    -not [string]::IsNullOrWhiteSpace(
      $sourceMetadata
    )
  ) {
    try {
      $parsedMetadata =
        $sourceMetadata |
        ConvertFrom-Json

      if ($null -ne $parsedMetadata) {
        foreach (
          $metadataProperty in
          $parsedMetadata.PSObject.Properties
        ) {
          $record.metadata[$metadataProperty.Name] =
            $metadataProperty.Value
        }
      }
    }
    catch {
      $record.metadata.sourceMetadataRaw =
        $sourceMetadata
    }
  }

  $record.metadata.sourceRowNumber =
    $rowNumber

  $record.metadata.sourceFile =
    [System.IO.Path]::GetFileName(
      $sourcePath
    )

  $acceptedRecords.Add($record)
}

$checksum = (
  Get-FileHash `
    -Algorithm SHA256 `
    -LiteralPath $sourcePath
).Hash.ToLowerInvariant()

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$sourceVersionSlug = $SourceVersion.ToLowerInvariant().Replace(" ", "-")

$datasetId = (
  "india-gst-{0}-{1}-{2}" -f
  $ClassificationSystem.ToLowerInvariant(),
  $sourceVersionSlug,
  $timestamp
)

New-Item `
  -ItemType Directory `
  -Force `
  -Path $OutputDirectory |
  Out-Null

$outputRoot = (
  Resolve-Path `
    -LiteralPath $OutputDirectory
).Path

$dataset = [ordered]@{
  datasetId = $datasetId
  classificationSystem =
    $ClassificationSystem
  sourceAuthority =
    $SourceAuthority
  sourceDocumentName =
    $SourceDocumentName
  sourceDocumentReference =
    $SourceDocumentReference
  sourceDocumentDate =
    $SourceDocumentDate
  sourceVersion =
    $SourceVersion
  sourceUrl =
    $SourceUrl
  checksumSha256 =
    $checksum
  lawVersion =
    $LawVersion
  effectiveFrom =
    $EffectiveFrom
  records =
    $acceptedRecords.ToArray()
  metadata = [ordered]@{
    sourceFile = [System.IO.Path]::GetFileName($sourcePath)
    sourceFileSizeBytes = (
      Get-Item `
        -LiteralPath $sourcePath
    ).Length
    localAcceptedRowCount =
      $acceptedRecords.Count
    localRejectedRowCount =
      $rejectedRecords.Count
    generatedAt = (
      Get-Date
    ).ToUniversalTime().ToString("o")
  }
}

$datasetPath = Join-Path `
  $outputRoot `
  "$datasetId.dataset.json"

$rejectedPath = Join-Path `
  $outputRoot `
  "$datasetId.rejected.json"

Write-JsonFile `
  -Path $datasetPath `
  -Value $dataset

Write-JsonFile `
  -Path $rejectedPath `
  -Value $rejectedRecords.ToArray()

$headers = @{
  "x-tenant-id" = $TenantId
  "x-user-id" = $UserId
}

$requestBody = [ordered]@{
  activate = [bool]$Activate
  chunkSize = $ChunkSize
  dataset = $dataset
} | ConvertTo-Json -Depth 100 -Compress

$requestPath = Join-Path `
  $outputRoot `
  "$datasetId.request.json"

[System.IO.File]::WriteAllText(
  $requestPath,
  $requestBody,
  (New-Object System.Text.UTF8Encoding($false))
)

try {
  $null = $requestBody | ConvertFrom-Json
}
catch {
  throw (
    "Generated request JSON failed local validation. " +
    "Inspect: $requestPath. Parser error: $($_.Exception.Message)"
  )
}

$requestBytes = [System.Text.Encoding]::UTF8.GetBytes($requestBody)

Write-Host ""
Write-Host "AllianceOS India Classification Ingestion"
Write-Host "Source: $sourcePath"
Write-Host "Format: $extension"
Write-Host "System: $ClassificationSystem"
Write-Host "SHA-256: $checksum"
Write-Host "Rows read: $($sourceRows.Count)"
Write-Host "Locally accepted: $($acceptedRecords.Count)"
Write-Host "Locally rejected: $($rejectedRecords.Count)"
Write-Host "Dataset: $datasetPath"
Write-Host "Rejected report: $rejectedPath"
Write-Host ""

$previewUri =
  "$ApiBase/finance/legislative/india/classifications/import-preview"

Write-Host "==> Backend validation preview"

Write-Host "Request JSON: $requestPath"
Write-Host "Request bytes: $($requestBytes.Length)"

$previewResponse = Invoke-RestMethod `
  -Method Post `
  -Uri $previewUri `
  -Headers $headers `
  -ContentType "application/json; charset=utf-8" `
  -Body $requestBytes

$previewPath = Join-Path `
  $outputRoot `
  "$datasetId.preview.json"

Write-JsonFile `
  -Path $previewPath `
  -Value $previewResponse

$preview =
  $previewResponse.data.preview

Write-Host "Backend valid: $($preview.valid)"
Write-Host "Backend accepted: $($preview.acceptedRecordCount)"
Write-Host "Backend rejected: $($preview.rejectedRecordCount)"
Write-Host "Backend warnings: $($preview.warningCount)"
Write-Host "Preview report: $previewPath"

if (-not $preview.valid) {
  throw "Backend validation failed. Import was not attempted."
}

if (-not $Import) {
  Write-Host ""
  Write-Host "Dry run completed. Use -Import to execute a DRAFT import."
  exit 0
}

if ($Activate) {
  Write-Warning "This run requested ACTIVE import. Use only after statutory review."
}
else {
  Write-Host ""
  Write-Host "Executing DRAFT import."
}

$importUri =
  "$ApiBase/finance/legislative/india/classifications/import"

$importResponse = Invoke-RestMethod `
  -Method Post `
  -Uri $importUri `
  -Headers $headers `
  -ContentType "application/json; charset=utf-8" `
  -Body $requestBytes

$importPath = Join-Path `
  $outputRoot `
  "$datasetId.import.json"

Write-JsonFile `
  -Path $importPath `
  -Value $importResponse

$result = $importResponse.data.result

Write-Host ""
Write-Host "Import complete."
Write-Host "Batch ID: $($result.batchId)"
Write-Host "Imported: $($result.importedRecordCount)"
Write-Host "Rejected: $($result.rejectedRecordCount)"
Write-Host "Activated: $($result.activated)"
Write-Host "Import report: $importPath"
