# Arthavya HSN/SAC Population Package

This package normalizes the two supplied workbooks into reviewable India GST classification datasets.

## Generated catalogue

- HSN accepted: 21,926
- HSN rejected: 7
- SAC accepted: 803
- SAC rejected: 2
- SAC description differences requiring review: 198

See `reports/normalization-report.json` before import. Rows with unsupported code lengths are not imported. Rows with missing parent hierarchy nodes are retained but flagged in metadata because the source workbook may omit intermediate nodes.

## Copy into backend

Copy the package folders into the backend root. Also retain your existing `scripts/import-india-classifications.ps1` beside `scripts/import-canonical-hsn-sac.ps1`.

## Dry normalization

```powershell
python .\scripts\normalize-hsn-sac.py
```

## Import as reviewable batches (recommended first run)

```powershell
.\scripts\import-canonical-hsn-sac.ps1
```

## Import and activate only after reviewing reports and test output

```powershell
.\scripts\import-canonical-hsn-sac.ps1 -Activate
```

## Required verification

Run the existing backend tests:

```powershell
.\scripts\test-india-classification-import.ps1
.\scripts\test-india-classification-batch-activation.ps1
.\scripts\test-india-classification-routes.ps1
```

## Important

This package populates classification codes only. GST rate schedules remain a separate controlled dataset and should not be inferred from HSN/SAC descriptions.
