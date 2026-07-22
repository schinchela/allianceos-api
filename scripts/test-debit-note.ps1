param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851",
    [string]$ExpenseAccountId = "fac_98ed1bfd666844d1aac022ec19200586",
    [string]$CreditorAccountId = "fac_a6c879ff98f54bb6bf7d448b74518fe3"
)

$ErrorActionPreference = "Stop"

$headers = @{
    "Content-Type" = "application/json"
    "x-tenant-id"  = $TenantId
    "x-user-id"    = "regression-user"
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
        -Body ($Body | ConvertTo-Json -Depth 20)
}

function Assert-Ok($Response, $Label) {
    if (-not $Response.success) {
        throw "$Label failed."
    }

    Write-Host "PASS: $Label" -ForegroundColor Green
}

$today = (Get-Date).ToString("yyyy-MM-dd")
$ref = "TEST-DN-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Debit Note Individual Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/debit-notes" @{
    organizationId   = $OrganizationId
    financialYearId  = $FinancialYearId
    debitNoteDate    = $today
    partyId          = $null
    debitAccountId   = $ExpenseAccountId
    referenceNumber  = $ref
    narration        = "Individual debit note test"

    lines = @(
        @{
            creditAccountId = $CreditorAccountId
            amount          = 100
            grossAmount     = 100
            narration       = "Debit note test line"
        }
    )
}

Assert-Ok $create "Create"

$voucherId = $create.data.note.id
if (-not $voucherId) {
    $voucherId = $create.data.debitNote.id
}
if (-not $voucherId) {
    $voucherId = $create.data.voucher.id
}
if (-not $voucherId) {
    $voucherId = $create.data.voucher.document.id
}

Write-Host "Debit Note ID: $voucherId" -ForegroundColor Yellow

$validation = Invoke-Api GET "/finance/debit-notes/$($voucherId)/validation?organizationId=$($OrganizationId)"
Assert-Ok $validation "Validation calculation"

$validate = Invoke-Api POST "/finance/debit-notes/$($voucherId)/validate" @{
    organizationId = $OrganizationId
}
Assert-Ok $validate "Validate"

$get1 = Invoke-Api GET "/finance/debit-notes/$($voucherId)?organizationId=$($OrganizationId)"
Assert-Ok $get1 "Get after validate"

$post = Invoke-Api POST "/finance/debit-notes/$($voucherId)/post" @{
    organizationId = $OrganizationId
    postingDate    = $today
    narration      = "Debit Note Posting Test"
    settlements    = @()
}
Assert-Ok $post "Post"

$get2 = Invoke-Api GET "/finance/debit-notes/$($voucherId)?organizationId=$($OrganizationId)"
Assert-Ok $get2 "Get after post"

Write-Host ""
Write-Host "Debit note test completed successfully." -ForegroundColor Green