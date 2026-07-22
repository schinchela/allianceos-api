param(
    [string]$BaseUrl = "http://127.0.0.1:8787",
    [string]$TenantId = "ASSOC_ROWEPAL",
    [Parameter(Mandatory = $true)]
    [string]$InvoiceId,
    [switch]$Pretty
)

$Headers = @{
    "x-tenant-id" = "ASSOC_ROWEPAL"
    "x-finance-tenant-id" = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
    "x-organization-id" = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
   
}

try {
    $Response = Invoke-RestMethod `
        -Method POST `
        -Uri "$BaseUrl/finance/purchase/invoices/$InvoiceId/post" `
        -Headers $Headers `
        -ContentType "application/json"

   
    $Result = [PSCustomObject]@{
    Success = $Response.success
    InvoiceId = $Response.data.document.id
    Status = $Response.data.document.status

    FrameworkSuccess =
        $Response.data.frameworkExecution.success

    Decision =
        $Response.data.frameworkExecution.pipelineResults.decision.success

    Obligation =
        $Response.data.frameworkExecution.pipelineResults.obligation.success

    DirectTax =
        $Response.data.frameworkExecution.pipelineResults.directTax.success

    IndirectTax =
        $Response.data.frameworkExecution.pipelineResults.indirectTax.success

    Posting =
        $Response.data.frameworkExecution.pipelineResults.posting.success

    Ledger =
        $Response.data.frameworkExecution.pipelineResults.ledger.success

    Reporting =
        $Response.data.frameworkExecution.pipelineResults.reporting.success
    
}

    if ($Pretty) {
        $Result | Format-Table -AutoSize
    }
    else {
        $Result
    }
}
catch {
    [PSCustomObject]@{
        Success = $false
        InvoiceId = $InvoiceId
        Error = $_.Exception.Message
    }
}