import {
  access,
  readFile,
} from "node:fs/promises";
import { constants } from "node:fs";
import { resolve } from "node:path";
import type {
  IndiaGstActivationRegistry,
} from "../contracts/indiaGstActivation.types.js";
import type {
  IndiaGstActivationCandidate,
} from "../contracts/indiaGstReviewResolution.types.js";
import {
  activateCandidate,
  createEmptyActivationRegistry,
} from "../activation/activationRegistry.service.js";
import {
  validateActivationRegistry,
} from "../activation/activationRegistry.validator.js";
import {
  readJson,
  writeJson,
} from "../shared/files.js";
import {
  parseArgs,
  requiredArg,
} from "./args.js";

function optionalArg(
  args: Record<
    string,
    string | boolean
  >,
  name: string,
): string | undefined {
  const value = args[name];

  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    return undefined;
  }

  return value.trim();
}

async function exists(
  path: string,
): Promise<boolean> {
  try {
    await access(
      path,
      constants.F_OK,
    );
    return true;
  } catch {
    return false;
  }
}

const args = parseArgs(
  process.argv.slice(2),
);

const candidatePath = resolve(
  requiredArg(args, "candidate"),
);
const registryPath = resolve(
  requiredArg(args, "registry"),
);
const manifestPath = resolve(
  requiredArg(args, "manifest"),
);
const reportPath = resolve(
  requiredArg(args, "report"),
);
const operatorId =
  requiredArg(args, "operator");
const reason =
  requiredArg(args, "reason");
const operatorName =
  optionalArg(
    args,
    "operator-name",
  );
const reference =
  optionalArg(
    args,
    "reference",
  );

const candidate =
  await readJson<IndiaGstActivationCandidate>(
    candidatePath,
  );

const registry =
  (await exists(registryPath))
    ? await readJson<IndiaGstActivationRegistry>(
        registryPath,
      )
    : createEmptyActivationRegistry();

const result =
  activateCandidate(
    registry,
    {
      candidate,
      operator: {
        operatorId,
        reason,
        ...(operatorName
          ? { operatorName }
          : {}),
        ...(reference
          ? { reference }
          : {}),
      },
    },
  );

const registryIssues =
  result.valid
    ? validateActivationRegistry(
        result.registry,
      )
    : [];

const valid =
  result.valid &&
  !registryIssues.some(
    (issue) =>
      issue.severity === "ERROR",
  );
const issues = [
  ...result.issues,
  ...registryIssues,
];

await writeJson(
  reportPath,
  {
    valid,
    activated:
      valid && result.activated,
    activationId:
      result.activationId,
    supersededActivationId:
      result.supersededActivationId,
    activeActivationId:
      result.activeActivationId,
    recordCount:
      result.recordCount,
    errorCount:
      issues.filter(
        (issue) =>
          issue.severity ===
          "ERROR",
      ).length,
    warningCount:
      issues.filter(
        (issue) =>
          issue.severity ===
          "WARNING",
      ).length,
    issues,
  },
);

if (
  valid &&
  result.manifest
) {
  await writeJson(
    registryPath,
    result.registry,
  );
  await writeJson(
    manifestPath,
    result.manifest,
  );
}

console.log(
  JSON.stringify(
    {
      registryPath:
        valid ? registryPath : null,
      manifestPath:
        valid ? manifestPath : null,
      reportPath,
      valid,
      activated:
        valid && result.activated,
      activationId:
        result.activationId,
      supersededActivationId:
        result
          .supersededActivationId,
      activeActivationId:
        result.activeActivationId,
      recordCount:
        result.recordCount,
    },
    null,
    2,
  ),
);

if (!valid) {
  throw new Error(
    `GST activation failed. Review ${reportPath}. Registry and manifest were not written.`,
  );
}
