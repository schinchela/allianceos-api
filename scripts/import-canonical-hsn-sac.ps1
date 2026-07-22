param(
  [string]$ApiBase = "http://127.0.0.1:8787",
  [string]$TenantId = "ASSOC_ROWEPAL",
  [string]$UserId = "local-import-user",
  [switch]$Activate
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$importer = Join-Path $root "scripts\import-india-classifications.ps1"
if (-not (Test-Path $importer)) { throw "Copy the existing import-india-classifications.ps1 into this package's scripts folder or run this script from the backend root after copying package files." }

$common = @{
  SourceAuthority = "GSTN / Government of India source workbook supplied by user"
  SourceVersion = "user-supplied-2026-07"
  EffectiveFrom = "2017-07-01"
  LawVersion = "GST-2017"
  ApiBase = $ApiBase
  TenantId = $TenantId
  UserId = $UserId
  Import = $true
}
if ($Activate) { $common.Activate = $true }

& $importer @common -SourceFile (Join-Path $root "data\canonical\india-hsn-canonical.dataset.json") -ClassificationSystem HSN -SourceDocumentName "HSN_SAC(1).xlsx - HSN_MSTR"
& $importer @common -SourceFile (Join-Path $root "data\canonical\india-sac-canonical.dataset.json") -ClassificationSystem SAC -SourceDocumentName "HSN_SAC(1).xlsx + Classification Scheme for Services under GST(1).xlsx"
