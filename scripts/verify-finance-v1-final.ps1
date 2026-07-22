$ErrorActionPreference = "Stop"

Write-Host "1. Installing package dependencies" -ForegroundColor Cyan
npm install

Write-Host "2. TypeScript compilation" -ForegroundColor Cyan
npx tsc --noEmit

Write-Host "3. Finance unit and contract tests" -ForegroundColor Cyan
npm test

Write-Host "4. Local D1 integrity checks" -ForegroundColor Cyan
npx wrangler d1 execute DB --local --file=./scripts/finance-v1-integrity-checks.sql

Write-Host "Finance v1 verification completed." -ForegroundColor Green
Write-Host "Every issue_count should be 0. Non-zero values require investigation before production sign-off." -ForegroundColor Yellow
