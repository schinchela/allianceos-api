$baseUrl = "http://127.0.0.1:8787"

$body = @{
  context = @{
    tenantId = "ASSOC_ROWEPAL"
    financeTenantId = "ft_a6b2b9cd562c43e6bb500ea9e45e7cfb"
    organizationId = "forg_c02f73cbd3d1465a89ad50b7138bee9d"
    financialYearId = "6c1a5600-a469-48e2-8d1c-b81bce848851"
    countryCode = "IN"
    lawCode = "INDIA_GST"
    lawVersion = "2017"
    transactionDate = "2026-07-05"
  }
  domain = "INDIRECT_TAX"
  transactionType = "SALES"
  taxDirection = "OUTPUT"
  supplier = @{
    isRegistered = $true
    taxRegistrationNumber = "29ABCDE1234F1Z5"
    stateCode = "29"
    countryCode = "IN"
  }
  recipient = @{
    isRegistered = $true
    taxRegistrationNumber = "27ABCDE1234F1Z5"
    stateCode = "27"
    countryCode = "IN"
  }
  sourceStateCode = "29"
  destinationStateCode = "27"
  placeOfSupplyStateCode = "27"
  lines = @(
    @{
      lineId = "1"
      itemType = "SERVICES"
      description = "Legal services"
      hsnOrSac = "9982"
      quantity = 1
      unitPrice = 1000
      taxableAmount = 1000
      taxRate = 18
      taxTreatment = "TAXABLE"
      metadata = @{
        supplierType = "ADVOCATE"
      }
    }
  )
  metadata = @{
    supplierType = "ADVOCATE"
    sac = "9982"
  }
} | ConvertTo-Json -Depth 60

$result = Invoke-RestMethod `
  -Method POST `
  -Uri "$baseUrl/finance/tax-determination/determine" `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body $body

$tests = @()

$tests += [PSCustomObject]@{
  Test = "Valuation taxable value"
  Expected = 1000
  Actual = $result.data.valuation.taxableValue
  Passed = ([decimal]$result.data.valuation.taxableValue -eq 1000)
}

$tests += [PSCustomObject]@{
  Test = "Rate"
  Expected = 18
  Actual = $result.data.rate.gstRate
  Passed = ([decimal]$result.data.rate.gstRate -eq 18)
}

$tests += [PSCustomObject]@{
  Test = "Reverse charge"
  Expected = "REVERSE_CHARGE"
  Actual = $result.data.reverseCharge.reverseChargeCode
  Passed = ($result.data.reverseCharge.reverseChargeCode -eq "REVERSE_CHARGE")
}

$tests += [PSCustomObject]@{
  Test = "RCM notification"
  Expected = "13/2017-CT(R)"
  Actual = $result.data.reverseCharge.notificationNumber
  Passed = ($result.data.reverseCharge.notificationNumber -eq "13/2017-CT(R)")
}

$tests += [PSCustomObject]@{
  Test = "Calculation adapter"
  Expected = "INDIA_GST_2017"
  Actual = $result.data.calculation.adapterCode
  Passed = ($result.data.calculation.adapterCode -eq "INDIA_GST_2017")
}

$tests += [PSCustomObject]@{
  Test = "Taxable amount"
  Expected = 1000
  Actual = $result.data.calculation.totalTaxableAmount
  Passed = ([decimal]$result.data.calculation.totalTaxableAmount -eq 1000)
}

$tests += [PSCustomObject]@{
  Test = "Tax amount"
  Expected = 180
  Actual = $result.data.calculation.totalTaxAmount
  Passed = ([decimal]$result.data.calculation.totalTaxAmount -eq 180)
}

$tests += [PSCustomObject]@{
  Test = "Gross amount"
  Expected = 1180
  Actual = $result.data.calculation.totalGrossAmount
  Passed = ([decimal]$result.data.calculation.totalGrossAmount -eq 1180)
}

$tests | Format-Table -AutoSize

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ("TOTAL : " + $tests.Count)
Write-Host ("PASSED: " + (($tests | Where-Object Passed).Count)) -ForegroundColor Green
Write-Host ("FAILED: " + (($tests | Where-Object {!$_.Passed}).Count)) -ForegroundColor Red
Write-Host "===================================================" -ForegroundColor Cyan