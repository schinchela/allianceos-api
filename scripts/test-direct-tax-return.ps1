param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$ChallanId = "dtx_chl_57e953fdbd854f06ad69129a6d059748"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id"  = $TenantId
    "x-user-id"    = "direct-tax-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    $uri = "$BaseUrl$Path"
    Write-Host "$Method $uri" -ForegroundColor DarkGray

    if ($null -eq $Body) {
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri $uri `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 40)
}

function Assert-Ok($Response, $Label) {
    if (-not $Response.success) {
        throw "$Label failed: $($Response | ConvertTo-Json -Depth 30)"
    }

    Write-Host "PASS: $Label" -ForegroundColor Green
}

$today = (Get-Date).ToString("yyyy-MM-dd")
$returnNumber = "DTX-RET-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Direct Tax Return Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/direct-tax/returns" @{
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    returnNumber = $returnNumber
    returnType = "TDS_RETURN"
    formCode = "26Q"
    sectionReference = "Section 393 - TDS on fees for professional or technical services"
    legacySectionReference = "Section 194J"
    assessmentYear = "2026-27"
    quarter = "Q1"
    periodFrom = $today
    periodTo = $today
    remarks = "Direct tax return regression test"
    metadata = @{
        source = "direct-tax-return-test"
    }
    challanIds = @(
        $ChallanId
    )
}

Assert-Ok $create "Create return"

$returnId = $create.data.return.id
Write-Host "Return ID: $returnId" -ForegroundColor Yellow

$get1 = Invoke-Api GET "/finance/direct-tax/returns/$($returnId)"
Assert-Ok $get1 "Get return"

$ready = Invoke-Api POST "/finance/direct-tax/returns/$($returnId)/ready"
Assert-Ok $ready "Mark ready"

$file = Invoke-Api POST "/finance/direct-tax/returns/$($returnId)/file" @{
    filedAt = (Get-Date).ToString("o")
    acknowledgementNumber = "ACK$([guid]::NewGuid().ToString('N').Substring(0,10))"
    filingReferenceNumber = "FRN$([guid]::NewGuid().ToString('N').Substring(0,10))"
    remarks = "Filed from regression test"
}
Assert-Ok $file "Mark filed"

$list = Invoke-Api GET "/finance/direct-tax/returns?organizationId=$($OrganizationId)&financialYearId=$($FinancialYearId)"
Assert-Ok $list "List returns"

Write-Host ""
Write-Host "Direct Tax return test completed successfully." -ForegroundColor Green