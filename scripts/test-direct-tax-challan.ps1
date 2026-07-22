param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [string]$OrganizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d",
    [string]$FinancialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851"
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
$challanNumber = "DTX-CH-$([guid]::NewGuid().ToString('N').Substring(0,8))"

Write-Host ""
Write-Host "=== Direct Tax Challan Test ===" -ForegroundColor Cyan

$create = Invoke-Api POST "/finance/direct-tax/challans" @{
    organizationId = $OrganizationId
    financialYearId = $FinancialYearId
    challanNumber = $challanNumber
    challanCode = "281"
    sectionReference = "Section 393 - TDS on fees for professional or technical services"
    legacySectionReference = "Section 194J"
    assessmentYear = "2026-27"
    taxPeriodFrom = $today
    taxPeriodTo = $today
    dueDate = $today
    remarks = "Direct tax challan regression test"
    metadata = @{
        source = "direct-tax-challan-test"
    }
    lines = @(
        @{
            sourceType = "MANUAL"
            sourceDocumentId = "dtx-smoke-purchase-001"
            sourceLineId = "dtx-smoke-line-001"
            partyId = "dtx-smoke-party-001"
            partyName = "Direct Tax Smoke Vendor"
            pan = "ABCDE1234F"
            paymentNatureCode = "PROFESSIONAL_SERVICES"
            withholdingCode = "TDS_194J_PROFESSIONAL_SERVICES"
            challanCode = "281"
            sectionReference = "Section 393 - TDS on fees for professional or technical services"
            legacySectionReference = "Section 194J"
            taxableAmount = 100000
            taxAmount = 10000
            surchargeAmount = 0
            cessAmount = 0
            interestAmount = 0
            penaltyAmount = 0
            feeAmount = 0
            metadata = @{
                source = "direct-tax-challan-test-line"
            }
        }
    )
}

Assert-Ok $create "Create challan"

$challanId = $create.data.challan.id
Write-Host "Challan ID: $challanId" -ForegroundColor Yellow

$get1 = Invoke-Api GET "/finance/direct-tax/challans/$($challanId)"
Assert-Ok $get1 "Get challan"

$ready = Invoke-Api POST "/finance/direct-tax/challans/$($challanId)/ready"
Assert-Ok $ready "Mark ready"

$submit = Invoke-Api POST "/finance/direct-tax/challans/$($challanId)/submit"
Assert-Ok $submit "Mark submitted"

$paid = Invoke-Api POST "/finance/direct-tax/challans/$($challanId)/paid" @{
    paymentDate = $today
    cin = "CIN$([guid]::NewGuid().ToString('N').Substring(0,10))"
    bsrCode = "1234567"
    bankReferenceNumber = "DTX-BANK-$([guid]::NewGuid().ToString('N').Substring(0,8))"
    remarks = "Paid from regression test"
}
Assert-Ok $paid "Mark paid"

$list = Invoke-Api GET "/finance/direct-tax/challans?organizationId=$($OrganizationId)&financialYearId=$($FinancialYearId)"
Assert-Ok $list "List challans"

Write-Host ""
Write-Host "Direct Tax challan test completed successfully." -ForegroundColor Green