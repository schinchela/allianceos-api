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
    "x-user-id" = "credit-note-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    if ($null -eq $Body) {
        return Invoke-RestMethod -Method $Method -Uri "$BaseUrl$Path" -Headers $headers
    }

    $json = $Body | ConvertTo-Json -Depth 50 -Compress

    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers `
        -Body $json
}

$today = Get-Date -Format "yyyy-MM-dd"

Write-Host ""
Write-Host "Creating Credit Note..."

$createBody = [ordered]@{
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    creditNoteDate = $today
    creditNoteType = "CUSTOMER"
    creditAccountId = "fac_841f38685cc141c786c854db034b6f0a"
    referenceNumber = "CN-SMOKE-$([guid]::NewGuid().ToString('N').Substring(0,8))"
    narration = "Credit Note Smoke Test"
    lines = [object[]]@(
        [ordered]@{
            debitAccountId = "fac_a6c879ff98f54bb6bf7d448b74518fe3"
            amount = 1000
            taxAmount = 0
            grossAmount = 1000
            narration = "Customer adjustment"
        }
    )
}

$create = Invoke-Api POST "/finance/credit-notes" $createBody
$noteId = $create.data.note.id

Write-Host "Credit Note ID: $noteId"

Write-Host "Validating..."

Invoke-Api POST "/finance/credit-notes/$noteId/validate" @{
    organizationId = $OrganizationId
} | Out-Null


Write-Host "Posting..."

$post = Invoke-Api POST "/finance/credit-notes/$noteId/post" @{
    organizationId = $OrganizationId
}

$post | ConvertTo-Json -Depth 25

Write-Host ""
Write-Host "Credit Note lifecycle completed successfully." -ForegroundColor Green