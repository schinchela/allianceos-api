param(
  [switch]$Apply
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $env:LOCALAPPDATA "Programs\Python\Python312\python.exe"
$script = Join-Path $PSScriptRoot "repair-hsn-sac-hierarchy.py"

if (-not (Test-Path $python)) {
  $pythonCommand = Get-Command python -ErrorAction SilentlyContinue
  if ($null -eq $pythonCommand) {
    throw "Python 3.12 was not found."
  }
  $python = $pythonCommand.Source
}

Push-Location $root
try {
  if ($Apply) {
    & $python $script --apply
  }
  else {
    & $python $script
  }

  if ($LASTEXITCODE -ne 0) {
    throw "Hierarchy repair utility failed with exit code $LASTEXITCODE."
  }
}
finally {
  Pop-Location
}
