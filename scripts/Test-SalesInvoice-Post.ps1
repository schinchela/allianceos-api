param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [Parameter(Mandatory = $true)]
    [string]$InvoiceId,
    [switch]$Pretty
)

$Headers = @{
    "x-tenant-id" = "ASSOC_ROWEPAL"
    "x-finance-tenant-id" = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
    "x-organization-id" = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
    "x-user-id" = "system"
}

try {
    $Body = @{
        action = "POST"
    } | ConvertTo-Json -Depth 10

    $Response = Invoke-RestMethod `
        -Method POST `
        -Uri "$BaseUrl/finance/sales/invoices/$InvoiceId/transition" `
        -Headers $Headers `
        -Body $Body `
        -ContentType "application/json"

    $Execution = $Response.data.frameworkExecution
    $Pipelines = $Execution.pipelineResults

    $Result = [PSCustomObject]@{
        Success = $Response.success
        InvoiceId = $Response.data.document.id
        Status = $Response.data.document.status
        FrameworkSuccess = $Execution.success
        Decision = $Pipelines.decision.success
        Obligation = $Pipelines.obligation.success
        DirectTax = $Pipelines.directTax.success
        IndirectTax = $Pipelines.indirectTax.success
        Posting = $Pipelines.posting.success
        Ledger = $Pipelines.ledger.success
        Reporting = $Pipelines.reporting.success
    }

    if ($Pretty) {
        $Result | Format-List
    }
    else {
        $Result
    }
}
catch {
    $Body = ""

    if ($_.Exception.Response) {
        $Reader = New-Object System.IO.StreamReader(
            $_.Exception.Response.GetResponseStream()
        )

        $Body = $Reader.ReadToEnd()
    }

    [PSCustomObject]@{
        Success = $false
        InvoiceId = $InvoiceId
        Error = $_.Exception.Message
        Response = $Body
    } | Format-List
}