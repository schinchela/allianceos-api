param(
  [Parameter(Mandatory = $true)]
  [string]$SourceFile,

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
  [string]$SourceTier = "",
  [string]$VerificationStatus = "",
  [string]$MappingFile = "",
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-rate-import-user",
  [string]$OutputDirectory = ".\rate-import-output",
  [int]$ChunkSize = 100,
  [switch]$Import,
  [switch]$Activate
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

function Write-JsonFile {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path,

    [Parameter(Mandatory = $true)]
    [AllowNull()]
    [object]$Value
  )

  $Value |
    ConvertTo-Json -Depth 100 |
    Set-Content -LiteralPath $Path -Encoding UTF8
}

function Get-ObjectValue {
  param(
    [AllowNull()]
    [object]$Object,

    [Parameter(Mandatory = $true)]
    [string]$PropertyName
  )

  if ($null -eq $Object) {
    return $null
  }

  $property =
    $Object.PSObject.Properties |
    Where-Object { $_.Name -ieq $PropertyName } |
    Select-Object -First 1

  if ($null -eq $property) {
    return $null
  }

  return $property.Value
}

function Test-ValuePresent {
  param(
    [AllowNull()]
    [object]$Value
  )

  if ($null -eq $Value) {
    return $false
  }

  if ($Value -is [string]) {
    return -not [string]::IsNullOrWhiteSpace($Value)
  }

  return $true
}

function Convert-ToPlainObject {
  param(
    [AllowNull()]
    [object]$Value
  )

  if ($null -eq $Value) {
    return $null
  }

  return (
    $Value |
      ConvertTo-Json -Depth 100 |
      ConvertFrom-Json
  )
}

function Convert-ToOrderedDictionary {
  param(
    [AllowNull()]
    [object]$Value
  )

  $result = [ordered]@{}

  if ($null -eq $Value) {
    return $result
  }

  if ($Value -is [System.Collections.IDictionary]) {
    foreach ($key in $Value.Keys) {
      $result["$key"] = $Value[$key]
    }

    return $result
  }

  foreach ($property in $Value.PSObject.Properties) {
    $result[$property.Name] = $property.Value
  }

  return $result
}

function Merge-OrderedDictionary {
  param(
    [Parameter(Mandatory = $true)]
    [System.Collections.IDictionary]$Base,

    [AllowNull()]
    [object]$Overlay
  )

  if ($null -eq $Overlay) {
    return $Base
  }

  $overlayDictionary = Convert-ToOrderedDictionary -Value $Overlay

  foreach ($key in $overlayDictionary.Keys) {
    $Base["$key"] = $overlayDictionary[$key]
  }

  return $Base
}

function Add-RowIssue {
  param(
    [Parameter(Mandatory = $true)]
    [System.Collections.ArrayList]$Issues,

    [Parameter(Mandatory = $true)]
    [string]$Code,

    [Parameter(Mandatory = $true)]
    [string]$Message,

    [Parameter(Mandatory = $true)]
    [int]$RowNumber,

    [Parameter(Mandatory = $true)]
    [string]$Field
  )

  [void]$Issues.Add(
    [ordered]@{
      severity = "ERROR"
      code = $Code
      message = $Message
      rowNumber = $RowNumber
      field = $Field
    }
  )
}

function Convert-RateBoolean {
  param(
    [AllowNull()]
    [object]$Value,

    [AllowNull()]
    [object]$Fallback = $null
  )

  if ($null -eq $Value) {
    return $Fallback
  }

  if ($Value -is [bool]) {
    return $Value
  }

  $text = "$Value".Trim().ToLowerInvariant()

  if (
    $text -in @(
      "true",
      "1",
      "yes",
      "y",
      "applicable",
      "allowed"
    )
  ) {
    return $true
  }

  if (
    $text -in @(
      "false",
      "0",
      "no",
      "n",
      "not applicable",
      "not allowed"
    )
  ) {
    return $false
  }

  return $Fallback
}

function Convert-RateNumber {
  param(
    [AllowNull()]
    [object]$Value
  )

  if (-not (Test-ValuePresent -Value $Value)) {
    return $null
  }

  if (
    $Value -is [byte] -or
    $Value -is [sbyte] -or
    $Value -is [int16] -or
    $Value -is [uint16] -or
    $Value -is [int32] -or
    $Value -is [uint32] -or
    $Value -is [int64] -or
    $Value -is [uint64] -or
    $Value -is [single] -or
    $Value -is [double] -or
    $Value -is [decimal]
  ) {
    return [double]$Value
  }

  $text = "$Value"
  $text = $text.Replace("%", "")
  $text = $text.Replace(",", "")
  $text = $text.Trim()

  $number = 0.0

  if (
    [double]::TryParse(
      $text,
      [System.Globalization.NumberStyles]::Float,
      [System.Globalization.CultureInfo]::InvariantCulture,
      [ref]$number
    )
  ) {
    return $number
  }

  return $null
}

function Convert-StructuredJsonValue {
  param(
    [AllowNull()]
    [object]$Value
  )

  if (-not (Test-ValuePresent -Value $Value)) {
    return $null
  }

  if ($Value -isnot [string]) {
    return Convert-ToPlainObject -Value $Value
  }

  $text = $Value.Trim()

  if ([string]::IsNullOrWhiteSpace($text)) {
    return $null
  }

  return ($text | ConvertFrom-Json)
}

function Normalize-EnumValue {
  param(
    [AllowNull()]
    [object]$Value
  )

  if (-not (Test-ValuePresent -Value $Value)) {
    return ""
  }

  $normalized = "$Value".Trim().ToUpperInvariant()
  $normalized = $normalized.Replace(" ", "_")
  $normalized = $normalized.Replace("-", "_")

  return $normalized
}

function Normalize-ClassificationSystem {
  param(
    [AllowNull()]
    [object]$Value
  )

  $normalized = Normalize-EnumValue -Value $Value

  switch ($normalized) {
    "GOODS" { return "HSN" }
    "SERVICE" { return "SAC" }
    "SERVICES" { return "SAC" }
    default { return $normalized }
  }
}

function Normalize-MatchScope {
  param(
    [AllowNull()]
    [object]$Value
  )

  $normalized = Normalize-EnumValue -Value $Value

  switch ($normalized) {
    "PREFIX_MATCH" { return "PREFIX" }
    "INHERITED" { return "PREFIX" }
    "INHERITED_PREFIX" { return "PREFIX" }
    "EXACT_MATCH" { return "EXACT" }
    "TARIFFITEM" { return "TARIFF_ITEM" }
    default { return $normalized }
  }
}

function Test-IsoDate {
  param(
    [AllowNull()]
    [object]$Value
  )

  if (-not (Test-ValuePresent -Value $Value)) {
    return $false
  }

  $date = [datetime]::MinValue

  return [datetime]::TryParseExact(
    "$Value".Trim(),
    "yyyy-MM-dd",
    [System.Globalization.CultureInfo]::InvariantCulture,
    [System.Globalization.DateTimeStyles]::None,
    [ref]$date
  )
}

if ($Activate) {
  throw @"
Direct activation is disabled in this ingestion script.

Run the importer without -Activate so the dataset is stored as DRAFT.
Activate only through the separately reviewed activation workflow after
database counts, provenance, matching behaviour and supersession have
been verified.
"@
}

if ($ChunkSize -lt 1) {
  throw "ChunkSize must be at least 1."
}

if (-not (Test-IsoDate -Value $EffectiveFrom)) {
  throw "EffectiveFrom must be a valid ISO date in yyyy-MM-dd format."
}

if (
  (Test-ValuePresent -Value $SourceDocumentDate) -and
  -not (Test-IsoDate -Value $SourceDocumentDate)
) {
  throw "SourceDocumentDate must be blank or a valid ISO date in yyyy-MM-dd format."
}

$sourcePath = (Resolve-Path -LiteralPath $SourceFile).Path
$extension = [System.IO.Path]::GetExtension($sourcePath).ToLowerInvariant()

if ($extension -notin @(".csv", ".json")) {
  throw "SourceFile must be CSV or JSON."
}

$mapping = [ordered]@{
  classificationSystem = "classificationSystem"
  classificationCode = "classificationCode"
  classificationId = "classificationId"
  matchScope = "matchScope"
  rateEntryType = "rateEntryType"
  taxability = "taxability"
  totalGstRate = "totalGstRate"
  cgstRate = "cgstRate"
  sgstRate = "sgstRate"
  igstRate = "igstRate"
  utgstRate = "utgstRate"
  cessRate = "cessRate"
  cessAmount = "cessAmount"
  cessUnitCode = "cessUnitCode"
  cessCalculationBasis = "cessCalculationBasis"
  reverseChargeApplicable = "reverseChargeApplicable"
  reverseChargeCategory = "reverseChargeCategory"
  inputTaxCreditAllowed = "inputTaxCreditAllowed"
  scheduleCode = "scheduleCode"
  scheduleName = "scheduleName"
  notificationNumber = "notificationNumber"
  notificationDate = "notificationDate"
  notificationSerialNumber = "notificationSerialNumber"
  notificationEntryDescription = "notificationEntryDescription"
  conditionExpressionJson = "conditionExpressionJson"
  requiredConditionsJson = "requiredConditionsJson"
  excludedConditionsJson = "excludedConditionsJson"
  explanation = "explanation"
  effectiveFrom = "effectiveFrom"
  effectiveTo = "effectiveTo"
  sourceNote = "sourceNote"
  metadata = "metadata"
}

if ($MappingFile) {
  $mappingPath = (Resolve-Path -LiteralPath $MappingFile).Path

  $customMapping =
    Get-Content -LiteralPath $mappingPath -Raw |
    ConvertFrom-Json

  foreach ($property in $customMapping.PSObject.Properties) {
    $mapping[$property.Name] = "$($property.Value)"
  }
}

$sourceEnvelopeMetadata = [ordered]@{}
$sourceEnvelopeDatasetId = ""
$sourceRows = @()

if ($extension -eq ".csv") {
  $sourceRows = @(Import-Csv -LiteralPath $sourcePath)
}
else {
  $jsonSource =
    Get-Content -LiteralPath $sourcePath -Raw |
    ConvertFrom-Json

  if ($jsonSource -is [System.Array]) {
    $sourceRows = @($jsonSource)
  }
  elseif (
    $null -ne $jsonSource.PSObject.Properties["records"]
  ) {
    $sourceRows = @($jsonSource.records)

    $sourceMetadataValue =
      Get-ObjectValue -Object $jsonSource -PropertyName "metadata"

    $sourceEnvelopeMetadata =
      Convert-ToOrderedDictionary -Value $sourceMetadataValue

    $sourceDatasetIdValue =
      Get-ObjectValue -Object $jsonSource -PropertyName "datasetId"

    if (Test-ValuePresent -Value $sourceDatasetIdValue) {
      $sourceEnvelopeDatasetId = "$sourceDatasetIdValue".Trim()
    }
  }
  else {
    throw "JSON must be an array or contain a records array."
  }
}

if ($sourceRows.Count -eq 0) {
  throw "The source file contains no records."
}

$acceptedRecords = New-Object System.Collections.ArrayList
$rejectedRecords = New-Object System.Collections.ArrayList

$validTaxability = @(
  "TAXABLE",
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "OUTSIDE_SCOPE"
)

$validRateEntryTypes = @(
  "STANDARD",
  "CONCESSIONAL",
  "NIL_RATED",
  "EXEMPT",
  "NON_TAXABLE",
  "ZERO_RATED",
  "SPECIAL",
  "CESS_ONLY"
)

$validMatchScopes = @(
  "EXACT",
  "PREFIX",
  "CHAPTER",
  "HEADING",
  "SUBHEADING",
  "TARIFF_ITEM",
  "GROUP",
  "CLASS",
  "CODE"
)

$rowNumber = 0

foreach ($row in $sourceRows) {
  $rowNumber += 1
  $rowIssues = New-Object System.Collections.ArrayList

  $systemValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.classificationSystem

  $codeValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.classificationCode

  $notificationValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.notificationNumber

  $taxabilityValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.taxability

  $rateEntryTypeValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.rateEntryType

  $matchScopeValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.matchScope

  $totalRateRaw =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.totalGstRate

  $normalizedSystem =
    Normalize-ClassificationSystem -Value $systemValue

  $normalizedTaxability =
    Normalize-EnumValue -Value $taxabilityValue

  $normalizedRateEntryType =
    Normalize-EnumValue -Value $rateEntryTypeValue

  $normalizedMatchScope =
    Normalize-MatchScope -Value $matchScopeValue

  if ($normalizedSystem -notin @("HSN", "SAC")) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "CLASSIFICATION_SYSTEM_INVALID" `
      -Message "Classification system must resolve to HSN or SAC." `
      -RowNumber $rowNumber `
      -Field "classificationSystem"
  }

  if (-not (Test-ValuePresent -Value $codeValue)) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "CLASSIFICATION_CODE_REQUIRED" `
      -Message "Classification code is required." `
      -RowNumber $rowNumber `
      -Field "classificationCode"
  }

  if (-not (Test-ValuePresent -Value $notificationValue)) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "NOTIFICATION_NUMBER_REQUIRED" `
      -Message "Notification number is required." `
      -RowNumber $rowNumber `
      -Field "notificationNumber"
  }

  if ($normalizedTaxability -notin $validTaxability) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "TAXABILITY_INVALID" `
      -Message "Taxability must be explicitly supplied using a supported statutory value." `
      -RowNumber $rowNumber `
      -Field "taxability"
  }

  if ($normalizedRateEntryType -notin $validRateEntryTypes) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "RATE_ENTRY_TYPE_INVALID" `
      -Message "Rate entry type must be explicitly supplied using a supported value." `
      -RowNumber $rowNumber `
      -Field "rateEntryType"
  }

  if ($normalizedMatchScope -notin $validMatchScopes) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "MATCH_SCOPE_INVALID" `
      -Message "Match scope must be explicitly supplied using a supported value." `
      -RowNumber $rowNumber `
      -Field "matchScope"
  }

  $totalRate = Convert-RateNumber -Value $totalRateRaw

  if (-not (Test-ValuePresent -Value $totalRateRaw)) {
    if ($normalizedRateEntryType -eq "CESS_ONLY") {
      $totalRate = 0
    }
    else {
      Add-RowIssue `
        -Issues $rowIssues `
        -Code "TOTAL_GST_RATE_REQUIRED" `
        -Message "Total GST rate is required. Supply an explicit zero for nil, exempt, non-taxable, zero-rated or outside-scope entries." `
        -RowNumber $rowNumber `
        -Field "totalGstRate"
    }
  }
  elseif ($null -eq $totalRate) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "TOTAL_GST_RATE_INVALID" `
      -Message "Total GST rate is not a valid number." `
      -RowNumber $rowNumber `
      -Field "totalGstRate"
  }

  if ($null -ne $totalRate -and $totalRate -lt 0) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "TOTAL_GST_RATE_NEGATIVE" `
      -Message "Total GST rate cannot be negative." `
      -RowNumber $rowNumber `
      -Field "totalGstRate"
  }

  if (
    $normalizedTaxability -in @(
      "NIL_RATED",
      "EXEMPT",
      "NON_TAXABLE",
      "ZERO_RATED",
      "OUTSIDE_SCOPE"
    ) -and
    $null -ne $totalRate -and
    $totalRate -ne 0
  ) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "ZERO_TAXABILITY_RATE_CONFLICT" `
      -Message "The selected taxability requires total GST rate to be zero." `
      -RowNumber $rowNumber `
      -Field "totalGstRate"
  }

  $numberValues = [ordered]@{}

  foreach (
    $numberField in @(
      "cgstRate",
      "sgstRate",
      "igstRate",
      "utgstRate",
      "cessRate",
      "cessAmount"
    )
  ) {
    $rawValue =
      Get-ObjectValue `
        -Object $row `
        -PropertyName $mapping[$numberField]

    if (Test-ValuePresent -Value $rawValue) {
      $convertedValue = Convert-RateNumber -Value $rawValue

      if ($null -eq $convertedValue) {
        Add-RowIssue `
          -Issues $rowIssues `
          -Code "RATE_NUMBER_INVALID" `
          -Message "$numberField is not a valid number." `
          -RowNumber $rowNumber `
          -Field $numberField
      }
      elseif ($convertedValue -lt 0) {
        Add-RowIssue `
          -Issues $rowIssues `
          -Code "RATE_NUMBER_NEGATIVE" `
          -Message "$numberField cannot be negative." `
          -RowNumber $rowNumber `
          -Field $numberField
      }
      else {
        $numberValues[$numberField] = $convertedValue
      }
    }
  }

  $reverseChargeRaw =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.reverseChargeApplicable

  $reverseChargeValue =
    Convert-RateBoolean `
      -Value $reverseChargeRaw `
      -Fallback $null

  if (
    (Test-ValuePresent -Value $reverseChargeRaw) -and
    $null -eq $reverseChargeValue
  ) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "REVERSE_CHARGE_BOOLEAN_INVALID" `
      -Message "Reverse charge applicable must be a recognised boolean value." `
      -RowNumber $rowNumber `
      -Field "reverseChargeApplicable"
  }

  if ($null -eq $reverseChargeValue) {
    $reverseChargeValue = $false
  }

  $itcRaw =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.inputTaxCreditAllowed

  $itcValue =
    Convert-RateBoolean `
      -Value $itcRaw `
      -Fallback $null

  if (
    (Test-ValuePresent -Value $itcRaw) -and
    $null -eq $itcValue
  ) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "ITC_BOOLEAN_INVALID" `
      -Message "Input tax credit allowed must be a recognised boolean value." `
      -RowNumber $rowNumber `
      -Field "inputTaxCreditAllowed"
  }

  $structuredValues = [ordered]@{}

  foreach (
    $jsonField in @(
      "conditionExpressionJson",
      "requiredConditionsJson",
      "excludedConditionsJson"
    )
  ) {
    $rawJsonValue =
      Get-ObjectValue `
        -Object $row `
        -PropertyName $mapping[$jsonField]

    if (Test-ValuePresent -Value $rawJsonValue) {
      try {
        $parsedJson =
          Convert-StructuredJsonValue -Value $rawJsonValue

        $targetField =
          switch ($jsonField) {
            "conditionExpressionJson" { "conditionExpression" }
            "requiredConditionsJson" { "requiredConditions" }
            default { "excludedConditions" }
          }

        $structuredValues[$targetField] = $parsedJson
      }
      catch {
        Add-RowIssue `
          -Issues $rowIssues `
          -Code "CONDITION_JSON_INVALID" `
          -Message "$jsonField must be valid JSON text or a structured JSON value." `
          -RowNumber $rowNumber `
          -Field $jsonField
      }
    }
  }

  $notificationDateValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.notificationDate

  if (
    (Test-ValuePresent -Value $notificationDateValue) -and
    -not (Test-IsoDate -Value $notificationDateValue)
  ) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "NOTIFICATION_DATE_INVALID" `
      -Message "Notification date must use yyyy-MM-dd." `
      -RowNumber $rowNumber `
      -Field "notificationDate"
  }

  $rowEffectiveFromValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.effectiveFrom

  if (
    (Test-ValuePresent -Value $rowEffectiveFromValue) -and
    -not (Test-IsoDate -Value $rowEffectiveFromValue)
  ) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "EFFECTIVE_FROM_INVALID" `
      -Message "Effective-from date must use yyyy-MM-dd." `
      -RowNumber $rowNumber `
      -Field "effectiveFrom"
  }

  $effectiveToValue =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mapping.effectiveTo

  if (
    (Test-ValuePresent -Value $effectiveToValue) -and
    -not (Test-IsoDate -Value $effectiveToValue)
  ) {
    Add-RowIssue `
      -Issues $rowIssues `
      -Code "EFFECTIVE_TO_INVALID" `
      -Message "Effective-to date must use yyyy-MM-dd." `
      -RowNumber $rowNumber `
      -Field "effectiveTo"
  }

  if ($rowIssues.Count -gt 0) {
    [void]$rejectedRecords.Add(
      [ordered]@{
        rowNumber = $rowNumber
        raw = $row
        issues = @($rowIssues)
      }
    )

    continue
  }

  $recordMetadata = [ordered]@{}

  $mappedMetadataProperty =
    if ($mapping.Contains("metadata")) {
      $mapping.metadata
    }
    else {
      "metadata"
    }

  $inputMetadata =
    Get-ObjectValue `
      -Object $row `
      -PropertyName $mappedMetadataProperty

  Merge-OrderedDictionary `
    -Base $recordMetadata `
    -Overlay $inputMetadata |
    Out-Null

  $recordMetadata["sourceRowNumber"] = $rowNumber
  $recordMetadata["sourceFile"] =
    [System.IO.Path]::GetFileName($sourcePath)
  $recordMetadata["sourceFileChecksumSha256"] = ""
  $recordMetadata["importerGeneratedAt"] =
    (Get-Date).ToUniversalTime().ToString("o")

  if (Test-ValuePresent -Value $SourceTier) {
    $recordMetadata["sourceTier"] = $SourceTier
  }

  if (Test-ValuePresent -Value $VerificationStatus) {
    $recordMetadata["verificationStatus"] = $VerificationStatus
  }

  $record = [ordered]@{
    classificationSystem = $normalizedSystem
    classificationCode = "$codeValue".Trim()
    matchScope = $normalizedMatchScope
    rateEntryType = $normalizedRateEntryType
    taxability = $normalizedTaxability
    totalGstRate = $totalRate
    notificationNumber = "$notificationValue".Trim()
    reverseChargeApplicable = $reverseChargeValue
    metadata = $recordMetadata
  }

  foreach ($numberField in $numberValues.Keys) {
    $record[$numberField] = $numberValues[$numberField]
  }

  if ($null -ne $itcValue) {
    $record["inputTaxCreditAllowed"] = $itcValue
  }

  foreach ($structuredField in $structuredValues.Keys) {
    $record[$structuredField] = $structuredValues[$structuredField]
  }

  foreach (
    $field in @(
      "classificationId",
      "cessUnitCode",
      "cessCalculationBasis",
      "reverseChargeCategory",
      "scheduleCode",
      "scheduleName",
      "notificationDate",
      "notificationSerialNumber",
      "notificationEntryDescription",
      "explanation",
      "effectiveFrom",
      "effectiveTo",
      "sourceNote"
    )
  ) {
    $value =
      Get-ObjectValue `
        -Object $row `
        -PropertyName $mapping[$field]

    if (Test-ValuePresent -Value $value) {
      $record[$field] = "$value".Trim()
    }
  }

  [void]$acceptedRecords.Add($record)
}

$checksum =
  (
    Get-FileHash `
      -Algorithm SHA256 `
      -LiteralPath $sourcePath
  ).Hash.ToLowerInvariant()

foreach ($record in $acceptedRecords) {
  $record.metadata["sourceFileChecksumSha256"] = $checksum
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"

$sourceVersionSlug = $SourceVersion.ToLowerInvariant()
$sourceVersionSlug =
  [regex]::Replace(
    $sourceVersionSlug,
    "[^a-z0-9]+",
    "-"
  ).Trim("-")

if ([string]::IsNullOrWhiteSpace($sourceVersionSlug)) {
  $sourceVersionSlug = "dataset"
}

$datasetId =
  if (-not [string]::IsNullOrWhiteSpace($sourceEnvelopeDatasetId)) {
    $sourceEnvelopeDatasetId
  }
  else {
    "india-gst-rates-{0}-{1}" -f $sourceVersionSlug, $timestamp
  }

New-Item `
  -ItemType Directory `
  -Force `
  -Path $OutputDirectory |
  Out-Null

$outputRoot = (Resolve-Path -LiteralPath $OutputDirectory).Path

$datasetMetadata = [ordered]@{}

Merge-OrderedDictionary `
  -Base $datasetMetadata `
  -Overlay $sourceEnvelopeMetadata |
  Out-Null

$datasetMetadata["sourceFile"] =
  [System.IO.Path]::GetFileName($sourcePath)
$datasetMetadata["sourceFileSizeBytes"] =
  (Get-Item -LiteralPath $sourcePath).Length
$datasetMetadata["sourceFileChecksumSha256"] = $checksum
$datasetMetadata["sourceFormat"] = $extension.TrimStart(".").ToUpperInvariant()
$datasetMetadata["localSourceRowCount"] = $sourceRows.Count
$datasetMetadata["localAcceptedRowCount"] = $acceptedRecords.Count
$datasetMetadata["localRejectedRowCount"] = $rejectedRecords.Count
$datasetMetadata["generatedAt"] =
  (Get-Date).ToUniversalTime().ToString("o")
$datasetMetadata["importer"] = "scripts/import-india-gst-rates.ps1"
$datasetMetadata["importerVersion"] = "2.0.0"
$datasetMetadata["activationRequested"] = $false

if (Test-ValuePresent -Value $SourceTier) {
  $datasetMetadata["sourceTier"] = $SourceTier
}

if (Test-ValuePresent -Value $VerificationStatus) {
  $datasetMetadata["verificationStatus"] = $VerificationStatus
}

$dataset = [ordered]@{
  datasetId = $datasetId
  sourceAuthority = $SourceAuthority
  sourceDocumentName = $SourceDocumentName
  sourceDocumentReference = $SourceDocumentReference
  sourceDocumentDate = $SourceDocumentDate
  sourceVersion = $SourceVersion
  sourceUrl = $SourceUrl
  checksumSha256 = $checksum
  lawVersion = $LawVersion
  effectiveFrom = $EffectiveFrom
  records = @($acceptedRecords)
  metadata = $datasetMetadata
}

$datasetPath =
  Join-Path `
    $outputRoot `
    "$datasetId.dataset.json"

$rejectedPath =
  Join-Path `
    $outputRoot `
    "$datasetId.rejected.json"

Write-JsonFile -Path $datasetPath -Value $dataset
Write-JsonFile -Path $rejectedPath -Value @($rejectedRecords)

Write-Host ""
Write-Host "Arthavya India GST Rate Ingestion"
Write-Host "Source: $sourcePath"
Write-Host "Format: $extension"
Write-Host "SHA-256: $checksum"
Write-Host "Rows read: $($sourceRows.Count)"
Write-Host "Locally accepted: $($acceptedRecords.Count)"
Write-Host "Locally rejected: $($rejectedRecords.Count)"
Write-Host "Dataset: $datasetPath"
Write-Host "Rejected report: $rejectedPath"
Write-Host ""

if ($rejectedRecords.Count -gt 0) {
  throw @"
Local validation rejected $($rejectedRecords.Count) source row(s).

Backend preview and import were not attempted. Review:
$rejectedPath
"@
}

if ($acceptedRecords.Count -eq 0) {
  throw "No locally accepted records remain. Backend preview was not attempted."
}

$headers = @{
  "x-tenant-id" = $TenantId
  "x-user-id" = $UserId
  "Content-Type" = "application/json"
}

$requestEnvelope = [ordered]@{
  activate = $false
  chunkSize = $ChunkSize
  dataset = $dataset
}

$requestBody =
  $requestEnvelope |
  ConvertTo-Json -Depth 100

$previewUri =
  "$ApiBase/finance/legislative/india/classification-rates/import-preview"

Write-Host "==> Backend validation preview"

$previewResponse =
  Invoke-RestMethod `
    -Method Post `
    -Uri $previewUri `
    -Headers $headers `
    -Body $requestBody

$previewPath =
  Join-Path `
    $outputRoot `
    "$datasetId.preview.json"

Write-JsonFile -Path $previewPath -Value $previewResponse

if (
  $null -eq $previewResponse -or
  $null -eq $previewResponse.data -or
  $null -eq $previewResponse.data.preview
) {
  throw "Backend preview returned an unexpected response. Review $previewPath."
}

$preview = $previewResponse.data.preview

Write-Host "Backend valid: $($preview.valid)"
Write-Host "Backend accepted: $($preview.acceptedRecordCount)"
Write-Host "Backend rejected: $($preview.rejectedRecordCount)"
Write-Host "Backend warnings: $($preview.warningCount)"
Write-Host "Preview report: $previewPath"

if (-not [bool]$preview.valid) {
  throw "Backend validation failed. Import was not attempted."
}

if (
  [int]$preview.rejectedRecordCount -gt 0
) {
  throw "Backend preview rejected one or more records. Import was not attempted."
}

if (-not $Import) {
  Write-Host ""
  Write-Host "Dry run completed successfully."
  Write-Host "Use -Import to execute a DRAFT import after reviewing the preview report."
  exit 0
}

Write-Host ""
Write-Host "Executing DRAFT import."

$importUri =
  "$ApiBase/finance/legislative/india/classification-rates/import"

$importResponse =
  Invoke-RestMethod `
    -Method Post `
    -Uri $importUri `
    -Headers $headers `
    -Body $requestBody

$importPath =
  Join-Path `
    $outputRoot `
    "$datasetId.import.json"

Write-JsonFile -Path $importPath -Value $importResponse

if (
  $null -eq $importResponse -or
  $null -eq $importResponse.data -or
  $null -eq $importResponse.data.result
) {
  throw "Backend import returned an unexpected response. Review $importPath."
}

$result = $importResponse.data.result

Write-Host ""
Write-Host "DRAFT import complete."
Write-Host "Batch ID: $($result.batchId)"
Write-Host "Imported: $($result.importedRecordCount)"
Write-Host "Rejected: $($result.rejectedRecordCount)"
Write-Host "Activated: $($result.activated)"
Write-Host "Import report: $importPath"

if ([bool]$result.activated) {
  throw "Safety violation: the backend reported an activated batch even though activate=false was sent."
}

if ([int]$result.rejectedRecordCount -gt 0) {
  throw "The backend import rejected one or more records. Review $importPath."
}
