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
    "x-tenant-id"  = $TenantId
    "x-user-id"    = "direct-tax-test-user"
}

function Invoke-Api($Method,$Path,$Body=$null){

    $uri="$BaseUrl$Path"

    Write-Host "$Method $uri" -ForegroundColor DarkGray

    if($null -eq $Body){
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
    }

    return Invoke-RestMethod `
        -Method $Method `
        -Uri $uri `
        -Headers $headers `
        -Body ($Body | ConvertTo-Json -Depth 20)
}

function Assert-Ok($Response,$Label){

    if(-not $Response.success){
        throw "$Label failed"
    }

    Write-Host "PASS: $Label" -ForegroundColor Green
}

$today=(Get-Date).ToString("yyyy-MM-dd")

Write-Host ""
Write-Host "=== Direct Tax Certificate Test ===" -ForegroundColor Cyan

$create=Invoke-Api POST "/finance/direct-tax/certificates" @{

    organizationId=$OrganizationId
    financialYearId=$FinancialYearId

    certificateNumber="CERT-$([guid]::NewGuid().ToString('N').Substring(0,8))"

    certificateType="LOWER"

    authorityName="Income Tax Department"

    authorityReference="TEST"

    authorityOrderNumber="ORDER001"

    partyId="party-001"

    partyCode="P001"

    partyName="ABC Pvt Ltd"

    pan="ABCDE1234F"

    tan="HYDA12345B"

    residency="RESIDENT"

    withholdingCode="TDS_194J_PROFESSIONAL_SERVICES"

    paymentNatureCode="PROFESSIONAL_SERVICES"

    sectionReference="Section 194J"

    taxMechanism="WITHHOLDING"

    issueDate=$today

    effectiveFrom=$today

    effectiveTo="2027-03-31"

    approvedRatePercent=2

    approvedAmountLimit=1000000

    currencyCode="INR"

    remarks="Regression Test"

    metadata=@{
        source="Regression"
    }

}

Assert-Ok $create "Create certificate"

$id=$create.data.certificate.id

Write-Host "Certificate ID: $id" -ForegroundColor Yellow

$get=Invoke-Api GET "/finance/direct-tax/certificates/$id"

Assert-Ok $get "Get certificate"

$list=Invoke-Api GET "/finance/direct-tax/certificates?organizationId=$OrganizationId"

Assert-Ok $list "List certificates"

$remaining=Invoke-Api GET "/finance/direct-tax/certificates/$id/remaining"

Assert-Ok $remaining "Remaining amount"

Write-Host ""
Write-Host "Certificate regression completed successfully." -ForegroundColor Green