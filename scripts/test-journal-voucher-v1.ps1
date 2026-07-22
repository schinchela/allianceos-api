param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$FinanceTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id" = $TenantId
    "x-finance-tenant-id" = $FinanceTenantId
    "x-organization-id" = $OrganizationId
    "x-user-id" = "journal-voucher-test-user"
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
        -Body ($Body | ConvertTo-Json -Depth 50)
}

function Assert-Ok($Response, $Label) {
    if (-not $Response.success) {
        throw "$Label failed.`n$($Response | ConvertTo-Json -Depth 50)"
    }

    Write-Host "PASS: $Label" -ForegroundColor Green
}

$today = (Get-Date).ToString("yyyy-MM-dd")

Write-Host ""
Write-Host "=== Journal Voucher V1 Lifecycle Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/journal-vouchers" @{
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    voucherDate = $today
    referenceNumber = "JV-SMOKE-$([guid]::NewGuid().ToString('N').Substring(0,8))"
    narration = "Journal Voucher V1 Smoke Test"

    lines = @(
    @{
        accountId = "fac_98ed1bfd666844d1aac022ec19200586"
        lineType = "DEBIT"
        amount = 10000
        narration = "Debit rent expense"
    },
    @{
        accountId = "fac_2800e7d5132e4423af0356a34a71bad8"
        lineType = "CREDIT"
        amount = 10000
        narration = "Credit capital account"
    }
)
}

Assert-Ok $create "Create journal voucher"

$jvId = $create.data.voucher.id

Write-Host "Journal Voucher ID: $jvId" -ForegroundColor Yellow

$validate = Invoke-Api POST "/finance/journal-vouchers/$jvId/validate" @{
    organizationId = $OrganizationId
}

Assert-Ok $validate "Validate journal voucher"

$post = Invoke-Api POST "/finance/journal-vouchers/$jvId/post" @{
    organizationId = $OrganizationId
}

Assert-Ok $post "Post journal voucher"

$document =
    if ($post.data.document) {
        $post.data.document
    } elseif ($post.data.voucher.document) {
        $post.data.voucher.document
    } elseif ($post.data.voucher) {
        $post.data.voucher
    } else {
        $null
    }

$frameworkExecution =
    if ($post.data.frameworkExecution) {
        $post.data.frameworkExecution
    } elseif ($post.data.voucher.frameworkExecution) {
        $post.data.voucher.frameworkExecution
    } else {
        $null
    }

$summary = [PSCustomObject]@{
    Success = $post.success
    JournalVoucherId = $jvId
    Status = $document.status
    PostingRequestId = $document.postingRequestId
    FrameworkSuccess = $frameworkExecution.success
    Decision = $frameworkExecution.pipelineResults.decision.success
    Posting = $frameworkExecution.pipelineResults.posting.success
    Ledger = $frameworkExecution.pipelineResults.ledger.success
    Reporting = $frameworkExecution.pipelineResults.reporting.success
}

$summary | Format-List

$outputFolder = ".\test-output"

if (!(Test-Path $outputFolder)) {
    New-Item -ItemType Directory -Path $outputFolder | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

$historyJson = Join-Path $outputFolder "journal-voucher-v1-$timestamp.json"
$latestJson = Join-Path $outputFolder "latest-journal-voucher-v1.json"

$post | ConvertTo-Json -Depth 100 | Set-Content -Path $historyJson -Encoding UTF8
$post | ConvertTo-Json -Depth 100 | Set-Content -Path $latestJson -Encoding UTF8

Write-Host ""
Write-Host "Saved response to:" -ForegroundColor Yellow
Write-Host "  $historyJson"
Write-Host "  $latestJson"

Write-Host ""
Write-Host "Journal Voucher V1 lifecycle test completed." -ForegroundColor Green