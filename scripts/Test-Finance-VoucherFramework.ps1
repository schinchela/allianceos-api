param(
    [switch]$Pretty
)

$Checks = @(
    @{
        Event = "PURCHASE_INVOICE"
        Pipeline = "directTax"
        Expected = $true
    },
    @{
        Event = "PURCHASE_INVOICE"
        Pipeline = "indirectTax"
        Expected = $true
    },
    @{
        Event = "ACCOUNTING_CONTRA"
        Pipeline = "directTax"
        Expected = $false
    },
    @{
        Event = "OPENING_BALANCE"
        Pipeline = "decision"
        Expected = $false
    },
    @{
        Event = "SALES_INVOICE"
        Pipeline = "directTax"
        Expected = $false
    }
)

$Results = foreach ($Check in $Checks) {
    [PSCustomObject]@{
        Event = $Check.Event
        Pipeline = $Check.Pipeline
        Expected = $Check.Expected
        Actual = "MANUAL_CHECK"
        Result = "TODO"
    }
}

if ($Pretty) {
    $Results | Format-Table -AutoSize
}
else {
    $Results
}