from __future__ import annotations

import argparse
import csv
import datetime as dt
import hashlib
import json
import re
import shutil
import sys
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path
from typing import Any, Iterable

BASE = Path(__file__).resolve().parents[1]
CANONICAL_DIR = BASE / "data" / "canonical"
REPORTS_DIR = BASE / "reports"
BACKUP_DIR = BASE / "classification-hierarchy-backups"

DATASETS = {
    "HSN": CANONICAL_DIR / "india-hsn-canonical.dataset.json",
    "SAC": CANONICAL_DIR / "india-sac-canonical.dataset.json",
}

SOURCE_WORKBOOKS = [
    BASE / "HSN_SAC(1).xlsx",
    BASE / "HSN_SAC.xlsx",
    BASE / "Classification Scheme for Services under GST(1).xlsx",
    BASE / "Classification Scheme for Services under GST.xlsx",
]

PARENT_LENGTH = {
    "HSN": {4: 2, 6: 4, 8: 6},
    "SAC": {4: 2, 5: 4, 6: 5},
}

LEVEL_BY_LENGTH = {
    "HSN": {2: "CHAPTER", 4: "HEADING", 6: "SUBHEADING", 8: "TARIFF_ITEM"},
    "SAC": {2: "CHAPTER", 4: "GROUP", 5: "CLASS", 6: "CODE"},
}

# Codes identified during review as structurally suspicious. The utility will
# not invent parents for these children and will block --apply until they are
# resolved in the source workbook and removed from this report.
SUSPECT_HSN_CHILD_CODES = {
    "504004", "504005",
    "505902", "505903", "505909",
    "506101", "506102", "506103", "506104",
    "506901", "506909",
    "713909",
    "802901",
    "909101", "909102",
    "909301", "909302",
    "909501", "909502",
    "52805120",
    "75122099",
}

GENERIC_WORDS = {
    "OTHER", "OTHERS", "THE", "AND", "OR", "OF", "IN", "UNDER", "INCLUDING",
    "FOR", "WITH", "WITHOUT", "NOT", "ELSEWHERE", "SPECIFIED", "INCLUDED",
}

def normalize_code(value: Any) -> str:
    if value is None:
        return ""
    text = str(value).strip()
    if text.endswith(".0") and text[:-2].isdigit():
        text = text[:-2]
    return re.sub(r"\D", "", text)

def clean_text(value: Any) -> str:
    if value is None:
        return ""
    text = str(value)
    text = text.replace("_x000D_", " ").replace("\r", " ").replace("\n", " ")
    text = re.sub(r"\s+", " ", text).strip(" \t-–—:;")
    return text

def usable_description(value: str) -> bool:
    text = clean_text(value)
    return bool(text and text not in {"-", "--", "---"} and len(text) >= 3)

def read_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    try:
        root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
    except KeyError:
        return []
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    values: list[str] = []
    for si in root.findall(f"{ns}si"):
        values.append("".join(t.text or "" for t in si.iter(f"{ns}t")))
    return values

def workbook_sheet_paths(zf: zipfile.ZipFile) -> list[tuple[str, str]]:
    main_ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    rel_ns = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
    pkg_rel_ns = "{http://schemas.openxmlformats.org/package/2006/relationships}"

    workbook = ET.fromstring(zf.read("xl/workbook.xml"))
    rels = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
    targets = {
        rel.attrib["Id"]: rel.attrib["Target"]
        for rel in rels.findall(f"{pkg_rel_ns}Relationship")
    }

    result: list[tuple[str, str]] = []
    sheets = workbook.find(f"{main_ns}sheets")
    if sheets is None:
        return result
    for sheet in sheets:
        name = sheet.attrib.get("name", "")
        rid = sheet.attrib.get(f"{rel_ns}id", "")
        target = targets.get(rid, "")
        if not target:
            continue
        if target.startswith("/"):
            path = target.lstrip("/")
        else:
            path = "xl/" + target.lstrip("/")
        result.append((name, path))
    return result

def column_index(cell_ref: str) -> int:
    letters = re.match(r"[A-Z]+", cell_ref.upper())
    if not letters:
        return 0
    value = 0
    for ch in letters.group(0):
        value = value * 26 + (ord(ch) - 64)
    return value - 1

def read_xlsx_rows(path: Path) -> Iterable[tuple[str, int, list[str]]]:
    with zipfile.ZipFile(path) as zf:
        shared = read_shared_strings(zf)
        ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
        for sheet_name, sheet_path in workbook_sheet_paths(zf):
            try:
                root = ET.fromstring(zf.read(sheet_path))
            except KeyError:
                continue
            sheet_data = root.find(f"{ns}sheetData")
            if sheet_data is None:
                continue
            for row in sheet_data.findall(f"{ns}row"):
                cells: dict[int, str] = {}
                for cell in row.findall(f"{ns}c"):
                    idx = column_index(cell.attrib.get("r", "A1"))
                    cell_type = cell.attrib.get("t")
                    value_node = cell.find(f"{ns}v")
                    inline = cell.find(f"{ns}is")
                    value = ""
                    if cell_type == "s" and value_node is not None:
                        try:
                            value = shared[int(value_node.text or "0")]
                        except (ValueError, IndexError):
                            value = ""
                    elif cell_type == "inlineStr" and inline is not None:
                        value = "".join(t.text or "" for t in inline.iter(f"{ns}t"))
                    elif value_node is not None:
                        value = value_node.text or ""
                    cells[idx] = value
                if cells:
                    max_idx = max(cells)
                    yield sheet_name, int(row.attrib.get("r", "0")), [
                        cells.get(i, "") for i in range(max_idx + 1)
                    ]

def build_source_description_map() -> dict[str, list[dict[str, Any]]]:
    candidates: dict[str, list[dict[str, Any]]] = {}
    for workbook in SOURCE_WORKBOOKS:
        if not workbook.exists():
            continue
        try:
            rows = list(read_xlsx_rows(workbook))
        except Exception as exc:
            print(f"WARNING: could not read {workbook.name}: {exc}", file=sys.stderr)
            continue

        for sheet_name, row_no, row in rows:
            if not row:
                continue
            for idx, raw in enumerate(row):
                code = normalize_code(raw)
                if len(code) not in {2, 4, 5, 6, 8}:
                    continue
                nearby = [clean_text(v) for v in row[idx + 1 : idx + 4] if clean_text(v)]
                description = next((v for v in nearby if usable_description(v)), "")
                if not description:
                    continue
                candidates.setdefault(code, []).append({
                    "description": description,
                    "workbook": workbook.name,
                    "sheet": sheet_name,
                    "row": row_no,
                })
    return candidates

def longest_common_word_prefix(descriptions: list[str]) -> str:
    token_lists = [
        re.findall(r"[A-Za-z0-9%]+(?:[-'][A-Za-z0-9]+)?", clean_text(d))
        for d in descriptions
        if usable_description(d)
    ]
    if not token_lists:
        return ""
    prefix: list[str] = []
    for values in zip(*token_lists):
        folded = {v.casefold() for v in values}
        if len(folded) != 1:
            break
        prefix.append(values[0])
    while prefix and prefix[-1].upper() in GENERIC_WORDS:
        prefix.pop()
    text = " ".join(prefix).strip()
    if len(prefix) < 3 or len(text) < 12:
        return ""
    return text

def choose_description(
    system: str,
    parent_code: str,
    children: list[dict[str, Any]],
    records_by_code: dict[str, dict[str, Any]],
    source_map: dict[str, list[dict[str, Any]]],
) -> tuple[str, str, str, str]:
    exact = [
        item for item in source_map.get(parent_code, [])
        if usable_description(item["description"])
    ]
    if exact:
        counts = Counter(clean_text(item["description"]) for item in exact)
        selected, _ = counts.most_common(1)[0]
        source = next(item for item in exact if clean_text(item["description"]) == selected)
        return (
            selected,
            "SOURCE_WORKBOOK_EXACT",
            "HIGH",
            f'{source["workbook"]} / {source["sheet"]} / row {source["row"]}',
        )

    common = longest_common_word_prefix([child.get("description", "") for child in children])
    if common:
        return common, "CHILD_COMMON_PREFIX", "MEDIUM", "Derived from common child description prefix"

    parent_len = PARENT_LENGTH[system].get(len(parent_code))
    grandparent_code = parent_code[:parent_len] if parent_len else ""
    grandparent = records_by_code.get(grandparent_code)
    grand_desc = clean_text(grandparent.get("description", "")) if grandparent else ""
    level = LEVEL_BY_LENGTH[system][len(parent_code)].replace("_", " ").title()

    if usable_description(grand_desc):
        description = f"{level} {parent_code} under {grand_desc}"
    else:
        description = f"{system} {level.lower()} {parent_code}"

    return description, "STRUCTURAL_FALLBACK", "LOW", "Neutral non-statutory hierarchy description"

def hierarchy_fields(system: str, code: str) -> dict[str, Any]:
    length = len(code)
    if system == "HSN":
        return {
            "sectionCode": None,
            "chapterCode": code[:2],
            "headingCode": code[:4] if length >= 4 else None,
            "subheadingCode": code[:6] if length >= 6 else None,
            "tariffItemCode": code if length == 8 else None,
        }
    return {
        "sectionCode": None,
        "chapterCode": code[:2],
        "headingCode": code[:4] if length >= 4 else None,
        "subheadingCode": code[:5] if length >= 5 else None,
        "tariffItemCode": code if length == 6 else None,
    }

def expected_parent(system: str, code: str) -> str | None:
    target = PARENT_LENGTH[system].get(len(code))
    return code[:target] if target else None

def sort_key(record: dict[str, Any]) -> tuple[int, str]:
    code = normalize_code(record.get("code"))
    return (len(code), code)

def canonical_checksum(records: list[dict[str, Any]]) -> str:
    payload = json.dumps(
        records,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()

def write_csv(path: Path, rows: list[dict[str, Any]], fields: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)

def repair_dataset(
    system: str,
    dataset_path: Path,
    source_map: dict[str, list[dict[str, Any]]],
    generated_at: str,
) -> tuple[
    dict[str, Any],
    list[dict[str, Any]],
    list[dict[str, Any]],
    dict[str, Any],
]:
    dataset = json.loads(dataset_path.read_text(encoding="utf-8-sig"))
    records = dataset.get("records", [])
    records_by_code = {
        normalize_code(record.get("code")): record
        for record in records
        if normalize_code(record.get("code"))
    }

    generated: list[dict[str, Any]] = []
    suspects: list[dict[str, Any]] = []
    suspect_seen: set[str] = set()
    pass_number = 0

    while True:
        pass_number += 1
        missing: dict[str, list[dict[str, Any]]] = {}
        for record in list(records_by_code.values()):
            code = normalize_code(record.get("code"))
            parent = expected_parent(system, code)
            if not parent or parent in records_by_code:
                continue

            if system == "HSN" and code in SUSPECT_HSN_CHILD_CODES:
                if code not in suspect_seen:
                    suspects.append({
                        "classificationSystem": system,
                        "childCode": code,
                        "missingParentCode": parent,
                        "hierarchyLevel": record.get("hierarchyLevel", ""),
                        "description": clean_text(record.get("description", "")),
                        "reason": "SUSPECT_CODE_STRUCTURE",
                        "recommendedAction": "VERIFY_AND_CORRECT_SOURCE_CODE",
                        "sourceSerialNumber": record.get("sourceSerialNumber") or "",
                    })
                    suspect_seen.add(code)
                continue

            missing.setdefault(parent, []).append(record)

        if not missing:
            break

        for parent_code in sorted(missing, key=lambda value: (len(value), value)):
            children = missing[parent_code]
            description, method, confidence, evidence = choose_description(
                system,
                parent_code,
                children,
                records_by_code,
                source_map,
            )
            parent = expected_parent(system, parent_code)
            fields = hierarchy_fields(system, parent_code)
            source_effective_from = next(
                (child.get("effectiveFrom") for child in children if child.get("effectiveFrom")),
                dataset.get("effectiveFrom", "2017-07-01"),
            )

            record = {
                "code": parent_code,
                "description": description,
                "shortDescription": description if len(description) <= 120 else None,
                "parentCode": parent,
                "hierarchyLevel": LEVEL_BY_LENGTH[system][len(parent_code)],
                **fields,
                "unitOfQuantityCode": None,
                "keywords": [],
                "sourceSerialNumber": None,
                "sourceNote": (
                    "Generated structural hierarchy node. Description is not a substituted "
                    "statutory tariff text unless generationMethod is SOURCE_WORKBOOK_EXACT."
                ),
                "effectiveFrom": source_effective_from,
                "effectiveTo": None,
                "active": True,
                "metadata": {
                    "generatedHierarchyNode": True,
                    "generationMethod": method,
                    "confidence": confidence,
                    "evidence": evidence,
                    "childCount": len(children),
                    "sampleChildCodes": [
                        normalize_code(child.get("code")) for child in children[:10]
                    ],
                    "generatedAt": generated_at,
                    "reviewRequired": confidence != "HIGH",
                },
            }
            records_by_code[parent_code] = record
            generated.append({
                "classificationSystem": system,
                "generatedCode": parent_code,
                "hierarchyLevel": record["hierarchyLevel"],
                "parentCode": parent or "",
                "description": description,
                "generationMethod": method,
                "confidence": confidence,
                "evidence": evidence,
                "childCount": len(children),
                "sampleChildCodes": ", ".join(
                    normalize_code(child.get("code")) for child in children[:10]
                ),
                "passNumber": pass_number,
            })

    repaired_records = sorted(records_by_code.values(), key=sort_key)
    remaining_missing = []
    for record in repaired_records:
        code = normalize_code(record.get("code"))
        parent = expected_parent(system, code)
        if parent and parent not in records_by_code:
            remaining_missing.append({
                "code": code,
                "parentCode": parent,
                "guardedSuspect": system == "HSN" and code in SUSPECT_HSN_CHILD_CODES,
            })

    dataset["records"] = repaired_records
    dataset["checksumSha256"] = canonical_checksum(repaired_records)
    dataset["sourceVersion"] = f'{dataset.get("sourceVersion", "unknown")}-hierarchy-repaired'
    dataset["datasetId"] = f'{dataset.get("datasetId", system.lower())}-hierarchy-repaired-{generated_at[:10]}'
    metadata = dataset.setdefault("metadata", {})
    metadata.update({
        "hierarchyRepairApplied": True,
        "hierarchyRepairGeneratedAt": generated_at,
        "generatedHierarchyNodeCount": len(generated),
        "hierarchyRepairReviewRequired": any(
            row["confidence"] != "HIGH" for row in generated
        ),
    })

    summary = {
        "classificationSystem": system,
        "originalRecordCount": len(records),
        "generatedParentCount": len(generated),
        "repairedRecordCount": len(repaired_records),
        "remainingMissingParentCount": len(remaining_missing),
        "guardedSuspectCount": len(suspects),
        "safeHierarchyComplete": len(remaining_missing) == len(suspects),
        "generatedByConfidence": dict(Counter(row["confidence"] for row in generated)),
        "generatedByMethod": dict(Counter(row["generationMethod"] for row in generated)),
        "checksumSha256": dataset["checksumSha256"],
    }
    return dataset, generated, suspects, summary

def main() -> int:
    parser = argparse.ArgumentParser(
        description="Repair missing HSN/SAC hierarchy parent nodes with auditable provenance."
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Back up and replace canonical dataset files after generating review outputs.",
    )
    args = parser.parse_args()

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    generated_at = dt.datetime.now(dt.timezone.utc).isoformat()
    timestamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    source_map = build_source_description_map()

    all_generated: list[dict[str, Any]] = []
    all_suspects: list[dict[str, Any]] = []
    summaries: dict[str, Any] = {
        "generatedAt": generated_at,
        "applyRequested": args.apply,
        "sourceWorkbooksFound": [
            str(path) for path in SOURCE_WORKBOOKS if path.exists()
        ],
        "datasets": {},
    }
    repaired_paths: dict[str, Path] = {}

    for system, source_path in DATASETS.items():
        if not source_path.exists():
            raise FileNotFoundError(f"Missing canonical dataset: {source_path}")

        repaired, generated, suspects, summary = repair_dataset(
            system,
            source_path,
            source_map,
            generated_at,
        )
        repaired_path = source_path.with_name(
            source_path.name.replace(".dataset.json", ".hierarchy-repaired.dataset.json")
        )
        repaired_path.write_text(
            json.dumps(repaired, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        repaired_paths[system] = repaired_path
        all_generated.extend(generated)
        all_suspects.extend(suspects)
        summaries["datasets"][system] = summary
        summaries["datasets"][system]["reviewFile"] = str(repaired_path)

    review_path = REPORTS_DIR / "hsn-sac-generated-parent-review.csv"
    write_csv(
        review_path,
        all_generated,
        [
            "classificationSystem",
            "generatedCode",
            "hierarchyLevel",
            "parentCode",
            "description",
            "generationMethod",
            "confidence",
            "evidence",
            "childCount",
            "sampleChildCodes",
            "passNumber",
        ],
    )

    low_confidence_path = REPORTS_DIR / "hsn-sac-low-confidence-parents.csv"
    write_csv(
        low_confidence_path,
        [row for row in all_generated if row["confidence"] == "LOW"],
        [
            "classificationSystem",
            "generatedCode",
            "hierarchyLevel",
            "parentCode",
            "description",
            "generationMethod",
            "confidence",
            "evidence",
            "childCount",
            "sampleChildCodes",
            "passNumber",
        ],
    )

    suspect_path = REPORTS_DIR / "hsn-sac-suspect-code-review.csv"
    write_csv(
        suspect_path,
        all_suspects,
        [
            "classificationSystem",
            "childCode",
            "missingParentCode",
            "hierarchyLevel",
            "description",
            "reason",
            "recommendedAction",
            "sourceSerialNumber",
        ],
    )
    summaries["suspectCodeReviewFile"] = str(suspect_path)
    summaries["unresolvedSuspectCount"] = len(all_suspects)

    if args.apply and all_suspects:
        summaries["applied"] = False
        summaries["applyBlocked"] = True
        summary_path = REPORTS_DIR / "hsn-sac-hierarchy-repair-summary.json"
        summary_path.write_text(
            json.dumps(summaries, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(json.dumps(summaries, ensure_ascii=False, indent=2))
        print()
        print(f"Suspect-code review: {suspect_path}")
        print("APPLY BLOCKED. Correct the suspect source codes, regenerate the canonical datasets, and rerun preview.")
        return 2

    if args.apply:
        backup_root = BACKUP_DIR / timestamp
        backup_root.mkdir(parents=True, exist_ok=True)
        for system, source_path in DATASETS.items():
            backup_path = backup_root / source_path.name
            shutil.copy2(source_path, backup_path)
            shutil.copy2(repaired_paths[system], source_path)
        summaries["backupDirectory"] = str(backup_root)
        summaries["applied"] = True
    else:
        summaries["applied"] = False

    summary_path = REPORTS_DIR / "hsn-sac-hierarchy-repair-summary.json"
    summary_path.write_text(
        json.dumps(summaries, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(json.dumps(summaries, ensure_ascii=False, indent=2))
    print()
    print(f"Review CSV: {review_path}")
    print(f"Low-confidence CSV: {low_confidence_path}")
    print(f"Suspect-code review: {suspect_path}")
    print(f"Summary: {summary_path}")
    if not args.apply:
        print()
        if all_suspects:
            print(
                "PREVIEW ONLY. Safe parents were generated, but --apply remains blocked "
                "until suspect source codes are corrected."
            )
        else:
            print("PREVIEW ONLY. Review the CSV files, then rerun with --apply.")
    else:
        print()
        print("Canonical files replaced after backup. Run normalization/import preview next.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
