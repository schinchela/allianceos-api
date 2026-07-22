param(
  [string]$DatabaseBinding = "DB",
  [switch]$Remote
)

$ErrorActionPreference = "Stop"

function Invoke-D1JsonQuery {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Sql
  )

  $arguments = @(
    "wrangler",
    "d1",
    "execute",
    $DatabaseBinding
  )

  if ($Remote) {
    $arguments += "--remote"
  }

  $arguments += @(
    "--command",
    $Sql,
    "--json"
  )

  $output = & npx @arguments

  if ($LASTEXITCODE -ne 0) {
    throw "Wrangler D1 query failed."
  }

  if (
    $null -eq $output -or
    @($output).Count -eq 0
  ) {
    return @()
  }

  return (
    $output |
      Out-String |
      ConvertFrom-Json
  )
}

function Get-D1Rows {
  param(
    [Parameter(Mandatory = $true)]
    [object]$Payload
  )

  $rows = @()

  foreach ($entry in @($Payload)) {
    if ($null -ne $entry.results) {
      $rows += @($entry.results)
    }
  }

  return $rows
}

$duplicateQuery = (
  "SELECT document_type, document_id, document_line_id, " +
  "snapshot_status, COUNT(*) AS row_count " +
  "FROM finance_transaction_statutory_snapshots " +
  "GROUP BY document_type, document_id, document_line_id, " +
  "snapshot_status HAVING COUNT(*) > 1;"
)

Write-Host "Checking duplicate statutory snapshot states..."

$duplicatePayload =
  Invoke-D1JsonQuery `
    -Sql $duplicateQuery

$duplicateRows =
  Get-D1Rows `
    -Payload $duplicatePayload

if ($duplicateRows.Count -gt 0) {
  $duplicateRows |
    Format-Table -AutoSize

  throw (
    "Snapshot integrity failed: duplicate document-line status rows exist."
  )
}

Write-Host "PASS: No duplicate statutory snapshot status rows."

$countQuery = (
  "SELECT snapshot_status, COUNT(*) AS row_count " +
  "FROM finance_transaction_statutory_snapshots " +
  "GROUP BY snapshot_status ORDER BY snapshot_status;"
)

$countPayload =
  Invoke-D1JsonQuery `
    -Sql $countQuery

$countRows =
  Get-D1Rows `
    -Payload $countPayload

Write-Host ""
Write-Host "Snapshot lifecycle counts:"

if ($countRows.Count -eq 0) {
  Write-Host "No statutory snapshots exist yet."
}
else {
  $countRows |
    Format-Table -AutoSize
}

Write-Host ""
Write-Host "PASS: Statutory snapshot integrity verification completed."
