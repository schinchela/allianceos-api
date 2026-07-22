$ErrorActionPreference = "Stop"

Write-Host "1. TypeScript compilation"
node node_modules/typescript/lib/tsc.js --noEmit

Write-Host "2. Required migrations"
$required = 191..197 | ForEach-Object { "{0:D4}" -f $_ }
foreach ($number in $required) {
  $found = Get-ChildItem .\migrations -Filter "$number*.sql"
  if (-not $found) { throw "Missing migration $number" }
  Write-Host "  Found $($found.Name)"
}

Write-Host "3. Finance tests present"
$tests = Get-ChildItem .\src\modules\finance -Recurse -Filter *.test.ts
Write-Host "  $($tests.Count) TypeScript test files found."

if (-not (npm pkg get scripts.test 2>$null) -or (npm pkg get scripts.test) -eq '{}') {
  Write-Warning "No executable npm test harness is configured. This is a v1 blocker."
}

Write-Host "Static verification complete. Runtime D1 acceptance testing is still required."
