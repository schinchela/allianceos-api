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
    "x-user-id" = "debit-note-test-user"
}

function Invoke-Api($Method, $Path, $Body = $null) {
    if ($null -eq $Body) {
        return Invoke-RestMethod `
            -Method $Method `
            -Uri "$BaseUrl$Path" `
            -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri "$BaseUrl$Path" `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 50)
}

$today = Get-Date -Format "yyyy-MM-dd"

Write-Host ""
Write-Host "Creating Debit Note..."

$create = Invoke-Api POST "/finance/debit-notes" @{
    organizationId  = $OrganizationId
    financialYearId = $FinancialYearId
    debitNoteDate   = $today

    partyId = $null

    debitAccountId = "fac_98ed1bfd666844d1aac022ec19200586"   # Rent Expense

    referenceNumber = "DN-SMOKE-001"

    narration = "Debit Note Smoke Test"

    lines = @(
        @{
            creditAccountId = "fac_f62bc3c9f5fd47ad8b7d2484d44cbd91"   # Sundry Creditors
            amount          = 1000
            taxAmount       = 0
            grossAmount     = 1000
            narration       = "Adjustment"
        }
    )
}

$noteId = $create.data.note.id

Write-Host "Validating..."

Invoke-Api POST "/finance/debit-notes/$noteId/validate" @{
    organizationId = $OrganizationId
} | Out-Null

Write-Host "Posting..."

$post = Invoke-Api POST "/finance/debit-notes/$noteId/post" @{
    organizationId = $OrganizationId
}

$post | ConvertTo-Json -Depth 25

Write-Host ""
Write-Host "Debit Note lifecycle completed successfully." -ForegroundColor Green