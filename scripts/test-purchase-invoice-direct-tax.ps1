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
    "x-user-id" = "direct-tax-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    $uri = "$BaseUrl$Path"

    Write-Host "$Method $uri" -ForegroundColor DarkGray

    if ($null -eq $Body) {
        return Invoke-RestMethod `
            -Method $Method `
            -Uri $uri `
            -Headers $headers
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

$invoiceNumber =
    "DTX-PI-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Purchase Invoice Direct Tax Integration Test ===" `
    -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/purchase/invoices" @{
    financeTenantId = $FinanceTenantId
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId

    invoiceNumber = $invoiceNumber
    invoiceDate = $today

    vendorId = "dtx-smoke-party-001"

    sourceType = "MANUAL"

    lines = @(
        @{
            id = "line-$([guid]::NewGuid().ToString('N').Substring(0,8))"

            itemType = "SERVICE"

            description =
                "Professional services for Direct Tax integration"

            quantity = 1
            rate = 100000

            netAmount = 100000

            taxRate = 18
            taxAmount = 18000

            totalAmount = 118000
        }
    )
}

Assert-Ok $create "Create purchase invoice"

$invoiceId = $create.data.id

if (-not $invoiceId) {
    throw "Invoice id not returned."
}

Write-Host "Invoice ID: $invoiceId" `
    -ForegroundColor Yellow

$post = Invoke-Api POST `
    "/finance/purchase/invoices/$invoiceId/post"

Assert-Ok $post "Post purchase invoice"

$directTax =
    $post.data.frameworkExecution.pipelineResults.directTax.output

$result = [PSCustomObject]@{

    Success =
        $post.success

    InvoiceId =
        $post.data.document.id

    Status =
        $post.data.document.status

    FrameworkSuccess =
        $post.data.frameworkExecution.success

    Decision =
        $post.data.frameworkExecution.pipelineResults.decision.success

    Obligation =
        $post.data.frameworkExecution.pipelineResults.obligation.success

    DirectTax =
        $post.data.frameworkExecution.pipelineResults.directTax.success

    IndirectTax =
        $post.data.frameworkExecution.pipelineResults.indirectTax.success

    Posting =
        $post.data.frameworkExecution.pipelineResults.posting.success

    Ledger =
        $post.data.frameworkExecution.pipelineResults.ledger.success

    Reporting =
        $post.data.frameworkExecution.pipelineResults.reporting.success
}

$result | Format-Table -AutoSize

Write-Host ""
Write-Host "=============================="
Write-Host "Direct Tax Summary"
Write-Host "=============================="

$summary = [PSCustomObject]@{

    Success =
        $post.success

    InvoiceId =
        $post.data.document.id

    Status =
        $post.data.document.status

    DirectTaxSuccess =
        $post.data.frameworkExecution.pipelineResults.directTax.success

    Applicable =
        $directTax.determination.applicable

    WithholdingRequired =
        $directTax.determination.withholdingRequired

    DecisionCode =
        $directTax.determination.decisionCode

    TaxAmount =
        $directTax.determination.calculation.taxAmount

    RatePercent =
        $directTax.determination.calculation.ratePercent

    WithholdingComputationApplicable =
        $directTax.determination.metadata.withholdingComputation.applicable

    WithholdingComputationTaxAmount =
        $directTax.determination.metadata.withholdingComputation.calculation.roundedTaxAmount

    WithholdingComputationRate =
        $directTax.determination.metadata.withholdingComputation.effectiveRate.effectiveRatePercent

    PostingInstructionGenerated =
        $directTax.determination.metadata.postingInstruction.generated

    PostingInstructionApplicable =
        $directTax.determination.metadata.postingInstruction.applicable

    PostingInstructionLines =
        $directTax.determination.metadata.postingInstruction.instruction.lines.Count
}

$summary | Format-List

$outputFolder = ".\test-output"

if (!(Test-Path $outputFolder)) {
    New-Item `
        -ItemType Directory `
        -Path $outputFolder | Out-Null
}

$timestamp =
    Get-Date -Format "yyyyMMdd_HHmmss"

$historyJson =
    Join-Path $outputFolder "purchase-invoice-direct-tax-$timestamp.json"

$latestJson =
    Join-Path $outputFolder "latest-purchase-invoice-direct-tax.json"

$fullJson =
    $post | ConvertTo-Json -Depth 100

$fullJson |
    Set-Content `
        -Path $historyJson `
        -Encoding UTF8

$fullJson |
    Set-Content `
        -Path $latestJson `
        -Encoding UTF8

Write-Host ""
Write-Host "Saved response to:" -ForegroundColor Yellow
Write-Host "  $historyJson"
Write-Host "  $latestJson"

Write-Host ""
Write-Host "Purchase Invoice Direct Tax integration test completed." `
    -ForegroundColor Green