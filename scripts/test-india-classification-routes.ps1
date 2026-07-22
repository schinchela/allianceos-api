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

$dataset = @{
  datasetId = "india-gst-hsn-route-smoke"
  classificationSystem = "HSN"
  sourceAuthority = "Government of India"
  sourceDocumentName = "Route Smoke Test Dataset"
  sourceVersion = "smoke-1"
  lawVersion = "2017"
  effectiveFrom = "2017-07-01"
  records = @(
    @{
      code = "85"
      description = "Electrical machinery and equipment"
    },
    @{
      code = "8504"
      description = "Electrical transformers and static converters"
    },
    @{
      code = "850440"
      description = "Static converters"
    },
    @{
      code = "85044090"
      description = "Other static converters"
      keywords = @(
        "power supply",
        "converter"
      )
    }
  )
}

$body = @{
  activate = $false
  chunkSize = 100
  dataset = $dataset
} | ConvertTo-Json -Depth 20

Write-Host "==> Import preview"
$preview = Invoke-RestMethod `
  -Method Post `
  -Uri "$ApiBase/finance/legislative/india/classifications/import-preview" `
  -Headers $headers `
  -Body $body

$preview | ConvertTo-Json -Depth 20

Write-Host ""
Write-Host "==> Current catalogue search"
$searchUri = "$ApiBase/finance/legislative/classifications?classificationSystem=HSN&query=8504&activeOnly=false"

$search = Invoke-RestMethod `
  -Method Get `
  -Uri $searchUri `
  -Headers $headers

$search | ConvertTo-Json -Depth 20
