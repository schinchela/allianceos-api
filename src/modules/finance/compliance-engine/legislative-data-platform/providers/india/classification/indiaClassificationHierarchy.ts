import type {
  LegislativeClassificationHierarchyLevel,
} from "../../../classification";

import type {
  IndiaClassificationDatasetSystem,
} from "./indiaClassificationDataset.types";

export interface IndiaClassificationHierarchy {
  hierarchyLevel:
    LegislativeClassificationHierarchyLevel;
  parentCode: string | null;
  sectionCode: string | null;
  chapterCode: string | null;
  headingCode: string | null;
  subheadingCode: string | null;
  tariffItemCode: string | null;
}

function hsnHierarchy(
  code: string,
): IndiaClassificationHierarchy {
  const length = code.length;

  if (length <= 2) {
    return {
      hierarchyLevel: "CHAPTER",
      parentCode: null,
      sectionCode: null,
      chapterCode: code,
      headingCode: null,
      subheadingCode: null,
      tariffItemCode: null,
    };
  }

  if (length <= 4) {
    return {
      hierarchyLevel: "HEADING",
      parentCode: code.slice(0, 2),
      sectionCode: null,
      chapterCode: code.slice(0, 2),
      headingCode: code,
      subheadingCode: null,
      tariffItemCode: null,
    };
  }

  if (length <= 6) {
    return {
      hierarchyLevel: "SUBHEADING",
      parentCode: code.slice(0, 4),
      sectionCode: null,
      chapterCode: code.slice(0, 2),
      headingCode: code.slice(0, 4),
      subheadingCode: code,
      tariffItemCode: null,
    };
  }

  return {
    hierarchyLevel: "TARIFF_ITEM",
    parentCode: code.slice(0, 6),
    sectionCode: null,
    chapterCode: code.slice(0, 2),
    headingCode: code.slice(0, 4),
    subheadingCode: code.slice(0, 6),
    tariffItemCode: code,
  };
}

function sacHierarchy(
  code: string,
): IndiaClassificationHierarchy {
  const length = code.length;

  if (length <= 2) {
    return {
      hierarchyLevel: "CHAPTER",
      parentCode: null,
      sectionCode: null,
      chapterCode: code,
      headingCode: null,
      subheadingCode: null,
      tariffItemCode: null,
    };
  }

  if (length <= 4) {
    return {
      hierarchyLevel: "GROUP",
      parentCode: code.slice(0, 2),
      sectionCode: null,
      chapterCode: code.slice(0, 2),
      headingCode: code,
      subheadingCode: null,
      tariffItemCode: null,
    };
  }

  if (length <= 5) {
    return {
      hierarchyLevel: "CLASS",
      parentCode: code.slice(0, 4),
      sectionCode: null,
      chapterCode: code.slice(0, 2),
      headingCode: code.slice(0, 4),
      subheadingCode: code,
      tariffItemCode: null,
    };
  }

  return {
    hierarchyLevel: "CODE",
    parentCode: code.slice(0, 5),
    sectionCode: null,
    chapterCode: code.slice(0, 2),
    headingCode: code.slice(0, 4),
    subheadingCode: code.slice(0, 5),
    tariffItemCode: code,
  };
}

export function deriveIndiaClassificationHierarchy(
  classificationSystem:
    IndiaClassificationDatasetSystem,
  normalizedCode: string,
): IndiaClassificationHierarchy {
  return classificationSystem === "HSN"
    ? hsnHierarchy(normalizedCode)
    : sacHierarchy(normalizedCode);
}

export function isIndiaClassificationLeaf(
  classificationSystem:
    IndiaClassificationDatasetSystem,
  normalizedCode: string,
): boolean {
  if (classificationSystem === "HSN") {
    return normalizedCode.length === 8;
  }

  return normalizedCode.length === 6;
}
