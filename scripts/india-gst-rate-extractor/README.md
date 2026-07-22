# Arthavya India GST Rate Extractor

This package creates a lossless statutory source dataset from GST notification PDFs,
normalizes machine-representable HSN/SAC rules into the existing Arthavya classification-rate
import shape, and produces validation and manual-review reports.

## Safety rules

- Extraction never activates a legislative dataset.
- Ambiguous legal expressions remain flagged for manual review.
- One statutory source row is retained even when normalization expands it into several records.
- Source file checksum, page, notification serial number, conditions, exclusions and raw text are retained.
- OCR is not used by this package. PDFs must contain usable text.
- Any validation error blocks normalized output from being treated as import-ready.

## Install

From:

```text
scripts\india-gst-rate-extractor
```

run:

```powershell
npm install
npm run typecheck
npm test
```

## 1. Extract a notification

```powershell
npm run extract -- `
  --pdf "D:\path\notification.pdf" `
  --output "..\..\..\data\statutory-sources\india\gst\rates\canonical\notification.json" `
  --authority "Central Board of Indirect Taxes and Customs" `
  --source-tier "PROFESSIONAL_BODY_REPRODUCTION" `
  --verification-status "PENDING_OFFICIAL_GAZETTE_CROSSCHECK" `
  --notification-number "09/2025-Integrated Tax (Rate)" `
  --notification-date "2025-09-17" `
  --notification-type "INTEGRATED_TAX_RATE" `
  --effective-from "2025-09-22" `
  --classification-system "HSN"
```

The extractor creates candidate statutory rows. It deliberately flags rows that cannot be
safely interpreted from text layout.

## 2. Normalize

```powershell
npm run normalize -- `
  --input "..\..\..\data\statutory-sources\india\gst\rates\canonical\notification.json" `
  --output "..\..\..\data\statutory-sources\india\gst\rates\normalized\notification.dataset.json" `
  --source-version "2025-09-operative" `
  --law-version "GST-2017"
```

Normalization expands simple multi-code source rows into individual import records. Complex
exceptions and description-only rules are retained as manual-review issues rather than silently
converted to unsafe prefix matches.

## 3. Validate

```powershell
npm run validate -- `
  --input "..\..\..\data\statutory-sources\india\gst\rates\normalized\notification.dataset.json" `
  --report "..\..\..\data\statutory-sources\india\gst\rates\validation-reports\notification.validation.json"
```

## 4. Backend preview/import

Use the corrected repository script:

```text
scripts\import-india-gst-rates.ps1
```

It blocks activation, preserves record metadata and refuses to continue when any local or backend
validation rejection exists.

## Important limitation

PDF table layouts vary. This initial package provides deterministic text extraction and conservative
row candidates. Notification-specific table profiles should be added only after inspecting the
actual extracted page text. It does not claim that every legal condition can be machine-resolved.
